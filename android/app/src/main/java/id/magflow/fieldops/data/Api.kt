package id.magflow.fieldops.data

import id.magflow.fieldops.BuildConfig
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.booleanOrNull
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.longOrNull
import kotlinx.serialization.json.put
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.MultipartBody
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody
import okhttp3.RequestBody.Companion.asRequestBody
import okhttp3.RequestBody.Companion.toRequestBody
import java.io.File
import java.io.IOException
import java.util.concurrent.TimeUnit

/**
 * Galat dari server. `kode` mengikuti lib/server/konteks.ts (mis. sesi_berakhir,
 * perangkat_nonaktif, data_tidak_valid). `jaringan = true` berarti belum sampai server.
 */
class GalatApi(val status: Int, val kode: String?, pesan: String, val jaringan: Boolean = false) : Exception(pesan) {
    /** Galat permanen: kiriman tidak akan berhasil walau dicoba ulang. */
    val permanen: Boolean get() = !jaringan && status in 400..499 && status != 401 && status != 408 && status != 429
}

data class HasilMasuk(val nama: String, val perangkatAktif: Boolean)

class Api(private val sesi: Sesi) {
    private val dasar = BuildConfig.API_BASE_URL.trimEnd('/')
    private val json = "application/json; charset=utf-8".toMediaType()
    private val kunciRefresh = Mutex()

    private val http = OkHttpClient.Builder()
        .connectTimeout(15, TimeUnit.SECONDS)
        .readTimeout(30, TimeUnit.SECONDS)
        .writeTimeout(60, TimeUnit.SECONDS)
        .retryOnConnectionFailure(true)
        .build()

    private suspend fun jalankan(req: Request, pakaiToken: Boolean = true, percobaanUlang: Boolean = true): JsonObject =
        withContext(Dispatchers.IO) {
            if (pakaiToken) pastikanTokenSegar()
            val b = req.newBuilder().header("X-Perangkat", sesi.perangkatId).header("Accept", "application/json")
            if (pakaiToken) sesi.accessToken?.let { b.header("Authorization", "Bearer $it") }
            val kirimMs = System.currentTimeMillis()
            val resp = try {
                http.newCall(b.build()).execute()
            } catch (e: IOException) {
                throw GalatApi(0, "jaringan", "Tidak ada koneksi ke server.", jaringan = true)
            }
            resp.use { r ->
                r.headers.getDate("Date")?.let { tgl ->
                    val tengah = kirimMs + (System.currentTimeMillis() - kirimMs) / 2
                    sesi.selisihJamServer = tgl.time - tengah
                    sesi.adaSelisihJam = true
                }
                val teks = r.body?.string().orEmpty()
                val obj = runCatching { JsonApi.parseToJsonElement(teks).jsonObject }.getOrNull()
                val kode = obj?.get("kode")?.jsonPrimitive?.contentOrNull
                val pesan = obj?.get("galat")?.jsonPrimitive?.contentOrNull
                if (r.isSuccessful && obj != null && obj["ok"]?.jsonPrimitive?.booleanOrNull != false) return@withContext obj

                if (r.code == 401 && pakaiToken && percobaanUlang && perbaruiToken(paksa = true)) {
                    return@withContext jalankan(req, pakaiToken = true, percobaanUlang = false)
                }
                if (r.code == 401 && pakaiToken) sesi.keluar()
                if (r.code == 403 && kode == "perangkat_nonaktif") sesi.setPerangkatMenunggu(true)
                throw GalatApi(r.code, kode, pesan ?: "Server sedang sibuk (kode ${r.code}). Coba lagi.")
            }
        }

    private suspend fun pastikanTokenSegar() {
        val sisa = sesi.kedaluwarsa - System.currentTimeMillis() / 1000
        if (sesi.refreshToken != null && sisa < 90) perbaruiToken()
    }

    /** Memperbarui token; aman dipanggil bersamaan dari layar & worker. */
    private suspend fun perbaruiToken(paksa: Boolean = false): Boolean = kunciRefresh.withLock {
        val refresh = sesi.refreshToken ?: return false
        if (!paksa && sesi.kedaluwarsa - System.currentTimeMillis() / 1000 > 120) return true
        val body = buildJsonObject { put("refreshToken", refresh) }.toString().toRequestBody(json)
        val req = Request.Builder().url("$dasar/api/hp/sesi").post(body).build()
        return runCatching {
            val o = jalankan(req, pakaiToken = false, percobaanUlang = false)
            val s = o["sesi"]!!.jsonObject
            sesi.simpanToken(
                s["accessToken"]!!.jsonPrimitive.content,
                s["refreshToken"]!!.jsonPrimitive.content,
                s["kedaluwarsa"]!!.jsonPrimitive.longOrNull ?: 0L,
            )
            true
        }.getOrElse { e -> if (e is GalatApi && e.jaringan) throw e else false }
    }

    suspend fun masuk(akun: String, sandi: String): HasilMasuk {
        val body = buildJsonObject {
            put("akun", akun)
            put("sandi", sandi)
            put("perangkatId", sesi.perangkatId)
            put("namaPerangkat", sesi.namaPerangkat)
        }.toString().toRequestBody(json)
        val o = jalankan(Request.Builder().url("$dasar/api/hp/masuk").post(body).build(), pakaiToken = false)
        val s = o["sesi"]!!.jsonObject
        sesi.simpanToken(
            s["accessToken"]!!.jsonPrimitive.content,
            s["refreshToken"]!!.jsonPrimitive.content,
            s["kedaluwarsa"]!!.jsonPrimitive.longOrNull ?: 0L,
        )
        val aktif = o["perangkat"]?.jsonPrimitive?.content == "aktif"
        sesi.setPerangkatMenunggu(!aktif)
        return HasilMasuk(o["nama"]?.jsonPrimitive?.content ?: "", aktif)
    }

    suspend fun keluar() {
        runCatching { jalankan(Request.Builder().url("$dasar/api/hp/sesi").delete().build()) }
    }

    suspend fun statusPerangkat(): String {
        val o = jalankan(Request.Builder().url("$dasar/api/hp/perangkat").get().build())
        return o["status"]?.jsonPrimitive?.content ?: "nonaktif"
    }

    suspend fun ajukanPindahHp(alasan: String) {
        val body = buildJsonObject { put("alasan", alasan) }.toString().toRequestBody(json)
        jalankan(Request.Builder().url("$dasar/api/hp/perangkat").post(body).build())
    }

    /** Teks JSON mentah beranda (disimpan sebagai cache offline). */
    suspend fun berandaMentah(): String =
        jalankan(Request.Builder().url("$dasar/api/hp/beranda").get().build()).toString()

    suspend fun kirim(aksi: String, idKlien: String, data: JsonObject): JsonObject {
        val body: RequestBody = buildJsonObject {
            put("aksi", aksi)
            put("idKlien", idKlien)
            put("data", data)
        }.toString().toRequestBody(json)
        val o = jalankan(Request.Builder().url("$dasar/api/hp/kirim").post(body).build())
        return o["hasil"]?.jsonObject ?: JsonObject(emptyMap())
    }

    suspend fun unggahFoto(berkas: File, folder: String): String {
        val jenis = if (berkas.extension.equals("png", true)) "image/png" else "image/jpeg"
        val body = MultipartBody.Builder().setType(MultipartBody.FORM)
            .addFormDataPart("folder", folder)
            .addFormDataPart("file", berkas.name, berkas.asRequestBody(jenis.toMediaType()))
            .build()
        val o = jalankan(Request.Builder().url("$dasar/api/hp/foto").post(body).build())
        return o["path"]!!.jsonPrimitive.content
    }

    suspend fun urlBerkas(path: String): String {
        val url = "$dasar/api/hp/berkas?path=" + java.net.URLEncoder.encode(path, "UTF-8")
        return jalankan(Request.Builder().url(url).get().build())["url"]!!.jsonPrimitive.content
    }

    private val cacheGambar = android.util.LruCache<String, ByteArray>(24)

    /** Unduh foto privat (lewat URL bertanda tangan 10 menit) untuk ditampilkan. */
    suspend fun unduhGambar(path: String): ByteArray {
        cacheGambar.get(path)?.let { return it }
        val url = urlBerkas(path)
        val bytes = withContext(Dispatchers.IO) {
            try {
                http.newCall(Request.Builder().url(url).get().build()).execute().use { r ->
                    if (!r.isSuccessful) throw GalatApi(r.code, null, "Foto tidak bisa dibuka.")
                    r.body!!.bytes()
                }
            } catch (e: IOException) {
                throw GalatApi(0, "jaringan", "Tidak ada koneksi ke server.", jaringan = true)
            }
        }
        cacheGambar.put(path, bytes)
        return bytes
    }

    /** Unduh PDF laporan uji resmi (halaman publik ber-QR) ke cache untuk dibagikan. */
    suspend fun unduhPdfUji(kode: String, tujuan: File): File = withContext(Dispatchers.IO) {
        val req = Request.Builder().url("$dasar/api/pdf/sertifikat/$kode").get().build()
        try {
            http.newCall(req).execute().use { r ->
                if (!r.isSuccessful) throw GalatApi(r.code, null, "PDF belum tersedia. Coba lagi sebentar.")
                tujuan.parentFile?.mkdirs()
                tujuan.outputStream().use { out -> r.body!!.byteStream().copyTo(out) }
            }
        } catch (e: IOException) {
            throw GalatApi(0, "jaringan", "Tidak ada koneksi ke server.", jaringan = true)
        }
        tujuan
    }

    /** Unduh slip gaji PDF milik sendiri (periode yang sudah dikunci). */
    suspend fun unduhSlip(bulan: String, tujuan: File): File = withContext(Dispatchers.IO) {
        pastikanTokenSegar()
        val b = Request.Builder().url("$dasar/api/kantor/payroll/slip?bulan=$bulan").get().header("X-Perangkat", sesi.perangkatId)
        sesi.accessToken?.let { b.header("Authorization", "Bearer $it") }
        try {
            http.newCall(b.build()).execute().use { r ->
                if (!r.isSuccessful) throw GalatApi(r.code, null, if (r.code == 404) "Slip periode ini belum terbit." else "Slip belum bisa diunduh. Coba lagi.")
                tujuan.parentFile?.mkdirs()
                tujuan.outputStream().use { out -> r.body!!.byteStream().copyTo(out) }
            }
        } catch (e: IOException) {
            throw GalatApi(0, "jaringan", "Tidak ada koneksi ke server.", jaringan = true)
        }
        tujuan
    }

    /** Laporan aplikasi tertutup sendiri; dikirim tanpa token dan tanpa ID HP. True bila diterima server. */
    suspend fun laporkanGalat(pesan: String, lokasi: String, rincian: String, versi: String): Boolean = withContext(Dispatchers.IO) {
        val body = buildJsonObject {
            put("sumber", "aplikasi"); put("pesan", pesan.take(900)); put("lokasi", lokasi.take(300)); put("rincian", rincian.take(7000)); put("versi", versi.take(50))
        }.toString().toRequestBody(json)
        runCatching { http.newCall(Request.Builder().url("$dasar/api/publik/galat").post(body).build()).execute().use { it.code < 500 } }.getOrDefault(false)
    }

    fun urlVerifikasi(kode: String) = "$dasar/verifikasi/$kode"
    fun urlKartu(nik: String) = "$dasar/kartu/$nik"
}
