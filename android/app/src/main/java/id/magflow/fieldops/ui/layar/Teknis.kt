package id.magflow.fieldops.ui.layar

import id.magflow.fieldops.ui.komponen.DaftarPilih
import id.magflow.fieldops.ui.komponen.GrupBaris
import id.magflow.fieldops.ui.komponen.Panah
import id.magflow.fieldops.ui.komponen.JudulBagian
import id.magflow.fieldops.data.MasukanUji
import kotlin.math.pow
import kotlin.math.sqrt
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.QrCodeScanner
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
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
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import id.magflow.fieldops.data.Alat
import id.magflow.fieldops.data.CekPadam
import id.magflow.fieldops.data.GalatApi
import id.magflow.fieldops.data.JsonApi
import id.magflow.fieldops.data.KolomUji
import id.magflow.fieldops.data.Padam
import id.magflow.fieldops.data.TemplateUji
import id.magflow.fieldops.ui.BarisHasil
import id.magflow.fieldops.ui.lapisanKamera
import id.magflow.fieldops.ui.LocalNav
import id.magflow.fieldops.ui.LocalWadah
import id.magflow.fieldops.ui.SuksesKiriman
import id.magflow.fieldops.ui.TeksGalat
import id.magflow.fieldops.ui.beranda
import id.magflow.fieldops.ui.rememberPengambilFoto
import id.magflow.fieldops.ui.rememberPengirim
import id.magflow.fieldops.ui.komponen.BarisCentang
import id.magflow.fieldops.ui.komponen.BarisInfo
import id.magflow.fieldops.ui.komponen.DeretFoto
import id.magflow.fieldops.ui.komponen.Isian
import id.magflow.fieldops.ui.komponen.Kartu
import id.magflow.fieldops.ui.komponen.Kosong
import id.magflow.fieldops.ui.komponen.Layar
import id.magflow.fieldops.ui.komponen.LayarGulir
import id.magflow.fieldops.ui.komponen.Lencana
import id.magflow.fieldops.ui.komponen.Nada
import id.magflow.fieldops.ui.komponen.Pesan
import id.magflow.fieldops.ui.komponen.PindaiQr
import id.magflow.fieldops.ui.komponen.TombolKedua
import id.magflow.fieldops.ui.komponen.TombolTahan
import id.magflow.fieldops.ui.komponen.TombolUtama
import id.magflow.fieldops.ui.tema.Warna
import id.magflow.fieldops.util.Berbagi
import id.magflow.fieldops.util.Waktu
import kotlinx.coroutines.launch
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.booleanOrNull
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.put
import java.io.File
import java.text.NumberFormat
import kotlin.math.abs
import kotlin.math.round

// ----------------------------------------------------------------------------- Penilaian uji (sama dengan lib/kontrak/uji.ts)

data class NilaiKolom(val terisi: Boolean, val lulus: Boolean, val keterangan: String)

private val fAngka = NumberFormat.getNumberInstance(Waktu.id).apply { maximumFractionDigits = 3 }

/** Konstanta kurva IEC 60255-151: t = TMS x k / ((I/Is)^a - 1). */
private val KURVA_RELE = mapOf(
    "Standard inverse" to (0.14 to 0.02), "Very inverse" to (13.5 to 1.0), "Extremely inverse" to (80.0 to 2.0), "Long time inverse" to (120.0 to 1.0),
)

/** Isian satu masukan butir berhitung disimpan dengan kunci "butir.masukan". */
fun kunciMasukan(k: KolomUji, m: MasukanUji) = "${k.kode}.${m.kode}"

private fun angka(t: String?) = t?.trim()?.replace(',', '.')?.toDoubleOrNull()

/** Butir yang nilainya dihitung dari beberapa isian, sama dengan nilaiHitung di lib/kontrak/uji.ts. */
fun nilaiHitung(k: KolomUji, isi: Map<String, String>): NilaiKolom {
    val masukan = k.masukan.orEmpty()
    val a = mutableMapOf<String, Double>()
    val s = mutableMapOf<String, String>()
    for (m in masukan) {
        val v = isi[kunciMasukan(k, m)]
        if (m.pilihan != null) {
            if (v == null || v !in m.pilihan) return NilaiKolom(false, false, "Belum diisi")
            s[m.kode] = v
            continue
        }
        val n = angka(v) ?: return NilaiKolom(false, false, "Belum diisi")
        if (if (m.kode == "suhu") n < -10 || n > 150 else n <= 0) return NilaiKolom(false, false, "${m.label} tidak masuk akal")
        a[m.kode] = n
    }
    fun x(kode: String) = a[kode] ?: Double.NaN
    val batas = k.batas ?: 0.0
    if (k.jenis == "ip" || k.jenis == "isolasi_suhu") {
        val n = round((if (k.jenis == "ip") x("r10") / x("r1") else x("r") * 2.0.pow((x("suhu") - 20) / 10)) * 1000) / 1000
        val lulus = n >= batas
        val satuan = if (k.jenis == "isolasi_suhu") " MΩ" else ""
        return NilaiKolom(true, lulus, "${if (k.jenis == "ip") "Indeks polarisasi" else "Pada 20 °C"} ${fAngka.format(n)}$satuan, batas minimal ${fAngka.format(batas)}$satuan")
    }
    val harusnya = when (k.jenis) {
        "rasio_tap" -> when (s["hubungan"]) {
            "Dyn" -> x("hv") * sqrt(3.0) / x("lv")
            "Yd" -> x("hv") / sqrt(3.0) / x("lv")
            else -> x("hv") / x("lv")
        }
        "waktu_rele" -> {
            if (x("i") <= x("is")) return NilaiKolom(false, false, "Arus uji harus di atas setelan arus")
            if (s["kurva"] == "Waktu tetap") x("tms") else {
                val (kk, pangkat) = KURVA_RELE[s["kurva"]] ?: return NilaiKolom(false, false, "Belum diisi")
                x("tms") * kk / ((x("i") / x("is")).pow(pangkat) - 1)
            }
        }
        else -> return NilaiKolom(false, false, "Perbarui aplikasi untuk mengisi butir ini")
    }
    val galat = round((x("ukur") - harusnya) / harusnya * 100 * 1000) / 1000
    return NilaiKolom(true, abs(galat) <= batas, "Seharusnya ${fAngka.format(harusnya)}${if (k.jenis == "waktu_rele") " detik" else ""}, galat ${fAngka.format(galat)}% (batas ±${fAngka.format(batas)}%)")
}

fun nilaiKolom(k: KolomUji, mentah: String?): NilaiKolom {
    if (k.jenis == "pilihan") {
        if (mentah.isNullOrBlank()) return NilaiKolom(false, false, "Belum diisi")
        val lulus = mentah == (k.lulusJika ?: k.pilihan?.firstOrNull())
        return NilaiKolom(true, lulus, if (lulus) "Sesuai" else "Tidak sesuai")
    }
    val n = mentah?.replace(',', '.')?.toDoubleOrNull() ?: return NilaiKolom(false, false, "Belum diisi")
    if (k.jenis == "rasio") {
        val nominal = k.nominal ?: 0.0
        if (nominal == 0.0) return NilaiKolom(true, false, "Nominal template belum diatur")
        val galat = round((n - nominal) / nominal * 100 * 1000) / 1000
        val batas = k.galatMaksPersen ?: 0.5
        return NilaiKolom(true, abs(galat) <= batas, "Galat ${fAngka.format(galat)}% (batas ±${fAngka.format(batas)}%)")
    }
    val batas = k.batas ?: 0.0
    val lulus = if (k.jenis == "min") n >= batas else n <= batas
    return NilaiKolom(true, lulus, "${if (lulus) "Memenuhi" else "Di luar batas"} ${if (k.jenis == "min") "≥" else "≤"} ${fAngka.format(batas)}${k.satuan?.let { " $it" } ?: ""}")
}

// ----------------------------------------------------------------------------- Form uji

@Composable
fun LayarUji() {
    val w = LocalWadah.current
    val nav = LocalNav.current
    val ctx = LocalContext.current
    val b = beranda() ?: return
    val site = b.site ?: return PerluSite("Form uji")
    val pengirim = rememberPengirim()
    val cakupan = rememberCoroutineScope()
    var tpl by remember { mutableStateOf<TemplateUji?>(null) }
    var alatKode by remember { mutableStateOf<String?>(null) }
    var saksi by remember { mutableStateOf("") }
    var pindai by remember { mutableStateOf(false) }
    val nilai = remember { mutableStateMapOf<String, String>() }
    var memuatPdf by remember { mutableStateOf<String?>(null) }
    var galatPdf by remember { mutableStateOf<String?>(null) }

    fun bagikanPdf(kode: String) {
        memuatPdf = kode
        galatPdf = null
        cakupan.launch {
            try {
                val f = w.api.unduhPdfUji(kode, File(File(ctx.cacheDir, "dokumen"), "$kode.pdf"))
                Berbagi.berkas(ctx, f, "application/pdf", "Laporan uji $kode")
            } catch (e: GalatApi) {
                galatPdf = e.message
            } finally {
                memuatPdf = null
            }
        }
    }

    pengirim.idKlien?.let { id ->
        SuksesKiriman(id, "Hasil uji tersimpan", "${tpl?.nama}, ${site.nama}", onSelesai = nav::kembali) { h ->
            if (h != null) {
                val kode = h["kode"]?.jsonPrimitive?.content
                val lulus = h["lulus"]?.jsonPrimitive?.booleanOrNull == true
                BarisHasil("Kesimpulan", if (lulus) "Lulus" else "Tidak lulus")
                if (kode != null) {
                    BarisHasil("Kode verifikasi", kode)
                    TombolKedua(if (memuatPdf != null) "Menyiapkan PDF…" else "Bagikan PDF ber-QR", aktif = memuatPdf == null, warna = androidx.compose.ui.graphics.Color.White, onClick = { bagikanPdf(kode) })
                    galatPdf?.let { BarisHasil("PDF", it) }
                }
            }
        }
        return
    }
    if (pindai) {
        PindaiQr("Arahkan ke QR pada alat ukur", onHasil = { alatKode = kodeDariQr(it); pindai = false }, onBatal = { pindai = false })
        return
    }

    val t = tpl
    if (t == null) {
        Layar("Form uji", kembali = nav::kembali, subjudul = site.nama) {
            if (b.templateUji.isEmpty()) item { Kosong("Belum ada template uji aktif", "Template dibuat oleh engineer di Panel Kantor.") }
            items(b.templateUji, key = { it.id }) { x ->
                Kartu(onClick = { tpl = x; nilai.clear() }) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Column(Modifier.weight(1f)) {
                            Text(x.nama, style = MaterialTheme.typography.titleMedium, color = Warna.Teks)
                            Text(x.deskripsi ?: "${x.kolom.size} butir pengukuran", style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar)
                        }
                        Panah()
                    }
                }
            }
            if (b.ujiSaya.isNotEmpty()) {
                item { JudulBagian("Riwayat uji saya") }
                items(b.ujiSaya, key = { it.kode }) { u ->
                    Kartu {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text(u.judul, style = MaterialTheme.typography.bodyLarge, modifier = Modifier.weight(1f))
                            Lencana(if (u.lulus) "Lulus" else "Tidak lulus", if (u.lulus) Nada.AMAN else Nada.BAHAYA)
                        }
                        Text("${u.kode}, ${Waktu.tanggal(u.tanggal)}", style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar)
                        TextButton(onClick = { bagikanPdf(u.kode) }, enabled = memuatPdf == null, contentPadding = androidx.compose.foundation.layout.PaddingValues(0.dp)) { Text(if (memuatPdf == u.kode) "Menyiapkan PDF…" else "Bagikan PDF") }
                    }
                }
                galatPdf?.let { g -> item { Pesan(g, Nada.WASPADA) } }
            }
        }
        return
    }

    val alat = b.alat.firstOrNull { it.kode.equals(alatKode, ignoreCase = true) }
    val penilaian = t.kolom.map { it to if (it.masukan != null) nilaiHitung(it, nilai) else nilaiKolom(it, nilai[it.kode]) }
    val lengkap = penilaian.all { it.second.terisi }
    val lulus = lengkap && penilaian.all { it.second.lulus }
    LayarGulir(t.nama, kembali = { tpl = null }, subjudul = site.nama, bawah = {
        if (lengkap) Pesan(if (lulus) "Semua butir memenuhi syarat." else "Ada butir di luar batas. Hasil tetap disimpan sebagai tidak lulus.", if (lulus) Nada.AMAN else Nada.BAHAYA)
        TeksGalat(pengirim.galat)
        TombolTahan("Tahan untuk simpan hasil", aktif = lengkap && alat != null && !alat.kalibrasiLewat && saksi.trim().length >= 3, onSelesai = {
            pengirim.kirim("uji", "Uji ${t.nama}", buildJsonObject {
                put("templateId", t.id); put("siteId", site.id); put("alatKode", alat!!.kode); put("saksi", saksi.trim())
                put("nilai", JsonObject(t.kolom.associate { k ->
                    if (k.masukan != null) return@associate k.kode to JsonObject(k.masukan.associate { m ->
                        val v = nilai[kunciMasukan(k, m)].orEmpty()
                        m.kode to (if (m.pilihan != null) JsonPrimitive(v) else JsonPrimitive(angka(v)))
                    })
                    val v = nilai[k.kode]!!
                    k.kode to (if (k.jenis == "pilihan") JsonPrimitive(v) else JsonPrimitive(v.replace(',', '.').toDouble()))
                }))
            })
        })
    }) {
        when {
            alat == null && alatKode != null -> Pesan("Kode $alatKode tidak dikenal.", Nada.BAHAYA)
            alat == null -> Text("Pindai QR alat ukur atau pilih alat yang sedang Anda pegang.", style = MaterialTheme.typography.bodyMedium, color = Warna.TeksRedup)
            alat.kalibrasiLewat -> Pesan("${alat.nama} lewat kalibrasi (${Waktu.tanggal(alat.kalibrasiSampai)}). Hasil uji tidak sah.", Nada.BAHAYA)
            else -> Pesan("${alat.nama}, kalibrasi berlaku sampai ${Waktu.tanggal(alat.kalibrasiSampai)}", Nada.AMAN)
        }
        val lain = b.alat.filter { it.dipegangSaya && it.kode != alatKode }
        if (lain.isNotEmpty()) DaftarPilih(lain.map { it.kode to it.nama }, null, { alatKode = it })
        TombolKedua(if (alat == null) "Pindai QR alat" else "Ganti alat", ikon = Icons.Outlined.QrCodeScanner, onClick = { pindai = true })
        val saring = { x: String -> x.filter { c -> c.isDigit() || c == ',' || c == '.' || c == '-' } }
        penilaian.forEach { (k, n) ->
            Kartu {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(k.label, style = MaterialTheme.typography.titleMedium, color = Warna.Teks, modifier = Modifier.weight(1f))
                    if (n.terisi) Lencana(if (n.lulus) "Lulus" else "Tidak lulus", if (n.lulus) Nada.AMAN else Nada.BAHAYA)
                }
                Column(Modifier.padding(top = 6.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    val masukan = k.masukan
                    if (masukan != null) {
                        masukan.filter { it.pilihan != null }.forEach { m ->
                            Text(m.label, style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar)
                            DaftarPilih(m.pilihan!!.map { it to it }, nilai[kunciMasukan(k, m)], { nilai[kunciMasukan(k, m)] = it })
                        }
                        masukan.filter { it.pilihan == null }.forEach { m ->
                            Isian(nilai[kunciMasukan(k, m)] ?: "", { nilai[kunciMasukan(k, m)] = saring(it) }, m.label, papanKetik = KeyboardType.Decimal, akhiran = m.satuan)
                        }
                    } else if (k.jenis == "pilihan") {
                        DaftarPilih((k.pilihan ?: emptyList()).map { it to it }, nilai[k.kode], { nilai[k.kode] = it })
                    } else {
                        Isian(
                            nilai[k.kode] ?: "", { nilai[k.kode] = saring(it) },
                            if (k.jenis == "rasio") "Terukur, nominal ${fAngka.format(k.nominal ?: 0.0)}" else "Hasil ukur",
                            papanKetik = KeyboardType.Decimal, akhiran = k.satuan,
                        )
                    }
                }
                val keterangan = n.terisi || (n.keterangan != "Belum diisi")
                if (keterangan) Text(n.keterangan, style = MaterialTheme.typography.bodySmall, color = if (n.lulus) Warna.TeksSamar else Warna.Bahaya)
            }
        }
        Isian(saksi, { saksi = it }, "Nama saksi dari klien")
    }
}

/** QR alat berisi kode aset atau tautan yang berakhir dengan kode aset. */
fun kodeDariQr(isi: String): String = isi.trim().trimEnd('/').substringAfterLast('/').substringAfterLast('=').uppercase()

// ----------------------------------------------------------------------------- Alat & kalibrasi

@Composable
fun LayarAlat() {
    val nav = LocalNav.current
    val b = beranda() ?: return
    val pengirim = rememberPengirim()
    val kamera = rememberPengambilFoto()
    var pindai by remember { mutableStateOf(false) }
    var dipilih by remember { mutableStateOf<Alat?>(null) }
    var kodeTakDikenal by remember { mutableStateOf<String?>(null) }
    var kondisi by remember { mutableStateOf("baik") }
    val foto = remember { mutableStateListOf<File>() }

    pengirim.idKlien?.let { id ->
        val a = dipilih
        SuksesKiriman(id, if (a?.dipegangSaya == true) "Alat dikembalikan" else "Alat dipinjam", "${a?.nama} (${a?.kode})", onSelesai = nav::kembali)
        return
    }
    if (pindai) {
        PindaiQr("Arahkan ke QR pada alat", onHasil = { isi ->
            val k = kodeDariQr(isi)
            dipilih = b.alat.firstOrNull { it.kode.equals(k, true) }
            kodeTakDikenal = if (dipilih == null) k else null
            pindai = false
        }, onBatal = { pindai = false })
        return
    }
    if (lapisanKamera(kamera)) return

    val a = dipilih
    if (a != null) {
        LayarGulir(a.nama, kembali = { dipilih = null; foto.clear() }, subjudul = a.kode, bawah = {
            when {
                a.dipegangSaya -> TombolTahan("Tahan untuk kembalikan", aktif = foto.isNotEmpty(), onSelesai = {
                    pengirim.kirim("alat_kembali", "Kembalikan ${a.kode}", buildJsonObject { put("kode", a.kode); put("kondisi", kondisi) },
                        fotoTunggal = mapOf("fotoPath" to foto.first()), folder = "alat")
                })
                a.kalibrasiLewat -> Pesan("Alat lewat kalibrasi dan diblokir untuk dipinjam. Serahkan ke gudang.", Nada.BAHAYA)
                a.status == "dipinjam" -> Pesan("Sedang dipinjam rekan lain.", Nada.WASPADA)
                a.status == "kalibrasi" -> Pesan("Sedang dikalibrasi.", Nada.WASPADA)
                else -> TombolTahan("Tahan untuk pinjam", onSelesai = { pengirim.kirim("alat_pinjam", "Pinjam ${a.kode}", buildJsonObject { put("kode", a.kode) }) })
            }
        }) {
            Kartu {
                BarisInfo("Status", a.status.replaceFirstChar { it.uppercase() })
                BarisInfo("Kalibrasi sampai", Waktu.tanggal(a.kalibrasiSampai))
                a.lokasi?.let { BarisInfo("Lokasi", it) }
                if (a.kalibrasiLewat) Lencana("Lewat kalibrasi", Nada.BAHAYA)
            }
            if (a.dipegangSaya) {
                JudulBagian("Kondisi saat dikembalikan")
                DaftarPilih(listOf("baik" to "Baik", "rusak" to "Rusak", "perlu_kalibrasi" to "Perlu kalibrasi"), kondisi, { kondisi = it })
                DeretFoto("Foto kondisi alat", foto, 1, onTambah = { kamera.buka("Foto alat beserta kelengkapannya") { foto.add(it) } }, onHapus = { foto.remove(it); it.delete() })
            }
        }
        return
    }

    Layar("Alat dan kalibrasi", kembali = nav::kembali, bawah = { TombolUtama("Pindai QR alat", ikon = Icons.Outlined.QrCodeScanner, onClick = { pindai = true }) }) {
        kodeTakDikenal?.let { k -> item { Pesan("Alat dengan kode $k tidak terdaftar.", Nada.WASPADA) } }
        val saya = b.alat.filter { it.dipegangSaya }
        if (saya.isNotEmpty()) {
            item { JudulBagian("Sedang saya pegang") }
            items(saya, key = { "s" + it.id }) { BarisAlat(it) { dipilih = it } }
        }
        item { JudulBagian("Semua alat") }
        if (b.alat.isEmpty()) item { Kosong("Belum ada alat terdaftar") }
        items(b.alat.filter { !it.dipegangSaya }, key = { it.id }) { BarisAlat(it) { dipilih = it } }
    }
}

@Composable
private fun BarisAlat(a: Alat, onClick: () -> Unit) {
    Kartu(onClick = onClick) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f)) {
                Text(a.nama, style = MaterialTheme.typography.bodyLarge, color = Warna.Teks)
                Text("${a.kode}, kalibrasi sampai ${Waktu.tanggal(a.kalibrasiSampai)}", style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar)
            }
            when {
                a.kalibrasiLewat -> Lencana("Kalibrasi habis", Nada.BAHAYA)
                a.dipegangSaya -> Lencana("Kembalikan", Nada.INFO)
                a.status == "tersedia" -> Lencana("Tersedia", Nada.AMAN)
                else -> Lencana(a.status.replaceFirstChar { it.uppercase() }, Nada.WASPADA)
            }
        }
    }
}

// ----------------------------------------------------------------------------- Jendela padam (cek dua orang)

/** Sama dengan BUTIR_PADAM di lib/kontrak/hp.ts. */
val BUTIR_PADAM = listOf(
    "Seluruh personel keluar dari area bay",
    "Pembumian sementara sudah dilepas",
    "Gembok & tag LOTO sudah dicabut pemasangnya",
    "Alat uji & kabel injeksi sudah dilepas",
    "Panel kontrol & proteksi kembali ke posisi normal",
    "Koordinasi dengan dispatcher / UP2B sudah dilakukan",
)

private fun cek(e: kotlinx.serialization.json.JsonElement?): CekPadam? =
    (e as? JsonObject)?.let { runCatching { JsonApi.decodeFromJsonElement(CekPadam.serializer(), it) }.getOrNull() }

@Composable
fun LayarPadam() {
    val w = LocalWadah.current
    val nav = LocalNav.current
    val b = beranda() ?: return
    val site = b.site ?: return PerluSite("Jendela padam")
    val cakupan = rememberCoroutineScope()
    var aktif by remember { mutableStateOf<Padam?>(null) }
    val centang = remember { mutableStateListOf<String>() }
    val dikirim = remember { mutableStateListOf<String>() }

    val p = aktif
    if (p != null) {
        val c1 = cek(p.cek1)
        val c2 = cek(p.cek2)
        val sudahSaya = listOfNotNull(c1, c2).any { it.employeeId == b.profil.id } || p.id + "cek" in dikirim
        val duaLengkap = listOfNotNull(c1, c2).count { it.butir.containsAll(BUTIR_PADAM) } == 2
        LayarGulir("Jendela padam", kembali = { aktif = null; centang.clear() }, subjudul = "Izin ${p.nomorIzin}, batas ${Waktu.jam(p.batasPadam, site.zonaWaktu)}", bawah = {
            when {
                p.id + "siap" in dikirim -> Pesan("Laporan siap energize tersimpan.", Nada.AMAN)
                duaLengkap -> TombolTahan("Tahan untuk lapor siap energize", warna = Warna.Navy, onSelesai = {
                    dikirim.add(p.id + "siap")
                    cakupan.launch { w.repo.antre("padam_siap", "Siap energize ${p.nomorIzin}", buildJsonObject { put("id", p.id) }) }
                })
                sudahSaya -> Pesan("Cek Anda tersimpan. Menunggu orang kedua mencentang dari HP-nya.", Nada.INFO)
                else -> TombolTahan("Tahan untuk simpan cek saya", aktif = centang.size == BUTIR_PADAM.size, onSelesai = {
                    dikirim.add(p.id + "cek")
                    cakupan.launch {
                        w.repo.antre("padam_cek", "Cek padam ${p.nomorIzin}", buildJsonObject {
                            put("id", p.id); put("butir", JsonArray(centang.map { JsonPrimitive(it) }))
                        })
                    }
                })
            }
        }) {
            val sisa = runCatching { java.time.OffsetDateTime.parse(p.batasPadam).toInstant().toEpochMilli() - jamServer() }.getOrDefault(0L)
            val lewat = sisa <= 0
            Column(Modifier.fillMaxWidth().padding(vertical = 12.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                val d = kotlin.math.abs(sisa) / 1000
                Text(
                    "%d.%02d.%02d".format(d / 3600, d / 60 % 60, d % 60), style = MaterialTheme.typography.displayLarge,
                    color = if (lewat) Warna.Bahaya else Warna.Teks,
                )
                Text(if (lewat) "lewat dari batas padam" else "sisa waktu sebelum energize", style = MaterialTheme.typography.bodyMedium, color = if (lewat) Warna.Bahaya else Warna.TeksRedup)
            }
            val sudah = listOfNotNull(c1, c2)
            Pesan(
                when {
                    duaLengkap -> "Dua orang sudah selesai mengecek: ${sudah.joinToString(" dan ") { it.nama }}."
                    sudahSaya -> "Cek Anda tersimpan. Menunggu orang kedua."
                    sudah.isNotEmpty() -> "${sudah.first().nama} sudah selesai pukul ${Waktu.jam(sudah.first().waktu, site.zonaWaktu)}. Sekarang giliran Anda."
                    else -> "Cek dilakukan dua orang berbeda dari HP masing-masing sebelum peralatan diberi tegangan."
                },
                if (duaLengkap) Nada.AMAN else Nada.INFO,
            )
            if (!sudahSaya && !duaLengkap) {
                GrupBaris { BUTIR_PADAM.forEach { t -> BarisCentang(t, t in centang, { c -> if (c) centang.add(t) else centang.remove(t) }) } }
            }
        }
        return
    }
    Layar("Jendela padam", kembali = nav::kembali, subjudul = site.nama) {
        if (b.padam.isEmpty()) item { Kosong("Tidak ada jendela padam aktif", "Jendela padam dibuat PM dari Panel Kantor.") }
        items(b.padam, key = { it.id }) { x ->
            val n = listOfNotNull(cek(x.cek1), cek(x.cek2)).size
            Kartu(onClick = { aktif = x }) {
                Text(x.nomorIzin, style = MaterialTheme.typography.titleMedium, color = Warna.Navy)
                Text("Batas ${Waktu.tanggal(x.batasPadam)} pukul ${Waktu.jam(x.batasPadam, site.zonaWaktu)}, $n dari 2 cek", style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar)
            }
        }
    }
}

