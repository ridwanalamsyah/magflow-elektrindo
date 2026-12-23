package id.magflow.fieldops.ui

import android.Manifest
import android.graphics.BitmapFactory
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.size
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import id.magflow.fieldops.ui.komponen.KameraFoto
import id.magflow.fieldops.ui.komponen.SudutTombol
import id.magflow.fieldops.ui.komponen.punyaIzin
import id.magflow.fieldops.ui.tema.Warna
import id.magflow.fieldops.util.Foto
import id.magflow.fieldops.util.Lokasi
import id.magflow.fieldops.util.Waktu
import kotlinx.coroutines.launch
import kotlinx.coroutines.withTimeoutOrNull
import java.io.File

/** Mengatur kamera foto bukti untuk satu layar formulir. */
class PengambilFoto {
    internal var tujuan by mutableStateOf<((File) -> Unit)?>(null)
    internal var petunjuk by mutableStateOf("")
    var memproses by mutableStateOf(false)
        internal set

    fun buka(petunjuk: String, hasil: (File) -> Unit) {
        this.petunjuk = petunjuk
        tujuan = hasil
    }
}

@Composable
fun rememberPengambilFoto() = remember { PengambilFoto() }

/**
 * Tampilkan kamera bila sedang dibuka. Mengembalikan true bila kamera/proses aktif
 * (pemanggil cukup `if (lapisanKamera(p)) return`). Foto diberi watermark waktu server,
 * nama site, koordinat, dan nama karyawan, lalu dikompres ≤ 400 KB.
 */
@Composable
fun lapisanKamera(p: PengambilFoto, watermark: Boolean = true): Boolean {
    val w = LocalWadah.current
    val ctx = LocalContext.current
    val cakupan = rememberCoroutineScope()
    val cb = p.tujuan
    if (p.memproses) {
        Box(Modifier.fillMaxSize().background(Warna.Navy), contentAlignment = Alignment.Center) {
            Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(12.dp)) {
                CircularProgressIndicator(color = Color.White)
                Text(if (watermark) "Memberi cap waktu & lokasi…" else "Menyiapkan foto…", color = Color.White, style = MaterialTheme.typography.bodyMedium)
            }
        }
        return true
    }
    if (cb == null) return false
    KameraFoto(p.petunjuk, onBatal = { p.tujuan = null }, onAmbil = { mentah ->
        p.memproses = true
        cakupan.launch {
            try {
                val baris = if (!watermark) emptyList() else {
                    val b = w.repo.beranda.value
                    val zona = b?.site?.zonaWaktu
                    val titik = if (punyaIzin(ctx, Manifest.permission.ACCESS_FINE_LOCATION)) withTimeoutOrNull(8000) { Lokasi.ambil(ctx) } else null
                    val ms = w.sesi.waktuSekarang()
                    listOfNotNull(
                        b?.site?.let { "${it.nama}${it.projectKode?.let { k -> " · $k" } ?: ""}" },
                        "${Waktu.tanggal(Waktu.tanggalIso(ms, zona))} ${Waktu.jamMs(ms, zona)} ${Waktu.singkatZona(zona)}",
                        Foto.koordinat(titik?.lat, titik?.lng) + (titik?.let { " ±${it.akurasi.toInt()} m" } ?: ""),
                        b?.profil?.nama,
                    )
                }
                val hasil = Foto.olah(ctx, mentah, baris)
                cb(hasil)
            } catch (e: Exception) {
                mentah.delete()
            } finally {
                p.memproses = false
                p.tujuan = null
            }
        }
    })
    return true
}

/** Foto privat dari server (laporan tim, struk) dengan URL bertanda tangan. */
@Composable
fun GambarServer(path: String, ukuran: Dp = 96.dp, modifier: Modifier = Modifier) {
    val w = LocalWadah.current
    var gambar by remember(path) { mutableStateOf<ImageBitmap?>(null) }
    var gagal by remember(path) { mutableStateOf(false) }
    LaunchedEffect(path) {
        runCatching {
            val bytes = w.api.unduhGambar(path)
            BitmapFactory.decodeByteArray(bytes, 0, bytes.size, BitmapFactory.Options().apply { inSampleSize = 2 })?.asImageBitmap()
        }.onSuccess { gambar = it; gagal = it == null }.onFailure { gagal = true }
    }
    Box(modifier.size(ukuran).clip(SudutTombol).background(Warna.Isi), contentAlignment = Alignment.Center) {
        val g = gambar
        when {
            g != null -> Image(g, contentDescription = "Foto laporan", contentScale = ContentScale.Crop, modifier = Modifier.fillMaxSize())
            gagal -> Text("Foto tidak termuat", style = MaterialTheme.typography.labelSmall, color = Warna.TeksSamar)
            else -> CircularProgressIndicator(Modifier.size(18.dp), strokeWidth = 2.dp, color = Warna.Biru)
        }
    }
}
