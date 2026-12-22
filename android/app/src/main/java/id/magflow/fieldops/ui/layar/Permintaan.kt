package id.magflow.fieldops.ui.layar

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.ShoppingCart
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import id.magflow.fieldops.ui.BarisHasil
import id.magflow.fieldops.ui.LocalNav
import id.magflow.fieldops.ui.SuksesKiriman
import id.magflow.fieldops.ui.TeksGalat
import id.magflow.fieldops.ui.beranda
import id.magflow.fieldops.ui.komponen.Isian
import id.magflow.fieldops.ui.komponen.IsianTanggal
import id.magflow.fieldops.ui.komponen.JudulBagian
import id.magflow.fieldops.ui.komponen.Kartu
import id.magflow.fieldops.ui.komponen.Kosong
import id.magflow.fieldops.ui.komponen.Layar
import id.magflow.fieldops.ui.komponen.LayarGulir
import id.magflow.fieldops.ui.komponen.Lencana
import id.magflow.fieldops.ui.komponen.LencanaStatus
import id.magflow.fieldops.ui.komponen.Nada
import id.magflow.fieldops.ui.komponen.TombolTahan
import id.magflow.fieldops.ui.komponen.TombolUtama
import id.magflow.fieldops.ui.rememberPengirim
import id.magflow.fieldops.ui.tema.Warna
import id.magflow.fieldops.util.Waktu
import kotlinx.serialization.json.addJsonObject
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.put
import kotlinx.serialization.json.putJsonArray

private class BarisBarang {
    var nama by mutableStateOf("")
    var qty by mutableStateOf("1")
    var satuan by mutableStateOf("")
    val jumlah: Double get() = qty.replace(',', '.').toDoubleOrNull() ?: 0.0
    val lengkap: Boolean get() = nama.trim().length >= 2 && jumlah > 0 && satuan.isNotBlank()
}

/** Minta material atau alat untuk site; PM memutuskan, lalu bagian pengadaan memesan. */
@Composable
fun LayarPermintaan() {
    val nav = LocalNav.current
    val b = beranda() ?: return
    val site = b.site
    val pengirim = rememberPengirim()
    var baru by remember { mutableStateOf(false) }
    var dibutuhkan by remember { mutableStateOf("") }
    var catatan by remember { mutableStateOf("") }
    val barang = remember { mutableStateListOf(BarisBarang()) }

    pengirim.idKlien?.let { id ->
        SuksesKiriman(id, "Permintaan terkirim", "${barang.size} barang untuk ${site?.nama}, menunggu persetujuan PM.", onSelesai = nav::kembali) { h ->
            h?.get("nomor")?.jsonPrimitive?.content?.let { BarisHasil("Nomor", it) }
        }
        return
    }
    if (baru && site != null) {
        LayarGulir("Minta barang", kembali = { baru = false }, subjudul = site.nama, bawah = {
            TeksGalat(pengirim.galat)
            TombolTahan("Tahan untuk kirim", aktif = barang.all { it.lengkap }, onSelesai = {
                pengirim.kirim("permintaan_barang", "Permintaan ${barang.size} barang", buildJsonObject {
                    put("siteId", site.id)
                    if (dibutuhkan.isNotBlank()) put("dibutuhkan", dibutuhkan)
                    if (catatan.isNotBlank()) put("catatan", catatan.trim())
                    putJsonArray("barang") {
                        barang.forEach { r -> addJsonObject { put("nama", r.nama.trim()); put("qty", r.jumlah); put("satuan", r.satuan.trim()) } }
                    }
                })
            })
        }) {
            barang.forEachIndexed { i, r ->
                Kartu {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        JudulBagian("Barang ${i + 1}", Modifier.weight(1f))
                        if (barang.size > 1) TextButton(onClick = { barang.removeAt(i) }) { Text("Hapus", color = Warna.Bahaya) }
                    }
                    Column(Modifier.padding(top = 4.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Isian(r.nama, { r.nama = it.take(120) }, "Nama barang", petunjuk = "Contoh: Kabel NYM 3x2,5")
                        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                            Isian(r.qty, { r.qty = it.filter { c -> c.isDigit() || c == ',' || c == '.' }.take(8) }, "Jumlah", modifier = Modifier.weight(1f), papanKetik = KeyboardType.Decimal)
                            Isian(r.satuan, { r.satuan = it.take(20) }, "Satuan", petunjuk = "roll, buah", modifier = Modifier.weight(1f))
                        }
                    }
                }
            }
            if (barang.size < 30) TextButton(onClick = { barang.add(BarisBarang()) }, contentPadding = PaddingValues(0.dp)) { Text("+ Tambah barang") }
            IsianTanggal(dibutuhkan, { dibutuhkan = it }, "Dibutuhkan tanggal (opsional)")
            Isian(catatan, { catatan = it.take(500) }, "Catatan (opsional)", baris = 2)
        }
        return
    }
    Layar("Permintaan barang", kembali = nav::kembali, subjudul = site?.nama, bawah = if (site?.projectId == null) null else {
        { TombolUtama("Minta barang", onClick = { baru = true; dibutuhkan = ""; catatan = ""; barang.clear(); barang.add(BarisBarang()) }) }
    }) {
        if (b.permintaanBarang.isEmpty()) item {
            Kosong("Belum ada permintaan", if (site?.projectId == null) "Anda perlu ditugaskan ke site lebih dulu." else "Minta material atau alat yang kurang di site.", Icons.Outlined.ShoppingCart)
        }
        items(b.permintaanBarang, key = { it.id }) { p ->
            Kartu {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(p.nomor, style = MaterialTheme.typography.bodyLarge, fontWeight = FontWeight.Medium, color = Warna.Teks, modifier = Modifier.weight(1f))
                    when (p.status) {
                        "dipesan" -> Lencana("Dipesan", Nada.INFO)
                        "diterima" -> Lencana("Sudah tiba", Nada.AMAN)
                        else -> LencanaStatus(p.status)
                    }
                }
                Text(p.barang.joinToString(", ") { "${it.nama} ${Waktu.angka(it.qty)} ${it.satuan}" }, style = MaterialTheme.typography.bodyMedium, color = Warna.TeksRedup)
                Text(
                    "Diminta ${Waktu.tanggal(p.tanggal.take(10))}" + (p.dibutuhkan?.let { ", dibutuhkan ${Waktu.tanggal(it)}" } ?: ""),
                    style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar,
                )
                p.alasan?.let { Text("Catatan PM: $it", style = MaterialTheme.typography.bodySmall, color = Warna.Bahaya) }
            }
        }
    }
}
