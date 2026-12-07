package id.magflow.fieldops.ui.layar

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.Assignment
import androidx.compose.material.icons.automirrored.outlined.ReceiptLong
import androidx.compose.material.icons.outlined.Badge
import androidx.compose.material.icons.outlined.Bolt
import androidx.compose.material.icons.outlined.CalendarMonth
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.ChevronRight
import androidx.compose.material.icons.outlined.Construction
import androidx.compose.material.icons.automirrored.outlined.EventNote
import androidx.compose.material.icons.automirrored.outlined.FactCheck
import androidx.compose.material.icons.outlined.Fingerprint
import androidx.compose.material.icons.outlined.Groups
import androidx.compose.material.icons.outlined.HealthAndSafety
import androidx.compose.material.icons.outlined.Handshake
import androidx.compose.material.icons.outlined.Lock
import androidx.compose.material.icons.outlined.Payments
import androidx.compose.material.icons.outlined.PowerOff
import androidx.compose.material.icons.outlined.QrCodeScanner
import androidx.compose.material.icons.outlined.ReportProblem
import androidx.compose.material.icons.outlined.RecordVoiceOver
import androidx.compose.material.icons.outlined.RadioButtonUnchecked
import androidx.compose.material.icons.outlined.Schedule
import androidx.compose.material.icons.outlined.Science
import androidx.compose.material.icons.outlined.SolarPower
import androidx.compose.material.icons.outlined.Thunderstorm
import androidx.compose.material.icons.outlined.TaskAlt
import androidx.compose.material.icons.outlined.WbSunny
import androidx.compose.material.icons.outlined.Cloud
import androidx.compose.material.icons.outlined.Grain
import androidx.compose.material.icons.outlined.Checklist
import androidx.compose.material.icons.outlined.Inventory2
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import id.magflow.fieldops.data.Beranda
import id.magflow.fieldops.data.Cuaca
import id.magflow.fieldops.data.Salat
import id.magflow.fieldops.ui.LocalNav
import id.magflow.fieldops.ui.LocalWadah
import id.magflow.fieldops.ui.beranda
import id.magflow.fieldops.ui.komponen.BarisMenu
import id.magflow.fieldops.ui.komponen.ChipSinkron
import id.magflow.fieldops.ui.komponen.GrupMenu
import id.magflow.fieldops.ui.komponen.JudulBagian
import id.magflow.fieldops.ui.komponen.Kartu
import id.magflow.fieldops.ui.komponen.KepalaLayar
import id.magflow.fieldops.ui.komponen.Nada
import id.magflow.fieldops.ui.komponen.Pemisah
import id.magflow.fieldops.ui.komponen.Pesan
import id.magflow.fieldops.ui.komponen.PetaTim
import id.magflow.fieldops.ui.komponen.SudutKartu
import id.magflow.fieldops.ui.komponen.SudutTombol
import id.magflow.fieldops.ui.komponen.garis31
import id.magflow.fieldops.ui.tema.Warna
import id.magflow.fieldops.util.Waktu
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import java.time.Instant
import java.time.LocalTime

/** Ringkasan status kiriman untuk chip di kepala layar. */
@Composable
fun ChipAntrean() {
    val w = LocalWadah.current
    val nav = LocalNav.current
    val menunggu by w.repo.jumlahMenunggu.collectAsState(0)
    val mengirim by w.repo.jumlahMengirim.collectAsState(0)
    val gagal by w.repo.jumlahGagal.collectAsState(0)
    ChipSinkron(menunggu, mengirim, gagal) { nav.buka("antrean") }
}

@Composable
fun jamServer(): Long {
    val w = LocalWadah.current
    var sekarang by remember { mutableLongStateOf(w.sesi.waktuSekarang()) }
    LaunchedEffect(Unit) {
        while (true) {
            sekarang = w.sesi.waktuSekarang()
            delay(1000 - sekarang % 1000)
        }
    }
    return sekarang
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun LayarBeranda() {
    val w = LocalWadah.current
    val nav = LocalNav.current
    val b = beranda() ?: return
    val muat by w.repo.status.collectAsState()
    val cakupan = rememberCoroutineScope()
    val sekarang = jamServer()
    val zona = b.site?.zonaWaktu
    val jamLokal = Instant.ofEpochMilli(sekarang).atZone(Waktu.zona(zona)).hour
    val sapa = when (jamLokal) { in 4..10 -> "Selamat pagi"; in 11..14 -> "Selamat siang"; in 15..17 -> "Selamat sore"; else -> "Selamat malam" }

    Column(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background)) {
        Row(
            Modifier.fillMaxWidth().statusBarsPadding().padding(start = 16.dp, end = 12.dp, top = 8.dp, bottom = 4.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Column(Modifier.weight(1f)) {
                Text("$sapa, ${b.profil.nama.substringBefore(' ')}", style = MaterialTheme.typography.titleLarge, color = Warna.Navy, maxLines = 1, overflow = TextOverflow.Ellipsis)
                Text(Waktu.hariIni(sekarang, zona), style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar)
            }
            Box(
                Modifier.clip(RoundedCornerShape(50)).background(Warna.Bahaya).clickable { nav.buka("sos") }
                    .heightIn(min = 40.dp).padding(horizontal = 16.dp).semantics { contentDescription = "Darurat SOS" },
                contentAlignment = Alignment.Center,
            ) { Text("SOS", color = Color.White, style = MaterialTheme.typography.labelLarge) }
        }
        PullToRefreshBox(isRefreshing = muat.memuat, onRefresh = { cakupan.launch { w.repo.segarkan() } }, modifier = Modifier.weight(1f)) {
            LazyColumn(
                Modifier.fillMaxSize(),
                contentPadding = PaddingValues(start = 16.dp, end = 16.dp, top = 4.dp, bottom = 24.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                item {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        ChipAntrean()
                        Spacer(Modifier.weight(1f))
                        if (muat.galat != null) Text("Data ${Waktu.relatif(muat.terakhir)}", style = MaterialTheme.typography.labelSmall, color = Warna.TeksSamar)
                    }
                }
                if (b.cuaca?.peringatanPetir != null) {
                    item { Pesan(b.cuaca.peringatanPetir, Nada.BAHAYA, judul = "Potensi petir") }
                }
                item { KartuKehadiran(b, sekarang) }
                if (b.laporanDikembalikan.isNotEmpty()) {
                    item {
                        val l = b.laporanDikembalikan.first()
                        Kartu(onClick = { nav.buka("laporan/${l.id}") }) {
                            Pesan("Laporan ${Waktu.tanggal(l.tanggal)} dikembalikan: ${l.alasan ?: "lihat catatan site lead"}. Ketuk untuk memperbaiki.", Nada.WASPADA)
                        }
                    }
                }
                item { DaftarTugas(b) }
                if (b.persetujuan.isNotEmpty() || b.laporanTim.isNotEmpty()) {
                    item {
                        GrupMenu {
                            if (b.persetujuan.isNotEmpty()) BarisMenu(Icons.Outlined.TaskAlt, "Persetujuan", "${b.persetujuan.size} menunggu keputusan Anda", { nav.buka("persetujuan") }) { Icon(Icons.Outlined.ChevronRight, null, tint = Warna.TeksSamar) }
                            if (b.persetujuan.isNotEmpty() && b.laporanTim.isNotEmpty()) Pemisah()
                            if (b.laporanTim.isNotEmpty()) BarisMenu(Icons.AutoMirrored.Outlined.FactCheck, "Periksa laporan tim", "${b.laporanTim.size} laporan menunggu", { nav.buka("periksa") }) { Icon(Icons.Outlined.ChevronRight, null, tint = Warna.TeksSamar) }
                        }
                    }
                }
                if (b.cuaca != null || b.salat != null) item { KartuCuacaSalat(b.cuaca, b.salat, sekarang, zona) }
                if (b.site != null && b.tim.isNotEmpty()) {
                    item { JudulBagian("Tim di ${b.site.nama}") }
                    item {
                        Kartu(padding = 12.dp) {
                            PetaTim(b.site, b.tim)
                            b.tim.take(8).forEach { a ->
                                Row(Modifier.fillMaxWidth().padding(vertical = 2.dp), verticalAlignment = Alignment.CenterVertically) {
                                    Box(Modifier.size(8.dp).clip(RoundedCornerShape(50)).background(if (a.jamMasuk == null) Warna.Garis else if (a.dalamArea) Warna.Aman else Warna.Waspada))
                                    Text(a.nama, style = MaterialTheme.typography.bodyMedium, color = Warna.Teks, modifier = Modifier.weight(1f).padding(start = 10.dp))
                                    Text(
                                        when { a.jamMasuk == null -> "Belum absen"; a.sudahPulang -> "Pulang"; else -> "Masuk ${Waktu.jam(a.jamMasuk, zona)}" },
                                        style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar,
                                    )
                                }
                            }
                            if (b.tim.size > 8) Text("+${b.tim.size - 8} lainnya", style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar)
                        }
                    }
                }
                item {
                    JudulBagian("Bulan ini")
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(top = 8.dp)) {
                        Angka("Hari masuk", "${b.ringkasanBulan.hariMasuk}", Modifier.weight(1f))
                        Angka("Lembur", "${b.ringkasanBulan.lemburJam.let { if (it % 1.0 == 0.0) it.toInt().toString() else it.toString() }} jam", Modifier.weight(1f))
                        Angka("Sisa cuti", "${b.ringkasanBulan.sisaCuti} hari", Modifier.weight(1f))
                    }
                }
            }
        }
    }
}

@Composable
private fun Angka(label: String, nilai: String, modifier: Modifier) {
    Column(modifier.clip(SudutKartu).background(Color.White).border(1.dp, MaterialTheme.colorScheme.outline, SudutKartu).padding(12.dp)) {
        Text(nilai, style = MaterialTheme.typography.titleMedium, color = Warna.Navy)
        Text(label, style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar)
    }
}

@Composable
private fun KartuKehadiran(b: Beranda, sekarang: Long) {
    val nav = LocalNav.current
    val site = b.site
    val zona = site?.zonaWaktu
    val masuk = b.absenHariIni.masuk
    val pulang = b.absenHariIni.pulang
    Column(
        Modifier.fillMaxWidth().clip(SudutKartu).background(Warna.Navy)
            .then(Modifier.padding(0.dp)),
    ) {
        Box {
            androidx.compose.foundation.Canvas(Modifier.matchParentSize()) { garis31(Color.White.copy(alpha = 0.03f), jarak = 18.dp.toPx(), tebal = 8.dp.toPx()) }
            Column(Modifier.padding(18.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Text(site?.nama ?: "Belum ditugaskan ke site", style = MaterialTheme.typography.titleMedium, color = Color.White, maxLines = 1, overflow = TextOverflow.Ellipsis)
                Text(
                    listOfNotNull(site?.projectKode, site?.klien, site?.let { "Shift ${it.shift} ${it.jamMasuk}–${it.jamPulang}" }).joinToString(" · ").ifEmpty { "Hubungi site lead atau HR untuk penugasan." },
                    style = MaterialTheme.typography.bodySmall, color = Color.White.copy(alpha = 0.7f),
                )
                Spacer(Modifier.height(10.dp))
                Row(verticalAlignment = Alignment.Bottom) {
                    Text(Waktu.jamMs(sekarang, zona), style = MaterialTheme.typography.displaySmall, color = Color.White)
                    Text(" " + Waktu.singkatZona(zona), style = MaterialTheme.typography.labelMedium, color = Color.White.copy(alpha = 0.6f), modifier = Modifier.padding(bottom = 6.dp))
                    Spacer(Modifier.weight(1f))
                    Column(horizontalAlignment = Alignment.End) {
                        Text("Masuk ${Waktu.jam(masuk, zona)}", style = MaterialTheme.typography.bodySmall, color = Color.White.copy(alpha = 0.8f))
                        Text("Pulang ${Waktu.jam(pulang, zona)}", style = MaterialTheme.typography.bodySmall, color = Color.White.copy(alpha = 0.8f))
                    }
                }
                if (b.absenHariIni.statusMasuk == "menunggu") {
                    Text("Absen masuk di luar area menunggu persetujuan site lead.", style = MaterialTheme.typography.bodySmall, color = Color(0xFFFFD58A))
                }
            }
        }
        if (site != null && pulang == null) {
            Box(
                Modifier.fillMaxWidth().background(Warna.Biru).clickable { nav.buka("absen") }.heightIn(min = 54.dp).padding(horizontal = 18.dp),
                contentAlignment = Alignment.CenterStart,
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icon(Icons.Outlined.Fingerprint, null, tint = Color.White)
                    Text(if (masuk == null) "Absen masuk" else "Absen pulang", style = MaterialTheme.typography.labelLarge, color = Color.White, modifier = Modifier.padding(start = 10.dp).weight(1f))
                    Icon(Icons.Outlined.ChevronRight, null, tint = Color.White)
                }
            }
        }
    }
}

private data class Tugas(val judul: String, val keterangan: String, val selesai: Boolean, val rute: String?)

@Composable
private fun DaftarTugas(b: Beranda) {
    val nav = LocalNav.current
    val site = b.site ?: return
    val pimpin = b.profil.hse || b.profil.siteLead
    val daftar = buildList {
        add(Tugas("Fit to work", if (b.fitToWorkHariIni) "Sudah diisi" else "Isi sebelum mulai bekerja", b.fitToWorkHariIni, if (b.fitToWorkHariIni) null else "fit"))
        add(Tugas("Absen masuk", if (b.absenHariIni.masuk != null) "Tercatat ${Waktu.jam(b.absenHariIni.masuk, site.zonaWaktu)}" else "Jam masuk ${site.jamMasuk}", b.absenHariIni.masuk != null, if (b.absenHariIni.masuk == null) "absen" else null))
        add(Tugas("Toolbox meeting", b.tbmHariIni?.topik ?: if (pimpin) "Pimpin rapat pagi tim" else "Ikuti rapat pagi bersama HSE", b.tbmHariIni != null, if (b.tbmHariIni == null && pimpin) "tbm" else null))
        val lap = b.laporanHariIni
        add(
            Tugas(
                "Laporan harian",
                when (lap?.status) { null -> "Kirim sebelum pulang"; "dikirim" -> "Menunggu site lead"; "diterima" -> "Diterima"; "dikembalikan" -> "Dikembalikan, perlu diperbaiki"; else -> lap.status },
                lap != null && lap.status != "dikembalikan",
                if (lap == null) "laporan" else if (lap.status == "dikembalikan") "laporan/${lap.id}" else null,
            ),
        )
        b.izinKerjaAktif.forEach { add(Tugas("Izin kerja ${it.jenis}", "Terpasang oleh ${it.pemasangNama}", false, "izin_kerja")) }
        b.padam.forEach { add(Tugas("Jendela padam ${it.nomorIzin}", "Cek dua orang sebelum energize", false, "padam")) }
        b.temuan.filter { it.status != "selesai" }.take(3).forEach { add(Tugas("${it.nomor} ${it.judul}", "Batas ${Waktu.tanggal(it.batasWaktu)} · ${it.penanggungJawab}", false, "temuan")) }
    }
    val sisa = daftar.count { !it.selesai }
    JudulBagian(if (sisa == 0) "Tugas hari ini selesai" else "Tugas hari ini · $sisa tersisa")
    Spacer(Modifier.height(8.dp))
    GrupMenu {
        daftar.forEachIndexed { i, t ->
            if (i > 0) Pemisah()
            Row(
                Modifier.fillMaxWidth().heightIn(min = 56.dp).then(if (t.rute != null) Modifier.clickable { nav.buka(t.rute) } else Modifier).padding(horizontal = 16.dp, vertical = 10.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Icon(
                    if (t.selesai) Icons.Outlined.CheckCircle else Icons.Outlined.RadioButtonUnchecked,
                    contentDescription = if (t.selesai) "Selesai" else "Belum",
                    tint = if (t.selesai) Warna.Aman else Warna.GarisTegas,
                    modifier = Modifier.size(22.dp),
                )
                Column(Modifier.weight(1f).padding(start = 12.dp)) {
                    Text(t.judul, style = MaterialTheme.typography.bodyLarge, color = if (t.selesai) Warna.TeksRedup else Warna.Teks, maxLines = 1, overflow = TextOverflow.Ellipsis)
                    Text(t.keterangan, style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar, maxLines = 1, overflow = TextOverflow.Ellipsis)
                }
                if (t.rute != null) Icon(Icons.Outlined.ChevronRight, null, tint = Warna.TeksSamar)
            }
        }
    }
}

private fun ikonCuaca(kode: Int): ImageVector = when (kode) {
    0, 1 -> Icons.Outlined.WbSunny
    2, 3, 45, 48 -> Icons.Outlined.Cloud
    in 95..99 -> Icons.Outlined.Thunderstorm
    else -> Icons.Outlined.Grain
}

@Composable
private fun KartuCuacaSalat(cuaca: Cuaca?, salat: Salat?, sekarang: Long, zona: String?) {
    Kartu {
        if (cuaca != null) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(ikonCuaca(cuaca.kode), null, tint = Warna.Biru, modifier = Modifier.size(28.dp))
                Column(Modifier.padding(start = 12.dp).weight(1f)) {
                    Text("${cuaca.suhuC}°C · ${cuaca.kondisi}", style = MaterialTheme.typography.titleMedium, color = Warna.Navy)
                    Text("Cuaca di lokasi site", style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar)
                }
            }
            if (cuaca.perJam.isNotEmpty()) {
                LazyRow(horizontalArrangement = Arrangement.spacedBy(14.dp), modifier = Modifier.padding(top = 4.dp)) {
                    items(cuaca.perJam.take(8)) { j ->
                        Column(horizontalAlignment = Alignment.CenterHorizontally) {
                            Text(j.jam, style = MaterialTheme.typography.labelSmall, color = Warna.TeksSamar)
                            Icon(ikonCuaca(j.kode), null, tint = if (j.kode >= 95) Warna.Bahaya else Warna.TeksRedup, modifier = Modifier.size(18.dp).padding(vertical = 2.dp))
                            Text("${j.peluangHujan}%", style = MaterialTheme.typography.labelSmall, color = Warna.TeksRedup)
                        }
                    }
                }
            }
        }
        if (cuaca != null && salat != null) Pemisah()
        if (salat != null) {
            val daftar = listOf("Subuh" to salat.subuh, "Dzuhur" to salat.dzuhur, "Ashar" to salat.ashar, "Maghrib" to salat.maghrib, "Isya" to salat.isya)
            val kini = Instant.ofEpochMilli(sekarang).atZone(Waktu.zona(zona)).toLocalTime()
            val berikut = daftar.firstOrNull { (_, j) -> runCatching { LocalTime.parse(j.replace('.', ':')) }.getOrNull()?.isAfter(kini) == true } ?: daftar.first()
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                daftar.forEach { (n, j) ->
                    val aktif = n == berikut.first
                    Column(
                        horizontalAlignment = Alignment.CenterHorizontally,
                        modifier = Modifier.clip(SudutTombol).background(if (aktif) Warna.BiruMuda else Color.Transparent).padding(horizontal = 8.dp, vertical = 6.dp),
                    ) {
                        Text(n, style = MaterialTheme.typography.labelSmall, color = if (aktif) Warna.Biru else Warna.TeksSamar)
                        Text(j, style = MaterialTheme.typography.labelMedium, color = if (aktif) Warna.Navy else Warna.TeksRedup)
                    }
                }
            }
        }
    }
}

// ----------------------------------------------------------------------------- Menu kerja

@Composable
fun LayarKerja() {
    val nav = LocalNav.current
    val b = beranda() ?: return
    val lead = b.profil.siteLead
    val hse = b.profil.hse
    val peran = b.profil.peran
    val bisaBast = lead || "pm" in peran || "direktur" in peran
    Column(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background)) {
        KepalaLayar("Kerja", kembali = null) { ChipAntrean(); Spacer(Modifier.width(4.dp)) }
        LazyColumn(contentPadding = PaddingValues(start = 16.dp, end = 16.dp, bottom = 24.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            item { JudulBagian("Kehadiran") }
            item {
                GrupMenu {
                    BarisMenu(Icons.Outlined.Fingerprint, "Absen", "Masuk & pulang dengan wajah dan lokasi", { nav.buka("absen") })
                    if (lead) { Pemisah(); BarisMenu(Icons.Outlined.Groups, "Absen tim", "Catat kehadiran atau mobilisasi tim", { nav.buka("absen_tim") }) }
                    Pemisah(); BarisMenu(Icons.Outlined.CalendarMonth, "Jadwal shift", "Penugasan site dan jam kerja", { nav.buka("jadwal") })
                }
            }
            item { JudulBagian("Keselamatan kerja") }
            item {
                GrupMenu {
                    BarisMenu(Icons.Outlined.HealthAndSafety, "Fit to work", "4 pertanyaan kesiapan sebelum bekerja", { nav.buka("fit") })
                    if (lead || hse) { Pemisah(); BarisMenu(Icons.Outlined.RecordVoiceOver, "Toolbox meeting", "Rapat pagi, peserta, dan foto", { nav.buka("tbm") }) }
                    Pemisah(); BarisMenu(Icons.Outlined.Lock, "Izin kerja & LOTO", "Pasang dan cabut gembok", { nav.buka("izin_kerja") })
                    Pemisah(); BarisMenu(Icons.Outlined.Checklist, "Inspeksi", "K3, tamu, limbah B3", { nav.buka("inspeksi") })
                    Pemisah(); BarisMenu(Icons.Outlined.ReportProblem, "Laporan insiden", "Nyaris celaka, kecelakaan, kondisi tidak aman", { nav.buka("insiden") })
                }
            }
            item { JudulBagian("Pekerjaan") }
            item {
                GrupMenu {
                    BarisMenu(Icons.AutoMirrored.Outlined.Assignment, "Laporan harian", "Progres dengan foto sebelum, proses, sesudah", { nav.buka("laporan") })
                    if (lead) { Pemisah(); BarisMenu(Icons.AutoMirrored.Outlined.FactCheck, "Periksa laporan", "${b.laporanTim.size} menunggu", { nav.buka("periksa") }) }
                    Pemisah(); BarisMenu(Icons.Outlined.Schedule, "Timesheet", "Jam kerja ditandatangani pengawas klien", { nav.buka("timesheet") })
                    Pemisah(); BarisMenu(Icons.Outlined.Construction, "Temuan", "NCR, punch list, RFI, hambatan", { nav.buka("temuan") })
                    Pemisah(); BarisMenu(Icons.Outlined.Science, "Form uji", "Hasil uji dengan PDF ber-QR", { nav.buka("uji") })
                    Pemisah(); BarisMenu(Icons.Outlined.QrCodeScanner, "Alat & kalibrasi", "Pinjam dan kembalikan dengan pindai QR", { nav.buka("alat") })
                    Pemisah(); BarisMenu(Icons.Outlined.PowerOff, "Jendela padam", "Cek dua orang sebelum energize", { nav.buka("padam") })
                }
            }
            item { JudulBagian("Serah terima & penjualan") }
            item {
                GrupMenu {
                    if (bisaBast) { BarisMenu(Icons.Outlined.Handshake, "BAST", "Berita acara serah terima, otomatis jadi tagihan", { nav.buka("bast") }); Pemisah() }
                    BarisMenu(Icons.Outlined.SolarPower, "Survei atap", "Data awal penawaran PLTS", { nav.buka("survei") })
                }
            }
            item { JudulBagian("Keuangan & SDM") }
            item {
                GrupMenu {
                    BarisMenu(Icons.AutoMirrored.Outlined.ReceiptLong, "Reimburse", "Klaim biaya dengan foto struk", { nav.buka("reimburse") })
                    Pemisah(); BarisMenu(Icons.AutoMirrored.Outlined.EventNote, "Pengajuan", "Izin, cuti, lembur, SPPD", { nav.buka("pengajuan") })
                    if (b.persetujuan.isNotEmpty() || lead || "hr" in peran || "finance" in peran || "direktur" in peran) {
                        Pemisah(); BarisMenu(Icons.Outlined.TaskAlt, "Persetujuan", "${b.persetujuan.size} menunggu", { nav.buka("persetujuan") })
                    }
                    Pemisah(); BarisMenu(Icons.Outlined.Payments, "Slip gaji", "Terkunci PIN", { nav.buka("slip") })
                    Pemisah(); BarisMenu(Icons.Outlined.Badge, "Kartu karyawan", "QR untuk pemeriksaan di gerbang site", { nav.buka("kartu") })
                }
            }
            item { JudulBagian("Lainnya") }
            item {
                GrupMenu {
                    BarisMenu(Icons.Outlined.Inventory2, "Antrean kiriman", "Data yang tersimpan di HP", { nav.buka("antrean") })
                    Pemisah(); BarisMenu(Icons.Outlined.Bolt, "Darurat SOS", "Tahan 2 detik untuk memanggil bantuan", { nav.buka("sos") })
                }
            }
        }
    }
}
