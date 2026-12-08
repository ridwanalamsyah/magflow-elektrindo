package id.magflow.fieldops.util

import android.annotation.SuppressLint
import android.content.Context
import android.location.Location
import android.location.LocationListener
import android.location.LocationManager
import android.os.Build
import android.os.Looper
import id.magflow.fieldops.data.Sesi
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.withTimeoutOrNull
import kotlin.math.asin
import kotlin.math.cos
import kotlin.math.pow
import kotlin.math.sin
import kotlin.math.sqrt

data class Titik(val lat: Double, val lng: Double, val akurasi: Float, val waktuMs: Long, val palsu: Boolean)

/** Alasan lokasi ditolak; nilainya sama dengan enum `anomali_lokasi.alasan` di server. */
enum class MasalahLokasi(val kode: String, val pesan: String) {
    PALSU("aplikasi_mock", "Lokasi palsu terdeteksi. Matikan aplikasi pengubah lokasi lalu coba lagi."),
    AKURASI("akurasi_buruk", "Sinyal GPS lemah (akurasi lebih dari 100 m). Pindah ke tempat terbuka lalu coba lagi."),
    LONCAT("loncatan_lokasi", "Lokasi berpindah terlalu cepat dari titik terakhir. Tunggu GPS stabil lalu coba lagi."),
}

object Lokasi {
    const val BATAS_AKURASI_M = 100f
    const val BATAS_KECEPATAN_KMJ = 150.0

    /** Akurasi yang dianggap cukup; begitu tercapai, pencarian berhenti lebih awal. */
    private const val AKURASI_CUKUP_M = 25f

    /**
     * Ambil satu titik lokasi (maks 25 detik) langsung dari GPS dan jaringan HP, tanpa Google Play services.
     * Titik terbaik yang didapat dalam batas waktu dipakai; bila tidak ada sama sekali, pakai titik terakhir
     * yang diketahui HP. Null bila lokasi mati atau izin ditolak.
     */
    @SuppressLint("MissingPermission")
    suspend fun ambil(context: Context): Titik? {
        val lm = context.getSystemService(LocationManager::class.java) ?: return null
        val penyedia = listOf(LocationManager.GPS_PROVIDER, LocationManager.NETWORK_PROVIDER)
            .filter { runCatching { lm.isProviderEnabled(it) }.getOrDefault(false) }
        var terbaik: Location? = null
        val cukup = CompletableDeferred<Unit>()
        // Semua metode ditulis: di Android 10 ke bawah tiga metode terakhir belum punya isi bawaan.
        val pendengar = object : LocationListener {
            override fun onLocationChanged(l: Location) {
                val t = terbaik
                if (t == null || l.accuracy <= t.accuracy || l.time - t.time > 10_000) terbaik = l
                if (l.hasAccuracy() && l.accuracy <= AKURASI_CUKUP_M) cukup.complete(Unit)
            }
            @Deprecated("Wajib di Android 10 ke bawah")
            override fun onStatusChanged(provider: String?, status: Int, extras: android.os.Bundle?) {}
            override fun onProviderEnabled(provider: String) {}
            override fun onProviderDisabled(provider: String) {}
        }
        val loc: Location? = try {
            penyedia.forEach { lm.requestLocationUpdates(it, 0L, 0f, pendengar, Looper.getMainLooper()) }
            if (penyedia.isNotEmpty()) withTimeoutOrNull(25_000) { cukup.await() }
            terbaik ?: penyedia.mapNotNull { runCatching { lm.getLastKnownLocation(it) }.getOrNull() }
                .maxByOrNull { it.time }
        } catch (e: SecurityException) {
            null
        } finally {
            lm.removeUpdates(pendengar)
        }
        loc ?: return null
        val palsu = if (Build.VERSION.SDK_INT >= 31) loc.isMock else @Suppress("DEPRECATION") loc.isFromMockProvider
        return Titik(loc.latitude, loc.longitude, loc.accuracy, System.currentTimeMillis(), palsu)
    }

    /** Periksa titik: lokasi palsu, akurasi buruk, atau loncatan > 150 km/jam dari titik sah terakhir. */
    fun periksa(t: Titik, sesi: Sesi): MasalahLokasi? {
        if (t.palsu) return MasalahLokasi.PALSU
        if (t.akurasi > BATAS_AKURASI_M) return MasalahLokasi.AKURASI
        sesi.lokasiTerakhir()?.let { (lat, lng, waktu) ->
            val km = jarakM(lat, lng, t.lat, t.lng) / 1000
            val jam = (t.waktuMs - waktu) / 3_600_000.0
            val kmj = if (jam <= 0) (if (km > 0.05) Double.POSITIVE_INFINITY else 0.0) else km / jam
            // Abaikan titik lama (> 12 jam): perjalanan pulang-pergi wajar.
            if (jam < 12 && km > 2 && kmj > BATAS_KECEPATAN_KMJ) return MasalahLokasi.LONCAT
        }
        return null
    }

    fun jarakM(lat1: Double, lng1: Double, lat2: Double, lng2: Double): Double {
        val r = 6_371_000.0
        val dLat = Math.toRadians(lat2 - lat1)
        val dLng = Math.toRadians(lng2 - lng1)
        val h = sin(dLat / 2).pow(2) + cos(Math.toRadians(lat1)) * cos(Math.toRadians(lat2)) * sin(dLng / 2).pow(2)
        return 2 * r * asin(sqrt(h))
    }
}
