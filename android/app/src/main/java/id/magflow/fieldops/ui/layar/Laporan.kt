package id.magflow.fieldops.ui.layar

import id.magflow.fieldops.ui.komponen.AngkaUtama
import id.magflow.fieldops.ui.komponen.GrupBaris
import id.magflow.fieldops.ui.komponen.BarisMenu
import id.magflow.fieldops.ui.komponen.Pemisah
import id.magflow.fieldops.ui.komponen.PetaTim
import id.magflow.fieldops.ui.komponen.DaftarPilih
import id.magflow.fieldops.ui.komponen.Lencana
import id.magflow.fieldops.ui.komponen.JudulBagian
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import id.magflow.fieldops.data.LaporanTim
import id.magflow.fieldops.ui.GambarServer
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
import id.magflow.fieldops.ui.komponen.DeretFoto
import id.magflow.fieldops.ui.komponen.GeserPersen
import id.magflow.fieldops.ui.komponen.Isian
import id.magflow.fieldops.ui.komponen.IsianJam
import id.magflow.fieldops.ui.komponen.IsianTanggal
import id.magflow.fieldops.ui.komponen.KanvasTtd
import id.magflow.fieldops.ui.komponen.Kartu
import id.magflow.fieldops.ui.komponen.Kosong
import id.magflow.fieldops.ui.komponen.Layar
import id.magflow.fieldops.ui.komponen.LayarGulir
import id.magflow.fieldops.ui.komponen.Nada
import id.magflow.fieldops.ui.komponen.Pesan
import id.magflow.fieldops.ui.komponen.Segmen
import id.magflow.fieldops.ui.komponen.TombolKedua
import id.magflow.fieldops.ui.komponen.TombolTahan
import id.magflow.fieldops.ui.komponen.TombolUtama
import id.magflow.fieldops.ui.komponen.rememberTtd
import id.magflow.fieldops.ui.tema.Warna
import id.magflow.fieldops.util.Foto
import id.magflow.fieldops.util.Lokasi
import id.magflow.fieldops.util.Waktu
import kotlinx.coroutines.launch
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.put
import java.io.File

@Composable
fun PerluSite(judul: String) {
    val nav = LocalNav.current
    LayarGulir(judul, kembali = nav::kembali) { Pesan("Fitur ini butuh penugasan site. Hubungi site lead atau HR.", Nada.WASPADA) }
}

// ----------------------------------------------------------------------------- Laporan harian

@Composable
fun LayarLaporan(idKembali: String?) {
    val w = LocalWadah.current
    val nav = LocalNav.current
    val b = beranda() ?: return
    val site = b.site ?: return PerluSite("Laporan harian")
    val kembali = b.laporanDikembalikan.firstOrNull { it.id == idKembali }
    val tanggal = kembali?.tanggal ?: Waktu.tanggalIso(w.sesi.waktuSekarang(), site.zonaWaktu)
    val pengirim = rememberPengirim()
    val kamera = rememberPengambilFoto()
    var progres by rememberSaveable { mutableIntStateOf(kembali?.progresPersen ?: b.laporanSaya.firstOrNull()?.progresPersen ?: 0) }
    var uraian by rememberSaveable { mutableStateOf(kembali?.uraian ?: "") }
    val sebelum = remember { mutableStateListOf<File>() }
    val proses = remember { mutableStateListOf<File>() }
    val sesudah = remember { mutableStateListOf<File>() }

    pengirim.idKlien?.let { id ->
        SuksesKiriman(id, "Laporan terkirim", "Site lead akan memeriksa laporan ${Waktu.tanggal(tanggal)}. Progres proyek di web kantor ikut diperbarui.", onSelesai = nav::keBeranda, tombol = "Kembali ke Beranda")
        return
    }
    if (lapisanKamera(kamera)) return

    val sudahAda = idKembali == null && b.laporanHariIni != null && b.laporanHariIni.status != "dikembalikan"
    LayarGulir(
        if (kembali != null) "Perbaiki laporan" else "Laporan harian",
        kembali = nav::kembali,
        subjudul = "${site.nama}, ${Waktu.tanggal(tanggal)}",
        bawah = {
            TeksGalat(pengirim.galat)
            TombolTahan(
                "Tahan untuk kirim laporan",
                aktif = !sudahAda && uraian.trim().length >= 10 && sebelum.isNotEmpty() && proses.isNotEmpty() && sesudah.isNotEmpty(),
                onSelesai = {
                    pengirim.kirim(
                        "laporan", "Laporan harian ${Waktu.tanggal(tanggal)}",
                        buildJsonObject {
                            put("siteId", site.id); put("tanggal", tanggal); put("progresPersen", progres); put("uraian", uraian.trim())
                        },
                        fotoDaftar = mapOf("fotoSebelum" to sebelum.toList(), "fotoProgres" to proses.toList(), "fotoSesudah" to sesudah.toList()),
                        folder = "laporan",
                    )
                },
            )
        },
    ) {
        if (sudahAda) Pesan("Laporan hari ini sudah terkirim (${b.laporanHariIni?.status}). Laporan baru bisa dibuat besok.", Nada.INFO)
        if (kembali != null) Pesan("Catatan site lead: ${kembali.alasan ?: "-"}", Nada.WASPADA, judul = "Dikembalikan")
        val terakhir = b.laporanSaya.firstOrNull { it.id != kembali?.id }?.progresPersen
        GeserPersen(progres, { progres = it }, "Progres pekerjaan", sebelumnya = terakhir)
        Isian(uraian, { uraian = it }, "Uraian pekerjaan", petunjuk = "Pekerjaan yang selesai, kendala, rencana besok", baris = 4)
        DeretFoto("Sebelum", sebelum, 3, onTambah = { kamera.buka("Foto kondisi sebelum dikerjakan") { sebelum.add(it) } }, onHapus = { sebelum.remove(it); it.delete() })
        DeretFoto("Proses", proses, 3, onTambah = { kamera.buka("Foto saat pekerjaan berlangsung") { proses.add(it) } }, onHapus = { proses.remove(it); it.delete() })
        DeretFoto("Sesudah", sesudah, 3, onTambah = { kamera.buka("Foto hasil pekerjaan") { sesudah.add(it) } }, onHapus = { sesudah.remove(it); it.delete() })
        Text("Setiap foto otomatis diberi cap waktu, lokasi, dan nama.", style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar)
    }
}

// ----------------------------------------------------------------------------- Periksa laporan (site lead)

@Composable
fun LayarPeriksa() {
    val w = LocalWadah.current
    val nav = LocalNav.current
    val b = beranda() ?: return
    val cakupan = rememberCoroutineScope()
    val selesai = remember { mutableStateListOf<String>() }
    var kembalikan by remember { mutableStateOf<LaporanTim?>(null) }
    var alasan by remember { mutableStateOf("") }
    val daftar = b.laporanTim.filter { it.id !in selesai }

    fun putuskan(l: LaporanTim, keputusan: String, alasanTeks: String? = null) {
        selesai.add(l.id)
        cakupan.launch {
            w.repo.antre(
                "laporan_periksa", "Periksa laporan ${l.pemohon}",
                buildJsonObject { put("id", l.id); put("keputusan", keputusan); alasanTeks?.let { put("alasan", it) } },
            )
        }
    }

    val k = kembalikan
    if (k != null) {
        LayarGulir("Kembalikan laporan", kembali = { kembalikan = null }, subjudul = "${k.pemohon}, ${Waktu.tanggal(k.tanggal)}", bawah = {
            TombolUtama("Kembalikan ke ${k.pemohon.substringBefore(' ')}", aktif = alasan.trim().length >= 5, warna = Warna.Bahaya, onClick = {
                putuskan(k, "dikembalikan", alasan.trim()); kembalikan = null; alasan = ""
            })
        }) {
            Isian(alasan, { alasan = it }, "Yang perlu diperbaiki", petunjuk = "Contoh: foto sesudah belum menunjukkan terminasi kabel", baris = 3)
        }
        return
    }

    val l = daftar.firstOrNull()
    if (l == null) {
        LayarGulir("Periksa laporan", kembali = nav::kembali, subjudul = b.site?.nama) { Kosong("Tidak ada laporan menunggu", "Laporan tim yang baru masuk akan muncul di sini.") }
        return
    }
    // Satu laporan per layar supaya foto dan uraiannya dibaca sebelum diputuskan.
    LayarGulir("Periksa laporan", kembali = nav::kembali, subjudul = "${daftar.size} laporan menunggu", bawah = {
        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            TombolKedua("Kembalikan", onClick = { kembalikan = l }, modifier = Modifier.weight(1f), warna = Warna.Bahaya)
            TombolUtama("Terima", onClick = { putuskan(l, "diterima") }, modifier = Modifier.weight(1f))
        }
    }) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text(l.pemohon, style = MaterialTheme.typography.titleMedium, color = Warna.Teks, modifier = Modifier.weight(1f))
            Text(Waktu.tanggal(l.tanggal), style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar)
        }
        Text(l.uraian, style = MaterialTheme.typography.bodyLarge, color = Warna.TeksRedup)
        listOf("Sebelum" to l.fotoSebelum, "Proses" to l.fotoProgres, "Sesudah" to l.fotoSesudah).filter { it.second.isNotEmpty() }.forEach { (judul, foto) ->
            JudulBagian(judul)
            Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) { foto.forEach { GambarServer(it) } }
        }
        AngkaUtama("Progres", "${l.progresPersen}%", progres = l.progresPersen / 100f)
        if (daftar.size > 1) {
            JudulBagian("Berikutnya")
            GrupBaris { daftar.drop(1).forEach { n -> BarisMenu(null, n.pemohon, "${Waktu.tanggal(n.tanggal)}, progres ${n.progresPersen}%"); Pemisah() } }
        }
    }
}

// ----------------------------------------------------------------------------- Absen tim (site lead)

@Composable
fun LayarAbsenTim() {
    val w = LocalWadah.current
    val nav = LocalNav.current
    val ctx = LocalContext.current
    val b = beranda() ?: return
    val site = b.site ?: return PerluSite("Absen tim")
    val pengirim = rememberPengirim()
    val cakupan = rememberCoroutineScope()
    var jenis by remember { mutableStateOf("masuk") }
    val pilih = remember { mutableStateListOf<String>() }
    val calon = b.tim.filter { it.employeeId != b.profil.id && (jenis == "mobilisasi" || it.jamMasuk == null) }

    pengirim.idKlien?.let { id ->
        SuksesKiriman(id, "Absen tim tersimpan", "${pilih.size} orang dicatat ${if (jenis == "masuk") "masuk" else "mobilisasi"} di ${site.nama}.", onSelesai = nav::keBeranda)
        return
    }
    if (!b.profil.siteLead) {
        LayarGulir("Absen tim", kembali = nav::kembali) { Pesan("Absen tim hanya untuk site lead.", Nada.WASPADA) }
        return
    }
    LayarGulir("Absen tim", kembali = nav::kembali, subjudul = site.nama, bawah = {
        TombolTahan(if (pilih.isEmpty()) "Pilih anggota dulu" else "Tahan untuk catat ${pilih.size} orang", aktif = pilih.isNotEmpty(), onSelesai = {
            cakupan.launch {
                val t = if (id.magflow.fieldops.ui.komponen.punyaIzin(ctx, android.Manifest.permission.ACCESS_FINE_LOCATION)) Lokasi.ambil(ctx) else null
                pengirim.kirim(
                    "absen_tim", "Absen tim ${site.nama}",
                    buildJsonObject {
                        put("siteId", site.id); put("jenis", jenis)
                        put("pesertaIds", JsonArray(pilih.map { JsonPrimitive(it) }))
                        put("waktuHp", Waktu.isoMs(System.currentTimeMillis()))
                        t?.let { put("lat", it.lat); put("lng", it.lng) }
                    },
                )
            }
        })
    }) {
        Segmen(listOf("masuk" to "Absen masuk", "mobilisasi" to "Mobilisasi"), jenis, { jenis = it; pilih.clear() })
        Text(
            if (jenis == "masuk") "Untuk anggota yang HP-nya rusak atau tanpa sinyal. Tercatat atas nama Anda sebagai site lead." else "Catat keberangkatan tim ke site.",
            style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar,
        )
        if (b.tim.any { it.lat != null }) PetaTim(site, b.tim)
        if (calon.isEmpty()) Kosong("Semua anggota tim sudah absen")
        else GrupBaris {
            BarisCentang("Pilih semua (${calon.size})", pilih.size == calon.size, { c -> pilih.clear(); if (c) pilih.addAll(calon.map { it.employeeId }) })
            calon.forEach { a -> BarisCentang(a.nama, a.employeeId in pilih, { c -> if (c) pilih.add(a.employeeId) else pilih.remove(a.employeeId) }, a.jabatan) }
        }
    }
}

// ----------------------------------------------------------------------------- Timesheet

@Composable
fun LayarTimesheet() {
    val w = LocalWadah.current
    val nav = LocalNav.current
    val ctx = LocalContext.current
    val b = beranda() ?: return
    val site = b.site ?: return PerluSite("Timesheet")
    val pengirim = rememberPengirim()
    val ttd = rememberTtd()
    var tanggal by rememberSaveable { mutableStateOf(Waktu.tanggalIso(w.sesi.waktuSekarang(), site.zonaWaktu)) }
    var uraian by rememberSaveable { mutableStateOf("") }
    var mulai by rememberSaveable { mutableStateOf(site.jamMasuk) }
    var selesai by rememberSaveable { mutableStateOf(site.jamPulang) }
    var personel by rememberSaveable { mutableStateOf(b.tim.count { it.jamMasuk != null }.coerceAtLeast(1).toString()) }
    var pengawas by rememberSaveable { mutableStateOf("") }
    var galat by remember { mutableStateOf<String?>(null) }

    pengirim.idKlien?.let { id ->
        SuksesKiriman(id, "Timesheet tersimpan", "Timesheet ${Waktu.tanggal(tanggal)} ditandatangani $pengawas.", onSelesai = nav::keBeranda)
        return
    }
    LayarGulir("Timesheet", kembali = nav::kembali, subjudul = site.nama, bawah = {
        TeksGalat(galat ?: pengirim.galat)
        TombolTahan("Tahan untuk simpan", aktif = uraian.trim().length >= 5 && pengawas.trim().length >= 3 && !ttd.kosong && (personel.toIntOrNull() ?: 0) > 0, onSelesai = {
            if (selesai <= mulai) { galat = "Jam selesai harus setelah jam mulai."; return@TombolTahan }
            val bmp = ttd.keBitmap() ?: return@TombolTahan
            val f = Foto.simpanPng(ctx, bmp)
            pengirim.kirim(
                "timesheet", "Timesheet ${Waktu.tanggal(tanggal)}",
                buildJsonObject {
                    put("siteId", site.id); put("tanggal", tanggal); put("uraian", uraian.trim())
                    put("jamMulai", mulai); put("jamSelesai", selesai); put("jumlahPersonel", personel.toInt()); put("pengawasNama", pengawas.trim())
                },
                fotoTunggal = mapOf("ttdPath" to f), folder = "timesheet",
            )
        })
    }) {
        IsianTanggal(tanggal, { tanggal = it }, "Tanggal")
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            IsianJam(mulai, { mulai = it }, "Mulai", Modifier.weight(1f))
            IsianJam(selesai, { selesai = it }, "Selesai", Modifier.weight(1f))
        }
        Isian(personel, { personel = it.filter(Char::isDigit).take(3) }, "Jumlah personel", papanKetik = KeyboardType.Number, akhiran = "orang")
        Isian(uraian, { uraian = it }, "Uraian pekerjaan", baris = 3)
        Isian(pengawas, { pengawas = it }, "Nama pengawas klien")
        KanvasTtd(ttd, "Tanda tangan pengawas")
    }
}

// ----------------------------------------------------------------------------- Temuan (NCR / punch list / RFI)

private val KATEGORI_TEMUAN = listOf("ncr" to "NCR", "punch_list" to "Punch list", "rfi" to "RFI", "hambatan" to "Hambatan")

@Composable
fun LayarTemuan() {
    val w = LocalWadah.current
    val nav = LocalNav.current
    val b = beranda() ?: return
    val site = b.site
    val cakupan = rememberCoroutineScope()
    val pengirim = rememberPengirim()
    var baru by remember { mutableStateOf(false) }
    var kategori by remember { mutableStateOf("punch_list") }
    var judul by remember { mutableStateOf("") }
    var bay by remember { mutableStateOf("") }
    var pj by remember { mutableStateOf("") }
    var batas by remember { mutableStateOf("") }
    val ditutup = remember { mutableStateListOf<String>() }

    pengirim.idKlien?.let { id ->
        SuksesKiriman(id, "Temuan tercatat", judul, onSelesai = nav::kembali) { h -> h?.get("nomor")?.jsonPrimitive?.content?.let { BarisHasil("Nomor", it) } }
        return
    }
    if (baru) {
        val proyek = site?.projectId
        LayarGulir("Temuan baru", kembali = { baru = false }, subjudul = site?.projectNama, bawah = {
            TombolTahan("Tahan untuk catat temuan", aktif = proyek != null && judul.trim().length >= 5 && pj.trim().length >= 3 && batas.isNotBlank(), onSelesai = {
                pengirim.kirim(
                    "temuan", "Temuan: ${judul.trim()}",
                    buildJsonObject {
                        put("projectId", proyek!!); put("kategori", kategori); put("judul", judul.trim())
                        if (bay.isNotBlank()) put("lokasiBay", bay.trim())
                        put("penanggungJawab", pj.trim()); put("batasWaktu", batas)
                    },
                )
            })
        }) {
            if (proyek == null) Pesan("Temuan dicatat per proyek. Anda belum ditugaskan ke proyek.", Nada.WASPADA)
            Segmen(KATEGORI_TEMUAN, kategori, { kategori = it })
            Isian(judul, { judul = it }, "Judul temuan", petunjuk = "Contoh: Terminasi kabel kontrol bay 2 longgar")
            Isian(bay, { bay = it }, "Lokasi / bay (opsional)")
            Isian(pj, { pj = it }, "Penanggung jawab")
            IsianTanggal(batas, { batas = it }, "Batas waktu")
        }
        return
    }
    val terbuka = b.temuan.filter { it.status != "selesai" && it.id !in ditutup }.sortedBy { it.batasWaktu }
    val rampung = b.temuan.filter { it.status == "selesai" || it.id in ditutup }
    var tab by rememberSaveable { mutableStateOf("terbuka") }
    var dipilih by remember { mutableStateOf<String?>(null) }
    val hariIni = Waktu.tanggalIso(w.sesi.waktuSekarang(), site?.zonaWaktu)
    Layar("Temuan", kembali = nav::kembali, subjudul = site?.projectNama, bawah = { TombolUtama("Catat temuan baru", onClick = { baru = true; judul = ""; bay = ""; pj = ""; batas = "" }) }) {
        item { DaftarPilih(listOf("terbuka" to "Terbuka ${terbuka.size}", "selesai" to "Selesai ${rampung.size}"), tab, { tab = it }) }
        val daftar = if (tab == "terbuka") terbuka else rampung
        if (daftar.isEmpty()) item { Kosong(if (tab == "terbuka") "Tidak ada temuan terbuka" else "Belum ada temuan yang selesai") }
        items(daftar, key = { it.id }) { t ->
            val lewat = t.batasWaktu < hariIni
            Kartu(onClick = if (tab == "terbuka") ({ dipilih = if (dipilih == t.id) null else t.id }) else null) {
                Row(verticalAlignment = Alignment.Top) {
                    Text(t.judul, style = MaterialTheme.typography.bodyLarge, fontWeight = FontWeight.Medium, color = Warna.Teks, modifier = Modifier.weight(1f))
                    if (tab == "terbuka") Lencana(if (lewat) "Lewat batas" else Waktu.tanggal(t.batasWaktu), if (lewat) Nada.BAHAYA else Nada.WASPADA)
                    else Lencana("Selesai", Nada.AMAN)
                }
                Text(listOfNotNull(t.nomor, KATEGORI_TEMUAN.firstOrNull { it.first == t.kategori }?.second, t.lokasiBay, t.penanggungJawab).joinToString(", "), style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar)
                if (dipilih == t.id) TombolKedua("Tandai selesai", modifier = Modifier.padding(top = 8.dp), onClick = {
                    ditutup.add(t.id); dipilih = null
                    cakupan.launch { w.repo.antre("temuan_selesai", "Tutup ${t.nomor}", buildJsonObject { put("id", t.id) }) }
                })
            }
        }
    }
}
