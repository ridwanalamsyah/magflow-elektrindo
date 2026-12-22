package id.magflow.fieldops.ui

import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.size
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import id.magflow.fieldops.Wadah
import id.magflow.fieldops.data.Beranda
import id.magflow.fieldops.data.JsonApi
import id.magflow.fieldops.data.Kiriman
import id.magflow.fieldops.data.StatusKirim
import id.magflow.fieldops.ui.komponen.BarisPita
import id.magflow.fieldops.ui.komponen.PitaSukses
import id.magflow.fieldops.ui.tema.Warna
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.launch
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.jsonObject
import java.io.File

val LocalWadah = staticCompositionLocalOf<Wadah> { error("Wadah belum disediakan") }

/** Navigasi antar layar (diisi oleh NavHost di Aplikasi.kt). */
interface Nav {
    fun buka(rute: String)
    fun kembali()
    fun keBeranda()
}

val LocalNav = staticCompositionLocalOf<Nav> { error("Nav belum disediakan") }

@Composable
fun beranda(): Beranda? = LocalWadah.current.repo.beranda.collectAsState().value

/** Pengirim formulir ke antrean HP. */
class Pengirim(private val w: Wadah, private val cakupan: CoroutineScope) {
    var idKlien by mutableStateOf<String?>(null)
        private set
    var memuat by mutableStateOf(false)
        private set
    var galat by mutableStateOf<String?>(null)

    fun kirim(
        aksi: String,
        judul: String,
        data: JsonObject,
        fotoDaftar: Map<String, List<File>> = emptyMap(),
        fotoTunggal: Map<String, File> = emptyMap(),
        folder: String = "laporan",
    ) {
        if (memuat) return
        memuat = true
        galat = null
        cakupan.launch {
            try {
                idKlien = w.repo.antre(aksi, judul, data, fotoDaftar, fotoTunggal, folder)
            } catch (e: Exception) {
                galat = "Gagal menyimpan di HP. Pastikan memori HP tidak penuh."
            } finally {
                memuat = false
            }
        }
    }
}

@Composable
fun rememberPengirim(): Pengirim {
    val w = LocalWadah.current
    val c = rememberCoroutineScope()
    return remember { Pengirim(w, c) }
}

fun Kiriman.hasil(): JsonObject? = hasilJson?.let { runCatching { JsonApi.parseToJsonElement(it).jsonObject }.getOrNull() }

/** Baris status langsung satu kiriman: Tersimpan di HP → Sedang dikirim → Terkirim. */
@Composable
fun StatusLangsung(k: Kiriman?) {
    val teks = when (k?.status) {
        StatusKirim.TERKIRIM -> "Terkirim ke kantor ${k.terkirim?.let { id.magflow.fieldops.util.Waktu.jamMs(it) } ?: ""}".trim()
        StatusKirim.MENGIRIM -> "Sedang dikirim…"
        StatusKirim.GAGAL -> "Belum bisa dikirim: ${k.galat ?: "periksa di Antrean"}"
        else -> "Tersimpan di HP, terkirim otomatis saat ada sinyal"
    }
    Row(Modifier.fillMaxWidth().padding(top = 4.dp), horizontalArrangement = Arrangement.spacedBy(10.dp, Alignment.CenterHorizontally), verticalAlignment = Alignment.CenterVertically) {
        if (k?.status == StatusKirim.MENGIRIM) CircularProgressIndicator(Modifier.size(14.dp), color = Color.White, strokeWidth = 2.dp)
        Text(teks, style = MaterialTheme.typography.labelMedium, color = Color.White, textAlign = TextAlign.Center)
    }
}

/** Layar sukses setelah formulir disimpan ke antrean, dengan status kirim langsung. */
@Composable
fun SuksesKiriman(
    idKlien: String,
    judul: String,
    keterangan: String,
    onSelesai: () -> Unit,
    tombol: String = "Selesai",
    tautan: Pair<String, () -> Unit>? = null,
    angka: Boolean = false,
    rincian: @Composable (hasil: JsonObject?) -> Unit = {},
) {
    val w = LocalWadah.current
    val k by w.repo.pantau(idKlien).collectAsState(initial = null)
    PitaSukses(judul = judul, keterangan = keterangan, tombol = tombol, onSelesai = onSelesai, tautan = tautan, angka = angka) {
        rincian(if (k?.status == StatusKirim.TERKIRIM) k?.hasil() else null)
        StatusLangsung(k)
    }
}

@Composable
fun BarisHasil(label: String, nilai: String?) {
    if (nilai != null) BarisPita(label, nilai)
}

/** Teks kecil untuk galat yang perlu tampil di atas latar terang. */
@Composable
fun TeksGalat(teks: String?) {
    if (teks != null) Text(teks, color = Warna.Bahaya, style = MaterialTheme.typography.bodyMedium)
}
