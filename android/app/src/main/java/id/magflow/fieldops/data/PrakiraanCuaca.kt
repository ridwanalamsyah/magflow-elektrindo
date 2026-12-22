package id.magflow.fieldops.data

import android.content.Context
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.Serializable
import okhttp3.OkHttpClient
import okhttp3.Request
import java.io.File
import java.util.Locale
import java.util.concurrent.TimeUnit
import kotlin.math.roundToInt

/**
 * Cadangan cuaca di HP. Server biasanya sudah mengirim prakiraan; bila tidak, HP memakai simpanan
 * terakhir atau mengambil sendiri dari Open-Meteo. Hanya titik site yang dikirim, bukan posisi karyawan.
 */
class PrakiraanCuaca(context: Context) {
    @Serializable
    private data class Simpanan(val siteId: String, val waktu: Long, val data: Cuaca)

    @Serializable
    private data class Jawaban(val current: Kini, val hourly: Jam)

    @Serializable
    private data class Kini(val temperature_2m: Double, val weather_code: Int)

    @Serializable
    private data class Jam(val time: List<String>, val weather_code: List<Int>, val precipitation_probability: List<Int?>)

    private val berkas = File(context.filesDir, "cuaca.json")
    private val http = OkHttpClient.Builder().callTimeout(6, TimeUnit.SECONDS).build()

    suspend fun lengkapi(b: Beranda): Beranda = withContext(Dispatchers.IO) {
        val site = b.site ?: return@withContext b
        val kini = System.currentTimeMillis()
        b.cuaca?.let { simpan(Simpanan(site.id, kini, it)); return@withContext b }
        val lama = runCatching { JsonApi.decodeFromString(Simpanan.serializer(), berkas.readText()) }.getOrNull()
            ?.takeIf { it.siteId == site.id && kini - it.waktu < BASI_MS }
        if (lama != null && kini - lama.waktu < SEGAR_MS) return@withContext b.copy(cuaca = lama.data)
        val baru = runCatching { minta(site.lat, site.lng) }.getOrNull()
        if (baru != null) {
            simpan(Simpanan(site.id, kini, baru))
            return@withContext b.copy(cuaca = baru)
        }
        if (lama == null) return@withContext b
        val perJam = lama.data.perJam.drop(((kini - lama.waktu) / 3_600_000).toInt())
        b.copy(cuaca = lama.data.copy(perJam = perJam, peringatanPetir = ringkasPetir(perJam)))
    }

    private fun simpan(s: Simpanan) {
        runCatching { berkas.writeText(JsonApi.encodeToString(Simpanan.serializer(), s)) }
    }

    private fun minta(lat: Double, lng: Double): Cuaca? {
        val url = String.format(
            Locale.US,
            "https://api.open-meteo.com/v1/forecast?latitude=%.4f&longitude=%.4f&current=temperature_2m,weather_code" +
                "&hourly=weather_code,precipitation_probability&forecast_hours=12&timezone=auto",
            lat, lng,
        )
        http.newCall(Request.Builder().url(url).build()).execute().use { r ->
            if (!r.isSuccessful) return null
            val j = JsonApi.decodeFromString(Jawaban.serializer(), r.body?.string() ?: return null)
            val perJam = j.hourly.time.mapIndexed { i, t ->
                CuacaJam("${t.substring(11, 13)}.00", j.hourly.weather_code[i], j.hourly.precipitation_probability.getOrNull(i) ?: 0)
            }
            return Cuaca(j.current.temperature_2m.roundToInt(), kondisi(j.current.weather_code), j.current.weather_code, ringkasPetir(perJam), perJam)
        }
    }

    companion object {
        private const val SEGAR_MS = 20 * 60_000L
        private const val BASI_MS = 3 * 3_600_000L

        /** Sama dengan KONDISI di lib/cuaca.ts. */
        private fun kondisi(kode: Int) = when (kode) {
            0 -> "Cerah"
            1 -> "Cerah berawan"
            3 -> "Mendung"
            45, 48 -> "Berkabut"
            51, 53, 55 -> "Gerimis"
            61 -> "Hujan ringan"
            63 -> "Hujan sedang"
            65, 82 -> "Hujan lebat"
            80, 81 -> "Hujan lokal"
            95, 96, 99 -> "Hujan petir"
            else -> "Berawan"
        }

        /** Sama dengan ringkasPetir di lib/cuaca.ts. */
        fun ringkasPetir(perJam: List<CuacaJam>): String? {
            val petir = perJam.filter { it.kode >= 95 }
            if (petir.isEmpty()) return null
            val akhir = (petir.last().jam.take(2).toInt() + 1) % 24
            return "Potensi hujan petir ${petir.first().jam}–${akhir.toString().padStart(2, '0')}.00. Hentikan pekerjaan di switchyard dan area terbuka saat petir aktif."
        }
    }
}
