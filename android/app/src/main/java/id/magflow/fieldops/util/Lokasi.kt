package id.magflow.fieldops.util

import android.annotation.SuppressLint
import android.content.Context
import android.location.Location
import android.os.Build
import com.google.android.gms.location.LocationServices
import com.google.android.gms.location.Priority
import com.google.android.gms.tasks.CancellationTokenSource
import id.magflow.fieldops.data.Sesi
import kotlinx.coroutines.tasks.await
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

    /** Ambil satu titik GPS akurasi tinggi (maks 25 detik). Null bila GPS mati/izin ditolak. */
    @SuppressLint("MissingPermission")
    suspend fun ambil(context: Context): Titik? {
        val klien = LocationServices.getFusedLocationProviderClient(context)
        val token = CancellationTokenSource()
        val loc: Location? = try {
            withTimeoutOrNull(25_000) { klien.getCurrentLocation(Priority.PRIORITY_HIGH_ACCURACY, token.token).await() }
                ?: klien.lastLocation.await()
        } catch (e: SecurityException) {
            null
        } finally {
            token.cancel()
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
