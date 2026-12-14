package id.magflow.fieldops.ui.layar

import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import id.magflow.fieldops.data.Kasbon
import id.magflow.fieldops.ui.LocalNav
import id.magflow.fieldops.ui.LocalWadah
import id.magflow.fieldops.ui.SuksesKiriman
import id.magflow.fieldops.ui.beranda
import id.magflow.fieldops.ui.rememberPengirim
import id.magflow.fieldops.ui.komponen.BarisInfo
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
import id.magflow.fieldops.ui.komponen.Pesan
import id.magflow.fieldops.ui.komponen.Segmen
import id.magflow.fieldops.ui.komponen.TombolKedua
import id.magflow.fieldops.ui.komponen.TombolTahan
import id.magflow.fieldops.ui.komponen.TombolUtama
import id.magflow.fieldops.ui.tema.Warna
import id.magflow.fieldops.util.Waktu
import kotlinx.coroutines.launch
import kotlinx.serialization.json.addJsonObject
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put
import kotlinx.serialization.json.putJsonArray

// ----------------------------------------------------------------------------- Kasbon

private val TENOR = listOf(1 to "1 bln", 2 to "2 bln", 3 to "3 bln", 6 to "6 bln")

@Composable
private fun StatusKasbon(k: Kasbon) {
    when (k.status) {
        "disetujui" -> Lencana("Dicicil", Nada.INFO)
        "lunas" -> Lencana("Lunas", Nada.AMAN)
        else -> LencanaStatus(k.status)
    }
}

@Composable
fun LayarKasbon() {
    val w = LocalWadah.current
    val nav = LocalNav.current
    val b = beranda() ?: return
    val cakupan = rememberCoroutineScope()
    val pengirim = rememberPengirim()
    var baru by remember { mutableStateOf(false) }
    var nominal by remember { mutableStateOf("") }
    var tenor by remember { mutableStateOf(1) }
    var alasan by remember { mutableStateOf("") }
    val dibatalkan = remember { mutableStateMapOf<String, Boolean>() }

    pengirim.idKlien?.let { id ->
        SuksesKiriman(id, "Kasbon diajukan", "${Waktu.rupiah(nominal.toLongOrNull() ?: 0)} · menunggu persetujuan HR atau Finance.", onSelesai = nav::kembali)
        return
    }
    if (baru) {
        val n = nominal.toLongOrNull()
        val cicil = n?.let { (it + tenor - 1) / tenor }
        LayarGulir("Ajukan kasbon", kembali = { baru = false }, bawah = {
            TombolTahan("Tahan untuk ajukan", aktif = n != null && n >= 50_000 && alasan.trim().length >= 3, onSelesai = {
                pengirim.kirim("kasbon", "Kasbon ${Waktu.rupiah(n!!)}", buildJsonObject {
                    put("nominal", n); put("tenor", tenor); put("alasan", alasan.trim())
                })
            })
        }) {
            Isian(nominal, { nominal = it.filter(Char::isDigit).take(8) }, "Nominal", papanKetik = KeyboardType.Number, akhiran = n?.let { Waktu.rupiah(it) }, petunjuk = "Minimal Rp50.000")
            Text("Dicicil dari gaji selama", style = MaterialTheme.typography.bodyMedium, color = Warna.TeksRedup)
            Segmen(TENOR, tenor, { tenor = it })
            if (cicil != null && cicil > 0) Pesan("Potongan gaji ${Waktu.rupiah(cicil)} per bulan selama $tenor bulan, mulai periode payroll berikutnya setelah disetujui.", Nada.INFO)
            Isian(alasan, { alasan = it }, "Keperluan", baris = 3)
        }
        return
    }
    val berjalan = b.kasbonSaya.filter { it.status == "disetujui" }
    Layar("Kasbon", kembali = nav::kembali, bawah = { TombolUtama("Ajukan kasbon", onClick = { baru = true; nominal = ""; tenor = 1; alasan = "" }) }) {
        if (berjalan.isNotEmpty()) {
            item {
                Kartu {
                    Text("Sisa kasbon", style = MaterialTheme.typography.bodyMedium, color = Warna.TeksRedup)
                    Text(Waktu.rupiah(berjalan.sumOf { it.sisa ?: it.nominal }), style = MaterialTheme.typography.headlineSmall, color = Warna.Navy)
                    Text("Dipotong ${Waktu.rupiah(berjalan.sumOf { it.cicilan })} per bulan dari gaji", style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar)
                }
            }
        }
        if (b.kasbonSaya.isEmpty()) item { Kosong("Belum ada kasbon", "Kasbon yang disetujui dipotong otomatis dari gaji.") }
        items(b.kasbonSaya, key = { it.id }) { k ->
            val batal = dibatalkan[k.id] == true
            Kartu {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(Waktu.rupiah(k.nominal), style = MaterialTheme.typography.titleMedium, color = Warna.Navy, modifier = Modifier.weight(1f))
                    if (batal) LencanaStatus("dibatalkan") else StatusKasbon(k)
                }
                Text("${Waktu.tanggal(k.tanggal)} · ${k.tenor} bulan · ${k.alasan}", style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar, maxLines = 2, overflow = TextOverflow.Ellipsis)
                if (k.status == "disetujui" && k.sisa != null) Text("Sisa ${Waktu.rupiah(k.sisa)}", style = MaterialTheme.typography.bodySmall, color = Warna.TeksRedup)
                k.catatan?.let { Text("Catatan: $it", style = MaterialTheme.typography.bodySmall, color = Warna.TeksRedup) }
                if (k.status == "menunggu" && !batal) {
                    TextButton(onClick = {
                        dibatalkan[k.id] = true
                        cakupan.launch { w.repo.antre("kasbon_batal", "Batalkan kasbon", buildJsonObject { put("id", k.id) }) }
                    }) { Text("Batalkan pengajuan", color = Warna.Bahaya) }
                }
            }
        }
    }
}

// ----------------------------------------------------------------------------- Dana operasional site

private class BarisDana {
    var uraian by mutableStateOf("")
    var qty by mutableStateOf("1")
    var harga by mutableStateOf("")
    val total: Long get() = (qty.replace(',', '.').toDoubleOrNull() ?: 0.0).let { q -> ((harga.toLongOrNull() ?: 0L) * q).toLong() }
    val lengkap: Boolean get() = uraian.trim().length >= 2 && (qty.replace(',', '.').toDoubleOrNull() ?: 0.0) > 0 && (harga.toLongOrNull() ?: 0L) > 0
}

private val STATUS_DANA = mapOf(
    "menunggu" to ("Menunggu" to Nada.WASPADA),
    "disetujui" to ("Disetujui, belum cair" to Nada.INFO),
    "dicairkan" to ("Sudah cair" to Nada.INFO),
    "selesai" to ("Selesai" to Nada.AMAN),
    "ditolak" to ("Ditolak" to Nada.BAHAYA),
    "dibatalkan" to ("Dibatalkan" to Nada.INFO),
)

@Composable
fun LayarDanaSite() {
    val nav = LocalNav.current
    val b = beranda() ?: return
    val site = b.site
    val pengirim = rememberPengirim()
    var baru by remember { mutableStateOf(false) }
    var keperluan by remember { mutableStateOf("") }
    var tanggal by remember { mutableStateOf("") }
    val baris = remember { mutableStateListOf(BarisDana()) }

    pengirim.idKlien?.let { id ->
        SuksesKiriman(id, "Dana diajukan", "${Waktu.rupiah(baris.sumOf { it.total })} · menunggu persetujuan PM atau Finance.", onSelesai = nav::kembali)
        return
    }
    if (site == null) {
        Layar("Dana operasional", kembali = nav::kembali) { item { Kosong("Belum ditugaskan di site", "Dana operasional diajukan untuk site tempat Anda bertugas.") } }
        return
    }
    if (baru) {
        val total = baris.sumOf { it.total }
        LayarGulir("Ajukan dana site", kembali = { baru = false }, bawah = {
            TombolTahan("Tahan untuk ajukan ${Waktu.rupiah(total)}", aktif = keperluan.trim().length >= 3 && baris.all { it.lengkap }, onSelesai = {
                pengirim.kirim("dana_site", "Dana site ${Waktu.rupiah(total)}", buildJsonObject {
                    put("siteId", site.id); put("keperluan", keperluan.trim())
                    if (tanggal.isNotBlank()) put("tanggal", tanggal)
                    putJsonArray("rincian") {
                        baris.forEach { r ->
                            addJsonObject {
                                put("uraian", r.uraian.trim()); put("qty", r.qty.replace(',', '.').toDouble()); put("harga", r.harga.toLong())
                            }
                        }
                    }
                })
            })
        }) {
            Pesan("Untuk ${site.nama}", Nada.INFO)
            Isian(keperluan, { keperluan = it }, "Keperluan", petunjuk = "Contoh: Operasional minggu 2: BBM genset, konsumsi lembur")
            IsianTanggal(tanggal, { tanggal = it }, "Dibutuhkan tanggal (opsional)")
            JudulBagian("Rincian")
            baris.forEachIndexed { i, r ->
                Kartu {
                    Isian(r.uraian, { r.uraian = it }, "Uraian ${i + 1}")
                    Row {
                        Isian(r.qty, { r.qty = it.filter { c -> c.isDigit() || c == ',' || c == '.' }.take(7) }, "Jumlah", modifier = Modifier.weight(1f), papanKetik = KeyboardType.Decimal)
                        Spacer(Modifier.width(10.dp))
                        Isian(r.harga, { r.harga = it.filter(Char::isDigit).take(10) }, "Harga satuan", modifier = Modifier.weight(2f), papanKetik = KeyboardType.Number, akhiran = r.harga.toLongOrNull()?.let { Waktu.rupiah(it) })
                    }
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text("Subtotal ${Waktu.rupiah(r.total)}", style = MaterialTheme.typography.bodySmall, color = Warna.TeksRedup, modifier = Modifier.weight(1f))
                        if (baris.size > 1) TextButton(onClick = { baris.removeAt(i) }) { Text("Hapus", color = Warna.Bahaya) }
                    }
                }
            }
            if (baris.size < 30) TombolKedua("Tambah baris", onClick = { baris.add(BarisDana()) })
            BarisInfo("Total", Waktu.rupiah(total), tebal = true)
        }
        return
    }
    Layar(
        "Dana operasional",
        kembali = nav::kembali,
        bawah = {
            if (b.bisaAjukanDana) TombolUtama("Ajukan dana site", onClick = { baru = true; keperluan = ""; tanggal = ""; baris.clear(); baris.add(BarisDana()) })
        },
    ) {
        item { Text(site.nama, style = MaterialTheme.typography.bodyMedium, color = Warna.TeksRedup) }
        if (!b.bisaAjukanDana) item { Pesan("Dana operasional diajukan oleh site lead. Hubungi site lead bila site butuh dana.", Nada.INFO) }
        if (b.danaSite.isEmpty()) item { Kosong("Belum ada pengajuan dana") }
        items(b.danaSite, key = { it.id }) { d ->
            val (lb, nd) = STATUS_DANA[d.status] ?: (d.status to Nada.INFO)
            Kartu {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(Waktu.rupiah(d.nominal), style = MaterialTheme.typography.titleMedium, color = Warna.Navy, modifier = Modifier.weight(1f))
                    Lencana(lb, nd)
                }
                Text("${Waktu.tanggal(d.tanggal)} · ${d.keperluan}", style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar, maxLines = 2, overflow = TextOverflow.Ellipsis)
                d.realisasi?.let { Text("Realisasi ${Waktu.rupiah(it)}", style = MaterialTheme.typography.bodySmall, color = Warna.TeksRedup) }
                d.catatan?.let { Text("Catatan: $it", style = MaterialTheme.typography.bodySmall, color = Warna.TeksRedup) }
            }
        }
    }
}
