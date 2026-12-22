package id.magflow.fieldops.ui.layar

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.material3.TextButton
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import android.Manifest
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.input.KeyboardType
import id.magflow.fieldops.ui.BarisHasil
import id.magflow.fieldops.ui.lapisanKamera
import id.magflow.fieldops.ui.LocalNav
import id.magflow.fieldops.ui.SuksesKiriman
import id.magflow.fieldops.ui.TeksGalat
import id.magflow.fieldops.ui.beranda
import id.magflow.fieldops.ui.rememberPengambilFoto
import id.magflow.fieldops.ui.rememberPengirim
import id.magflow.fieldops.ui.komponen.BarisInfo
import id.magflow.fieldops.ui.komponen.DaftarPilih
import id.magflow.fieldops.ui.komponen.DeretFoto
import id.magflow.fieldops.ui.komponen.DenganIzin
import id.magflow.fieldops.ui.komponen.Isian
import id.magflow.fieldops.ui.komponen.JudulBagian
import id.magflow.fieldops.ui.komponen.KanvasTtd
import id.magflow.fieldops.ui.komponen.Kartu
import id.magflow.fieldops.ui.komponen.LayarGulir
import id.magflow.fieldops.ui.komponen.Nada
import id.magflow.fieldops.ui.komponen.Pesan
import id.magflow.fieldops.ui.komponen.TombolTahan
import id.magflow.fieldops.ui.komponen.rememberTtd
import id.magflow.fieldops.ui.tema.Warna
import id.magflow.fieldops.util.Foto
import id.magflow.fieldops.util.Lokasi
import id.magflow.fieldops.util.Titik
import id.magflow.fieldops.util.Waktu
import kotlinx.coroutines.launch
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.longOrNull
import kotlinx.serialization.json.put
import java.io.File

// ----------------------------------------------------------------------------- BAST

@Composable
fun LayarBast() {
    val nav = LocalNav.current
    val ctx = LocalContext.current
    val b = beranda() ?: return
    val site = b.site
    val proyek = site?.projectId
    val pengirim = rememberPengirim()
    val ttd = rememberTtd()
    var judul by remember { mutableStateOf("") }
    var termin by remember { mutableStateOf("") }
    var penandatangan by remember { mutableStateOf("") }
    val boleh = b.profil.siteLead || "pm" in b.profil.peran || "direktur" in b.profil.peran

    pengirim.idKlien?.let { id ->
        SuksesKiriman(id, "BAST tersimpan", "$judul, termin $termin%", onSelesai = nav::kembali) { h ->
            if (h != null) {
                h["nomor"]?.jsonPrimitive?.content?.let { BarisHasil("Nomor BAST", it) }
                h["invoice"]?.jsonPrimitive?.content?.takeIf { it != "null" }?.let { BarisHasil("Draf invoice", it) }
                h["nilaiTermin"]?.jsonPrimitive?.longOrNull?.let { BarisHasil("Nilai termin", Waktu.rupiah(it)) }
            }
        }
        return
    }
    if (!boleh || proyek == null) {
        LayarGulir("BAST", kembali = nav::kembali) {
            Pesan(if (!boleh) "BAST dibuat oleh PM atau site lead proyek." else "Anda belum ditugaskan ke proyek.", Nada.INFO)
        }
        return
    }
    val persen = termin.toIntOrNull()
    LayarGulir("Berita acara serah terima", kembali = nav::kembali, subjudul = site.projectNama ?: site.nama, bawah = {
        TeksGalat(pengirim.galat)
        TombolTahan("Tahan untuk simpan BAST", aktif = judul.trim().length >= 5 && persen != null && persen in 1..100 && penandatangan.trim().length >= 3 && !ttd.kosong, onSelesai = {
            val bmp = ttd.keBitmap() ?: return@TombolTahan
            pengirim.kirim("bast", "BAST ${judul.trim()}", buildJsonObject {
                put("projectId", proyek); put("judul", judul.trim()); put("terminPersen", persen!!); put("penandatangan", penandatangan.trim())
            }, fotoTunggal = mapOf("ttdPath" to Foto.simpanPng(ctx, bmp)), folder = "bast")
        })
    }) {
        Column {
            BarisInfo("Proyek", listOfNotNull(site.projectKode, site.projectNama).joinToString(", "))
            site.klien?.let { BarisInfo("Klien", it) }
        }
        Isian(judul, { judul = it }, "Pekerjaan yang diserahkan", petunjuk = "Contoh: Commissioning GI 150 kV bay 1 dan 2")
        Isian(termin, { termin = it.filter(Char::isDigit).take(3) }, "Termin", papanKetik = KeyboardType.Number, akhiran = "% dari nilai kontrak")
        Isian(penandatangan, { penandatangan = it }, "Nama dan jabatan penandatangan klien")
        KanvasTtd(ttd, "Tanda tangan klien")
        Pesan("Setelah terkirim, Finance otomatis menerima draf invoice sesuai termin.", Nada.INFO)
    }
}

// ----------------------------------------------------------------------------- Survei atap PLTS

private val JENIS_ATAP = listOf("metal_deck" to "Metal deck", "beton" to "Dak beton", "genteng" to "Genteng", "spandek" to "Spandek", "lainnya" to "Lainnya")
private val ORIENTASI = listOf("utara" to "Utara", "timur" to "Timur", "selatan" to "Selatan", "barat" to "Barat", "datar" to "Datar")

@Composable
fun LayarSurvei() {
    val nav = LocalNav.current
    DenganIzin(listOf(Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION), "Survei atap", "Lokasi dipakai untuk menandai titik bangunan yang disurvei.", onBatal = nav::kembali) {
        FormSurvei()
    }
}

@Composable
private fun FormSurvei() {
    val nav = LocalNav.current
    val ctx = LocalContext.current
    val cakupan = rememberCoroutineScope()
    val pengirim = rememberPengirim()
    val kamera = rememberPengambilFoto()
    var nama by remember { mutableStateOf("") }
    var klien by remember { mutableStateOf("") }
    var luas by remember { mutableStateOf("") }
    var atap by remember { mutableStateOf<String?>(null) }
    var arah by remember { mutableStateOf<String?>(null) }
    var miring by remember { mutableStateOf("") }
    var catatan by remember { mutableStateOf("") }
    var titik by remember { mutableStateOf<Titik?>(null) }
    var mencari by remember { mutableStateOf(false) }
    val foto = remember { mutableStateListOf<File>() }

    pengirim.idKlien?.let { id ->
        SuksesKiriman(id, "Survei tersimpan", "$nama, $luas m²", onSelesai = nav::kembali)
        return
    }
    if (lapisanKamera(kamera)) return
    val luasM2 = luas.replace(',', '.').toDoubleOrNull()
    val derajat = miring.replace(',', '.').toDoubleOrNull()
    LayarGulir("Survei atap PLTS", kembali = nav::kembali, bawah = {
        TombolTahan("Tahan untuk simpan survei", aktif = nama.trim().length >= 3 && luasM2 != null && luasM2 > 0 && atap != null && arah != null && derajat != null && derajat in 0.0..60.0 && foto.isNotEmpty(), onSelesai = {
            pengirim.kirim("survei", "Survei ${nama.trim()}", buildJsonObject {
                put("namaLokasi", nama.trim()); if (klien.isNotBlank()) put("klien", klien.trim())
                titik?.let { put("lat", it.lat); put("lng", it.lng) }
                put("luasAtapM2", luasM2!!); put("jenisAtap", atap!!); put("orientasi", arah!!); put("kemiringanDeg", derajat!!)
                if (catatan.isNotBlank()) put("catatan", catatan.trim())
            }, fotoDaftar = mapOf("fotoPaths" to foto.toList()), folder = "survei")
        })
    }) {
        Isian(nama, { nama = it }, "Nama lokasi / bangunan")
        Isian(klien, { klien = it }, "Calon klien (opsional)")
        Kartu {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Column(Modifier.weight(1f)) {
                    Text("Titik lokasi", style = MaterialTheme.typography.bodyLarge, fontWeight = FontWeight.Medium, color = Warna.Teks)
                    Text(titik?.let { "${Foto.koordinat(it.lat, it.lng)}, akurasi ${it.akurasi.toInt()} m" } ?: "Belum diambil", style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar)
                }
                TextButton(enabled = !mencari, onClick = {
                    mencari = true
                    cakupan.launch { titik = Lokasi.ambil(ctx); mencari = false }
                }) { Text(if (mencari) "Mencari…" else if (titik == null) "Ambil titik" else "Ambil ulang") }
            }
        }
        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            Isian(luas, { luas = it.filter { c -> c.isDigit() || c == ',' || c == '.' } }, "Luas atap", modifier = Modifier.weight(1f), papanKetik = KeyboardType.Decimal, akhiran = "m²")
            Isian(miring, { miring = it.filter { c -> c.isDigit() || c == ',' || c == '.' } }, "Kemiringan", modifier = Modifier.weight(1f), papanKetik = KeyboardType.Decimal, akhiran = "°")
        }
        JudulBagian("Jenis atap")
        DaftarPilih(JENIS_ATAP, atap, { atap = it })
        JudulBagian("Arah hadap")
        DaftarPilih(ORIENTASI, arah, { arah = it })
        Isian(catatan, { catatan = it }, "Catatan (bayangan, akses, panel listrik)", baris = 3)
        DeretFoto("Foto atap", foto, 8, onTambah = { kamera.buka("Foto atap dan sekitarnya") { foto.add(it) } }, onHapus = { foto.remove(it); it.delete() })
    }
}
