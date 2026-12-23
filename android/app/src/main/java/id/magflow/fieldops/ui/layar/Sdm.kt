package id.magflow.fieldops.ui.layar

import id.magflow.fieldops.ui.komponen.AngkaUtama
import id.magflow.fieldops.ui.komponen.BarisSaklar
import id.magflow.fieldops.ui.komponen.IkonStatusPutih
import id.magflow.fieldops.ui.komponen.LatarFoto
import id.magflow.fieldops.ui.komponen.TombolBulat
import id.magflow.fieldops.ui.komponen.bayangKartu
import id.magflow.fieldops.ui.komponen.IsianNominal
import id.magflow.fieldops.ui.komponen.Lencana
import id.magflow.fieldops.ui.komponen.DaftarPilih
import id.magflow.fieldops.ui.komponen.BarisMenu
import androidx.compose.material.icons.outlined.Directions
import androidx.compose.material.icons.outlined.Download
import androidx.compose.material.icons.outlined.ExpandMore
import androidx.compose.material.icons.outlined.ExpandLess
import androidx.compose.material.icons.outlined.BeachAccess
import androidx.compose.material.icons.automirrored.outlined.ArrowBack
import androidx.compose.material3.Icon
import androidx.compose.runtime.key
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.automirrored.outlined.Assignment
import androidx.compose.material.icons.outlined.Notifications
import androidx.compose.material.icons.outlined.TaskAlt
import androidx.compose.material.icons.outlined.WarningAmber
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.font.FontWeight
import id.magflow.fieldops.ui.komponen.SudutKartu
import id.magflow.fieldops.ui.tema.muncul
import android.app.Activity
import android.view.WindowManager
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Badge
import androidx.compose.material.icons.outlined.CalendarMonth
import androidx.compose.material.icons.outlined.Inventory2
import androidx.compose.material.icons.outlined.Payments
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.biometric.BiometricManager
import id.magflow.fieldops.BuildConfig
import id.magflow.fieldops.data.Pengingat
import id.magflow.fieldops.data.Kiriman
import id.magflow.fieldops.data.Persetujuan
import id.magflow.fieldops.data.Sinkron
import id.magflow.fieldops.data.Slip
import id.magflow.fieldops.data.StatusKirim
import id.magflow.fieldops.ui.GambarServer
import id.magflow.fieldops.ui.lapisanKamera
import id.magflow.fieldops.ui.LocalNav
import id.magflow.fieldops.ui.LocalWadah
import id.magflow.fieldops.ui.SuksesKiriman
import id.magflow.fieldops.ui.TeksGalat
import id.magflow.fieldops.ui.beranda
import id.magflow.fieldops.ui.rememberPengambilFoto
import id.magflow.fieldops.ui.rememberPengirim
import id.magflow.fieldops.ui.komponen.BarisInfo
import id.magflow.fieldops.ui.komponen.DeretFoto
import id.magflow.fieldops.ui.komponen.GrupMenu
import id.magflow.fieldops.ui.komponen.Isian
import id.magflow.fieldops.ui.komponen.IsianTanggal
import id.magflow.fieldops.ui.komponen.JudulBagian
import id.magflow.fieldops.ui.komponen.Kartu
import id.magflow.fieldops.ui.komponen.KartuGeser
import id.magflow.fieldops.ui.komponen.Kosong
import id.magflow.fieldops.ui.komponen.Layar
import id.magflow.fieldops.ui.komponen.LayarGulir
import id.magflow.fieldops.ui.komponen.LencanaStatus
import id.magflow.fieldops.ui.komponen.Nada
import id.magflow.fieldops.ui.komponen.Pemisah
import id.magflow.fieldops.ui.komponen.Pesan
import id.magflow.fieldops.ui.komponen.Segmen
import id.magflow.fieldops.ui.komponen.TombolKedua
import id.magflow.fieldops.ui.komponen.TombolTahan
import id.magflow.fieldops.ui.komponen.TombolUtama
import id.magflow.fieldops.ui.tema.Warna
import id.magflow.fieldops.util.Perangkat
import id.magflow.fieldops.util.Qr
import id.magflow.fieldops.util.Waktu
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put
import id.magflow.fieldops.util.BacaStruk
import id.magflow.fieldops.util.Struk
import java.io.File

// ----------------------------------------------------------------------------- Reimburse

private val KATEGORI_REIMBURSE = listOf("transport" to "Transport", "makan" to "Makan", "penginapan" to "Penginapan", "material" to "Material", "lainnya" to "Lainnya")

@Composable
fun LayarReimburse() {
    val w = LocalWadah.current
    val nav = LocalNav.current
    val b = beranda() ?: return
    val pengirim = rememberPengirim()
    val kamera = rememberPengambilFoto()
    var baru by remember { mutableStateOf(false) }
    var kategori by remember { mutableStateOf<String?>(null) }
    var tanggal by remember { mutableStateOf(Waktu.tanggalIso(w.sesi.waktuSekarang(), b.site?.zonaWaktu)) }
    var nominal by remember { mutableStateOf("") }
    var ket by remember { mutableStateOf("") }
    val struk = remember { androidx.compose.runtime.mutableStateListOf<File>() }
    val ctx = LocalContext.current
    val cakupan = rememberCoroutineScope()
    val hariIni = Waktu.tanggalIso(w.sesi.waktuSekarang(), b.site?.zonaWaktu)
    var tugasBaca by remember { mutableStateOf<Job?>(null) }
    var terbaca by remember { mutableStateOf<Struk?>(null) }

    // Hanya isian yang masih kosong atau berasal dari struk sebelumnya yang diganti; ketikan karyawan tidak disentuh.
    fun isikan(s: Struk?) {
        val lama = terbaca
        if (nominal.isEmpty() || nominal == lama?.nominal?.toString()) nominal = s?.nominal?.toString().orEmpty()
        if (tanggal == hariIni || tanggal == lama?.tanggal?.toString()) tanggal = s?.tanggal?.toString() ?: hariIni
        if (kategori == null || kategori == lama?.kategori) kategori = s?.kategori
        if (ket.isBlank() || ket == lama?.toko) ket = s?.toko.orEmpty()
        terbaca = s
    }
    fun potret() = kamera.buka("Foto struk dengan jelas, tidak terlipat") { f ->
        struk.add(f)
        tugasBaca = cakupan.launch {
            isikan(BacaStruk.baca(ctx, f, java.time.LocalDate.parse(hariIni)))
            tugasBaca = null
        }
    }

    pengirim.idKlien?.let { id ->
        SuksesKiriman(id, "Reimburse diajukan", "${Waktu.rupiah(nominal.toLongOrNull() ?: 0)}, menunggu persetujuan", onSelesai = nav::kembali)
        return
    }
    if (lapisanKamera(kamera, watermark = false)) return
    if (baru) {
        val n = nominal.toLongOrNull()
        LayarGulir("Ajukan reimburse", kembali = { baru = false }, bawah = {
            TombolTahan("Tahan untuk ajukan", aktif = kategori != null && n != null && n >= 1000 && ket.trim().length >= 3 && struk.isNotEmpty() && tugasBaca == null, onSelesai = {
                pengirim.kirim("reimburse", "Reimburse ${Waktu.rupiah(n!!)}", buildJsonObject {
                    b.site?.projectId?.let { put("projectId", it) }
                    put("kategori", kategori!!); put("tanggal", tanggal); put("nominal", n); put("keterangan", ket.trim())
                }, fotoTunggal = mapOf("strukPath" to struk.first()), folder = "reimburse")
            })
        }) {
            DeretFoto("Foto struk", struk, 1, onTambah = ::potret, onHapus = { tugasBaca?.cancel(); tugasBaca = null; isikan(null); struk.remove(it); it.delete() })
            val s = terbaca
            when {
                tugasBaca != null -> Pesan("Membaca struk…")
                s?.nominal != null -> Pesan("Terisi dari struk. Periksa nominal dan tanggalnya sebelum mengajukan.", Nada.AMAN)
                s != null -> Pesan("Nominal di struk tidak terbaca jelas. Isi sendiri, atau foto ulang di tempat terang.", Nada.WASPADA)
                struk.isEmpty() -> Text("Foto struk dulu, isian di bawah akan terisi sendiri.", style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar)
            }
            IsianNominal(nominal, { nominal = it.take(9) })
            DaftarPilih(KATEGORI_REIMBURSE, kategori, { kategori = it })
            IsianTanggal(tanggal, { tanggal = it }, "Tanggal pengeluaran")
            Isian(ket, { ket = it }, "Keterangan", petunjuk = "Contoh: Tol Cikampek ke Bandung")
        }
        return
    }
    Layar("Reimburse", kembali = nav::kembali, bawah = { TombolUtama("Foto struk", onClick = { baru = true; terbaca = null; kategori = null; tanggal = hariIni; nominal = ""; ket = ""; struk.clear(); potret() }) }) {
        if (b.reimburseSaya.isEmpty()) item { Kosong("Belum ada reimburse", "Foto struknya, nominal dan tanggal terisi sendiri.") }
        items(b.reimburseSaya, key = { it.id }) { r ->
            Kartu {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(Waktu.rupiah(r.nominal), style = MaterialTheme.typography.titleMedium, color = Warna.Navy, modifier = Modifier.weight(1f))
                    LencanaStatus(r.status)
                }
                Text("${KATEGORI_REIMBURSE.firstOrNull { it.first == r.kategori }?.second ?: r.kategori}, ${Waktu.tanggal(r.tanggal)}, ${r.keterangan}", style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar)
            }
        }
    }
}

// ----------------------------------------------------------------------------- Pengajuan izin/cuti/lembur/SPPD

private val JENIS_PENGAJUAN = listOf("izin" to "Izin", "cuti" to "Cuti", "lembur" to "Lembur", "sppd" to "SPPD")

@Composable
fun LayarPengajuan() {
    val w = LocalWadah.current
    val nav = LocalNav.current
    val b = beranda() ?: return
    val cakupan = rememberCoroutineScope()
    val pengirim = rememberPengirim()
    var baru by remember { mutableStateOf(false) }
    var jenis by remember { mutableStateOf("izin") }
    var mulai by remember { mutableStateOf("") }
    var selesai by remember { mutableStateOf("") }
    var alasan by remember { mutableStateOf("") }
    val dibatalkan = remember { mutableStateMapOf<String, Boolean>() }

    pengirim.idKlien?.let { id ->
        SuksesKiriman(id, "Pengajuan terkirim", "${JENIS_PENGAJUAN.first { it.first == jenis }.second} ${Waktu.tanggal(mulai)} menunggu persetujuan atasan.", onSelesai = nav::kembali)
        return
    }
    if (baru) {
        LayarGulir("Pengajuan baru", kembali = { baru = false }, bawah = {
            val salah = selesai.isNotBlank() && selesai < mulai
            if (salah) TeksGalat("Tanggal selesai sebelum tanggal mulai.")
            TombolTahan("Tahan untuk ajukan", aktif = mulai.isNotBlank() && !salah && alasan.trim().length >= 3, onSelesai = {
                pengirim.kirim("pengajuan", "Pengajuan $jenis", buildJsonObject {
                    put("jenis", jenis); put("mulai", mulai); if (selesai.isNotBlank()) put("selesai", selesai); put("alasan", alasan.trim())
                })
            })
        }) {
            Segmen(JENIS_PENGAJUAN, jenis, { jenis = it })
            if (jenis == "cuti") Pesan("Sisa cuti Anda ${b.profil.sisaCuti} hari.", Nada.INFO)
            if (jenis == "lembur") Pesan("Lembur dari absen pulang sudah diajukan otomatis. Pakai form ini hanya untuk lembur di luar absen.", Nada.INFO)
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                IsianTanggal(mulai, { mulai = it }, "Mulai", Modifier.weight(1f))
                IsianTanggal(selesai, { selesai = it }, "Sampai", Modifier.weight(1f))
            }
            if (selesai.isBlank()) Text("Kosongkan Sampai bila hanya satu hari.", style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar)
            Isian(alasan, { alasan = it }, "Alasan", baris = 3)
        }
        return
    }
    Layar("Pengajuan", kembali = nav::kembali, subjudul = "Sisa cuti ${b.profil.sisaCuti} hari", bawah = { TombolUtama("Buat pengajuan", onClick = { baru = true; mulai = ""; selesai = ""; alasan = "" }) }) {
        if (b.pengajuanSaya.isEmpty()) item { Kosong("Belum ada pengajuan") }
        items(b.pengajuanSaya, key = { it.id }) { p ->
            val batal = dibatalkan[p.id] == true
            Kartu {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(
                        "${JENIS_PENGAJUAN.firstOrNull { it.first == p.jenis }?.second ?: p.jenis}${p.jam?.let { " $it jam" } ?: ""}",
                        style = MaterialTheme.typography.titleMedium, color = Warna.Navy, modifier = Modifier.weight(1f),
                    )
                    LencanaStatus(if (batal) "dibatalkan" else p.status)
                }
                Text("${Waktu.tanggal(p.mulai)}${p.selesai?.let { " sampai ${Waktu.tanggal(it)}" } ?: ""}${p.alasan?.let { ", $it" } ?: ""}", style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar, maxLines = 2, overflow = TextOverflow.Ellipsis)
                if (p.status == "menunggu" && !batal) {
                    TextButton(onClick = {
                        dibatalkan[p.id] = true
                        cakupan.launch { w.repo.antre("pengajuan_batal", "Batalkan pengajuan ${p.jenis}", buildJsonObject { put("id", p.id) }) }
                    }, contentPadding = PaddingValues(0.dp)) { Text("Batalkan pengajuan", color = Warna.Bahaya) }
                }
            }
        }
    }
}

// ----------------------------------------------------------------------------- Persetujuan (geser + urung 5 detik)

private data class Tertunda(val p: Persetujuan, val keputusan: String, val tugas: Job)

@Composable
fun LayarPersetujuan() {
    val w = LocalWadah.current
    val nav = LocalNav.current
    val ctx = LocalContext.current
    val b = beranda() ?: return
    val tertunda = remember { mutableStateMapOf<String, Tertunda>() }
    val diputuskan = remember { mutableStateMapOf<String, String>() }
    var hitung by remember { mutableIntStateOf(5) }

    fun putuskan(p: Persetujuan, keputusan: String) {
        Perangkat.getarKonfirmasi(ctx)
        hitung = 5
        val tugas = w.cakupan.launch {
            delay(5000)
            w.repo.antre("putuskan", "${if (keputusan == "disetujui") "Setujui" else "Tolak"} ${p.ringkasan}", buildJsonObject {
                put("objek", p.objek); put("id", p.id); put("keputusan", keputusan)
            })
            tertunda.remove(p.id)
            diputuskan[p.id] = keputusan
        }
        tertunda[p.id] = Tertunda(p, keputusan, tugas)
    }
    LaunchedEffect(tertunda.size) {
        while (tertunda.isNotEmpty() && hitung > 0) { delay(1000); hitung-- }
    }

    val daftar = b.persetujuan.filter { it.id !in tertunda && it.id !in diputuskan }
    val p = daftar.firstOrNull()
    LayarGulir("Persetujuan", kembali = nav::kembali, subjudul = if (daftar.isEmpty()) null else "${daftar.size} menunggu keputusan Anda", bawah = if (tertunda.isEmpty()) null else {
        {
            val t = tertunda.values.last()
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(
                    "${if (t.keputusan == "disetujui") "Disetujui" else "Ditolak"}: ${t.p.pemohon}. Dikirim dalam $hitung detik.",
                    style = MaterialTheme.typography.bodyMedium, color = Warna.Teks, modifier = Modifier.weight(1f),
                )
                TextButton(onClick = { t.tugas.cancel(); tertunda.remove(t.p.id) }) { Text("Urungkan") }
            }
        }
    }) {
        if (p == null) Kosong("Tidak ada yang menunggu", "Pengajuan tim akan muncul di sini.")
        else {
            // Satu keputusan per layar; bisa digeser ke kanan (setuju) atau ke kiri (tolak).
            key(p.objek + p.id) {
                KartuGeser(onSetuju = { putuskan(p, "disetujui") }, onTolak = { putuskan(p, "ditolak") }) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Inisial(p.pemohon)
                        Column(Modifier.padding(start = 12.dp)) {
                            Text(p.pemohon, style = MaterialTheme.typography.titleMedium, color = Warna.Teks)
                            Text(Waktu.relatifIso(p.waktu, w.sesi.waktuSekarang()), style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar)
                        }
                    }
                    Text(p.ringkasan, style = MaterialTheme.typography.headlineSmall, color = Warna.Teks, modifier = Modifier.padding(top = 10.dp))
                    val rentang = listOfNotNull(p.mulai?.let { Waktu.tanggal(it) }, p.selesai?.let { Waktu.tanggal(it) }).distinct().joinToString(" sampai ")
                    if (rentang.isNotBlank() && p.objek == "requests") Text(rentang, style = MaterialTheme.typography.bodyMedium, color = Warna.TeksRedup)
                    if (p.detail.isNotBlank()) Text(p.detail, style = MaterialTheme.typography.bodyLarge, color = Warna.TeksRedup)
                    p.berkas?.let { GambarServer(it, ukuran = 140.dp, modifier = Modifier.padding(top = 8.dp)) }
                }
            }
            if (daftar.size > 1) {
                JudulBagian("Berikutnya")
                Column { daftar.drop(1).forEach { n -> BarisMenu(null, n.pemohon, n.ringkasan); Pemisah() } }
            }
        }
        if (diputuskan.isNotEmpty()) Text("${diputuskan.size} keputusan tersimpan dan dikirim.", style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar)
    }
}

// ----------------------------------------------------------------------------- Jadwal shift

@Composable
fun LayarJadwal() {
    val nav = LocalNav.current
    val b = beranda() ?: return
    val w = LocalWadah.current
    val ctx = LocalContext.current
    val hariIni = java.time.LocalDate.parse(Waktu.tanggalIso(w.sesi.waktuSekarang(), b.site?.zonaWaktu))
    val senin = hariIni.minusDays((hariIni.dayOfWeek.value - 1).toLong())
    var dipilih by rememberSaveable { mutableStateOf(hariIni.toString()) }
    fun pada(tgl: String) = b.jadwal.filter { it.mulai.take(10) <= tgl && (it.selesai?.take(10) ?: "9999") >= tgl }
    Layar("Jadwal", kembali = nav::kembali, subjudul = "Minggu ini") {
        item {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                listOf("Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min").forEachIndexed { i, h ->
                    val tgl = senin.plusDays(i.toLong())
                    val aktif = tgl.toString() == dipilih
                    val ada = pada(tgl.toString()).isNotEmpty()
                    Column(
                        Modifier.weight(1f).clip(RoundedCornerShape(12.dp)).background(if (aktif) Warna.Biru else Color.Transparent)
                            .selectable(aktif, role = Role.Tab) { dipilih = tgl.toString() }.padding(vertical = 10.dp),
                        horizontalAlignment = Alignment.CenterHorizontally,
                    ) {
                        Text(h, style = MaterialTheme.typography.labelSmall, color = if (aktif) Color.White else Warna.TeksSamar)
                        Text("${tgl.dayOfMonth}", style = MaterialTheme.typography.titleMedium, color = if (aktif) Color.White else if (ada) Warna.Teks else Warna.TeksSamar)
                    }
                }
            }
        }
        val tugas = pada(dipilih)
        if (tugas.isEmpty()) item { Kosong("Tidak ada penugasan", "Penugasan diatur PM dari Panel Kantor.") }
        items(tugas) { j ->
            Kartu {
                Text(j.siteNama, style = MaterialTheme.typography.titleMedium, color = Warna.Teks)
                Text("Shift ${j.shift}, ${j.jamMasuk.replace(':', '.')} sampai ${j.jamPulang.replace(':', '.')}", style = MaterialTheme.typography.bodyLarge, color = Warna.TeksRedup)
                Text("Penugasan ${Waktu.tanggal(j.mulai)} sampai ${j.selesai?.let { Waktu.tanggal(it) } ?: "proyek selesai"}", style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar)
            }
        }
        b.site?.let { st ->
            item {
                BarisMenu(Icons.Outlined.Directions, "Petunjuk arah ke site", st.nama, {
                    val titik = "${st.lat},${st.lng}"
                    runCatching { ctx.startActivity(android.content.Intent(android.content.Intent.ACTION_VIEW, android.net.Uri.parse("geo:$titik?q=$titik(${android.net.Uri.encode(st.nama)})"))) }
                })
            }
        }
    }
}

// ----------------------------------------------------------------------------- Notifikasi

@Composable
fun LayarNotifikasi() {
    val w = LocalWadah.current
    val nav = LocalNav.current
    val b = beranda() ?: return
    val cakupan = rememberCoroutineScope()
    val dibaca = remember { mutableStateMapOf<String, Boolean>() }
    var saring by rememberSaveable { mutableStateOf("semua") }
    val belum = b.notifikasi.count { !it.dibaca && dibaca[it.id] != true }
    val kelompok = listOf("semua" to "Semua", "persetujuan" to "Persetujuan", "k3" to "K3", "tugas" to "Tugas")
    fun cocok(k: String) = when (saring) { "semua" -> true; "tugas" -> k !in setOf("persetujuan", "k3"); else -> k == saring }
    Layar("Notifikasi", kembali = nav::kembali, aksi = {
        if (belum > 0) TextButton(onClick = {
            b.notifikasi.forEach { dibaca[it.id] = true }
            cakupan.launch { w.repo.antre("notif_baca", "Tandai notifikasi dibaca", buildJsonObject { put("semua", true) }) }
        }) { Text("Tandai dibaca", color = Warna.Biru) }
    }) {
        item { DaftarPilih(kelompok, saring, { saring = it }) }
        val tampil = b.notifikasi.filter { cocok(it.kategori) }
        if (tampil.isEmpty()) item { Kosong("Belum ada notifikasi", "Persetujuan, tugas, dan peringatan K3 muncul di sini.", Icons.Outlined.Notifications) }
        items(tampil, key = { it.id }) { n ->
            val baru = !n.dibaca && dibaca[n.id] != true
            Kartu(Modifier.animateItem(), onClick = {
                if (baru) {
                    dibaca[n.id] = true
                    cakupan.launch { w.repo.antre("notif_baca", "Baca notifikasi", buildJsonObject { put("id", n.id) }) }
                }
                when (n.kategori) {
                    "persetujuan" -> nav.buka("persetujuan")
                    "laporan" -> nav.buka(if (b.profil.siteLead) "periksa" else "laporan")
                    "k3" -> if (!n.judul.contains("SOS", true)) nav.buka("insiden")
                }
            }) {
                Row(verticalAlignment = Alignment.Top) {
                    Icon(
                        when (n.kategori) {
                            "k3" -> Icons.Outlined.WarningAmber
                            "persetujuan" -> Icons.Outlined.TaskAlt
                            "laporan" -> Icons.AutoMirrored.Outlined.Assignment
                            else -> Icons.Outlined.Notifications
                        },
                        null, tint = if (n.kategori == "k3") Warna.Waspada else Warna.Biru, modifier = Modifier.size(24.dp),
                    )
                    Column(Modifier.weight(1f).padding(start = 14.dp, end = 10.dp)) {
                        Text(n.judul, style = MaterialTheme.typography.bodyLarge, color = Warna.Teks, fontWeight = if (baru) FontWeight.SemiBold else FontWeight.Normal)
                        Text(n.isi, style = MaterialTheme.typography.bodySmall, color = Warna.TeksRedup)
                    }
                    Text(Waktu.relatifIso(n.dibuat, w.sesi.waktuSekarang()), style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar)
                }
            }
        }
    }
}

// ----------------------------------------------------------------------------- Slip gaji (PIN + layar aman)

@Composable
fun LayarSlip() {
    val w = LocalWadah.current
    val nav = LocalNav.current
    val ctx = LocalContext.current
    val b = beranda() ?: return
    var terbuka by remember { mutableStateOf(false) }
    var pin by remember { mutableStateOf("") }
    var galat by remember { mutableStateOf<String?>(null) }
    var pilih by remember { mutableIntStateOf(0) }
    var memuatPdf by remember { mutableStateOf(false) }
    var galatPdf by remember { mutableStateOf<String?>(null) }
    val cakupan = rememberCoroutineScope()

    DisposableEffect(Unit) {
        val win = (ctx as? Activity)?.window
        win?.addFlags(WindowManager.LayoutParams.FLAG_SECURE)
        onDispose { win?.clearFlags(WindowManager.LayoutParams.FLAG_SECURE) }
    }
    if (!terbuka) {
        LayarGulir("Slip gaji", kembali = nav::kembali, subjudul = "Masukkan PIN untuk membuka.") {
            Text(galat ?: "", color = Warna.Bahaya, style = MaterialTheme.typography.bodyMedium, modifier = Modifier.align(Alignment.CenterHorizontally).padding(top = 12.dp))
            Box(Modifier.align(Alignment.CenterHorizontally)) {
                PapanPin(pin.length, onAngka = { c ->
                    if (pin.length < 6) pin += c
                    if (pin.length == 6) {
                        if (w.sesi.cekPin(pin)) terbuka = true else { galat = "PIN salah."; Perangkat.getarPeringatan(ctx) }
                        pin = ""
                    }
                }, onHapus = { pin = pin.dropLast(1) })
            }
        }
        return
    }
    val pilihan = b.slip.getOrNull(pilih.coerceIn(0, (b.slip.size - 1).coerceAtLeast(0)))
    Layar("Slip gaji", kembali = nav::kembali, subjudul = pilihan?.let { Waktu.bulan(it.bulan) }, bawah = if (pilihan == null) null else {
        {
            galatPdf?.let { TeksGalat(it) }
            TombolKedua(if (memuatPdf) "Menyiapkan PDF…" else "Unduh PDF", ikon = Icons.Outlined.Download, aktif = !memuatPdf && pilihan.bulan != null, onClick = {
                val bln = pilihan.bulan?.take(7) ?: return@TombolKedua
                memuatPdf = true
                galatPdf = null
                cakupan.launch {
                    try {
                        val f = w.api.unduhSlip(bln, java.io.File(java.io.File(ctx.cacheDir, "dokumen"), "slip-gaji-$bln.pdf"))
                        id.magflow.fieldops.util.Berbagi.berkas(ctx, f, "application/pdf", "Slip gaji $bln")
                    } catch (e: id.magflow.fieldops.data.GalatApi) {
                        galatPdf = e.message
                    } finally {
                        memuatPdf = false
                    }
                }
            })
        }
    }) {
        if (pilihan == null) {
            item { Kosong("Slip belum tersedia", "Slip muncul setelah gaji bulan berjalan dikunci Finance.", Icons.Outlined.Payments) }
            return@Layar
        }
        if (b.slip.size > 1) item { Segmen(b.slip.take(3).mapIndexed { i, x -> i to Waktu.bulan(x.bulan) }, pilih, { pilih = it }) }
        item { RincianSlip(pilihan) }
        item { Text("Layar ini tidak bisa direkam atau difoto layar.", style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar) }
    }
}

@Composable
private fun RincianSlip(s: Slip) {
    val tambah = listOf(
        Triple("Gaji pokok atau upah", "${s.hariMasuk} hari masuk, ${s.hariDiSite} di site", s.gajiPokok),
        Triple("Tunjangan", null, s.tunjangan),
        Triple("Uang makan", null, s.uangMakan),
        Triple("Transport", null, s.transport),
        Triple("Lembur", "${s.lemburJam} jam", s.lembur),
        Triple("Uang SPPD", "${s.hariSppd} hari", s.sppd),
        Triple("Bonus", null, s.bonus),
    ).filter { it.third > 0 }
    val potong = listOf("BPJS" to s.potonganBpjs, "PPh 21" to s.pph21, "Cicilan kasbon" to s.potonganKasbon, "Potongan lain" to s.potonganLain).filter { it.second > 0 }
    Column {
        AngkaUtama("Diterima", Waktu.rupiah(s.bersih), s.catatan)
        Spacer(Modifier.height(16.dp))
        JudulBagian("Pendapatan")
        tambah.forEach { (l, k, n) -> BarisMenu(null, l, k) { Text(Waktu.rupiah(n), style = MaterialTheme.typography.bodyLarge, color = Warna.Teks) }; Pemisah() }
        if (potong.isNotEmpty()) {
            Spacer(Modifier.height(12.dp))
            JudulBagian("Potongan")
            potong.forEach { (l, n) -> BarisMenu(null, l) { Text("-" + Waktu.rupiah(n), style = MaterialTheme.typography.bodyLarge, color = Warna.Teks) }; Pemisah() }
        }
    }
}

// ----------------------------------------------------------------------------- Kartu karyawan

@Composable
fun LayarKartu() {
    val w = LocalWadah.current
    val nav = LocalNav.current
    val ctx = LocalContext.current
    val b = beranda() ?: return
    val nik = b.profil.nik
    DisposableEffect(Unit) {
        val win = (ctx as? Activity)?.window
        val awal = win?.attributes?.screenBrightness
        win?.attributes = win?.attributes?.apply { screenBrightness = 1f }
        onDispose { win?.attributes = win?.attributes?.apply { screenBrightness = awal ?: -1f } }
    }
    IkonStatusPutih()
    Column(Modifier.fillMaxSize().background(Color.White).verticalScroll(rememberScrollState())) {
        Box {
            LatarFoto(Modifier.fillMaxWidth().height(300.dp)) {
                Row(Modifier.statusBarsPadding().padding(start = 10.dp)) { TombolBulat(Icons.AutoMirrored.Outlined.ArrowBack, "Kembali", nav::kembali) }
            }
            Column(
                Modifier.statusBarsPadding().padding(start = 20.dp, end = 20.dp, top = 64.dp).fillMaxWidth().bayangKartu().clip(SudutKartu).background(Color.White).padding(20.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                    Image(painterResource(id.magflow.fieldops.R.drawable.logo_magflow), contentDescription = "Magflow", modifier = Modifier.width(52.dp).height(26.dp))
                    Spacer(Modifier.weight(1f))
                    Lencana("Aktif", Nada.AMAN)
                }
                if (nik != null) {
                    val qr = remember(nik) { Qr.buat(w.api.urlKartu(nik)).asImageBitmap() }
                    Image(qr, contentDescription = "QR kartu karyawan $nik", modifier = Modifier.padding(top = 14.dp).fillMaxWidth(0.72f).aspectRatio(1f))
                } else {
                    Box(Modifier.padding(vertical = 24.dp)) { Pesan("NIK belum diisi HR, jadi kartu belum bisa diperiksa lewat QR.", Nada.WASPADA) }
                }
                Text(b.profil.nama, style = MaterialTheme.typography.headlineSmall, color = Warna.Teks, textAlign = TextAlign.Center, modifier = Modifier.padding(top = 10.dp))
                b.profil.jabatan?.let { Text(it, style = MaterialTheme.typography.bodyMedium, color = Warna.TeksRedup) }
                nik?.let { Text(it, style = MaterialTheme.typography.bodyMedium, color = Warna.TeksSamar) }
            }
        }
        Column(Modifier.padding(horizontal = 20.dp, vertical = 24.dp).navigationBarsPadding()) {
            if (nik != null) Text("Pindai QR untuk memeriksa status dan sertifikat.", style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar)
            if (b.sertifikat.isNotEmpty()) {
                Spacer(Modifier.height(12.dp))
                JudulBagian("Sertifikat")
                b.sertifikat.forEach { s ->
                    BarisMenu(null, s.jenis, listOfNotNull(s.nomor, s.berlakuSampai?.let { "sampai ${Waktu.tanggal(it)}" }).joinToString(", ").ifBlank { null }) {
                        Lencana(if (s.berlaku) "Berlaku" else "Kedaluwarsa", if (s.berlaku) Nada.AMAN else Nada.BAHAYA)
                    }
                    Pemisah()
                }
            }
        }
    }
}

// ----------------------------------------------------------------------------- Bantuan

private val TANYA = listOf(
    "Tidak ada sinyal di site" to "Semua formulir tetap bisa diisi. Data tersimpan di HP dan terkirim otomatis begitu ada sinyal. Lihat status di menu Antrean kiriman.",
    "Absen di luar area" to "Absen tetap tercatat dengan alasan Anda dan menunggu persetujuan site lead. Pastikan GPS menyala dan tunggu akurasi di bawah 100 m.",
    "Wajah tidak cocok" to "Cari tempat terang, lepas helm dan kacamata hitam, lalu kedipkan mata. Setelah 3 kali gagal, absen tetap tersimpan dan diperiksa HR.",
    "Lokasi palsu terdeteksi" to "Hapus atau matikan aplikasi pengubah lokasi dan opsi pengembang \"lokasi tiruan\". Kejadian ini tercatat untuk HR.",
    "Ganti atau kehilangan HP" to "Masuk di HP baru lalu kirim alasan pindah HP. HR menyetujui dari Panel Kantor dan HP lama otomatis nonaktif.",
    "Lupa PIN" to "Pilih \"Lupa PIN\" di layar kunci, lalu masuk ulang dengan kata sandi. Lupa kata sandi? Hubungi HR.",
    "Pengingat absen tidak muncul" to "Izinkan notifikasi FieldOps di pengaturan HP dan keluarkan FieldOps dari penghemat baterai. Pengingat bisa dinyalakan atau dimatikan di Akun.",
    "Kiriman gagal" to "Buka Antrean kiriman. Alasan gagal tertulis di sana. Perbaiki lalu kirim ulang, atau hubungi site lead.",
)

@Composable
fun LayarBantuan() {
    val w = LocalWadah.current
    val nav = LocalNav.current
    var buka by remember { mutableStateOf<Int?>(null) }
    val b = beranda()
    LayarGulir("Bantuan", kembali = nav::kembali) {
        b?.pengumuman?.takeIf { it.isNotEmpty() }?.let { daftar ->
            JudulBagian("Pengumuman")
            daftar.forEach { p ->
                Kartu {
                    Text(p.judul, style = MaterialTheme.typography.bodyLarge, fontWeight = FontWeight.Medium, color = Warna.Teks)
                    Text(p.isi, style = MaterialTheme.typography.bodyMedium, color = Warna.TeksRedup)
                    Text(Waktu.tanggal(p.tanggal.take(10)), style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar)
                }
            }
            JudulBagian("Panduan")
        }
        TANYA.forEachIndexed { i, (t, j) ->
            Kartu(onClick = { buka = if (buka == i) null else i }) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(t, style = MaterialTheme.typography.bodyLarge, fontWeight = FontWeight.Medium, color = Warna.Teks, modifier = Modifier.weight(1f))
                    Icon(if (buka == i) Icons.Outlined.ExpandLess else Icons.Outlined.ExpandMore, null, tint = Warna.TeksSamar, modifier = Modifier.size(22.dp))
                }
                if (buka == i) Text(j, style = MaterialTheme.typography.bodyMedium, color = Warna.TeksRedup)
            }
        }
        JudulBagian("Info untuk HR")
        Column {
            BarisInfo("Versi aplikasi", "${BuildConfig.VERSION_NAME} (${BuildConfig.VERSION_CODE})")
            BarisInfo("HP", w.sesi.namaPerangkat)
            BarisInfo("ID perangkat", w.sesi.perangkatId.takeLast(8).uppercase())
        }
    }
}

// ----------------------------------------------------------------------------- Akun

@Composable
fun LayarAkun(mulaiKeluar: Boolean = false) {
    val w = LocalWadah.current
    val nav = LocalNav.current
    val ctx = LocalContext.current
    val b = beranda() ?: return
    val cakupan = rememberCoroutineScope()
    val lapangan by w.sesi.modeLapangan.collectAsState()
    var biometrik by remember { mutableStateOf(w.sesi.biometrikAktif) }
    var pengingat by remember { mutableStateOf(w.sesi.pengingatAbsen) }
    val bisaBiometrik = remember { BiometricManager.from(ctx).canAuthenticate(BiometricManager.Authenticators.BIOMETRIC_STRONG) == BiometricManager.BIOMETRIC_SUCCESS }
    var konfirmasiKeluar by remember { mutableStateOf(mulaiKeluar) }
    var belumTerkirim by remember { mutableStateOf(false) }
    LaunchedEffect(konfirmasiKeluar) { if (konfirmasiKeluar) belumTerkirim = w.repo.adaBelumTerkirim() }

    if (konfirmasiKeluar) {
        LayarGulir("Keluar dari akun", kembali = { if (mulaiKeluar) nav.kembali() else konfirmasiKeluar = false }, bawah = {
            TombolTahan("Tahan untuk keluar", warna = Warna.Bahaya, onSelesai = { cakupan.launch { w.repo.keluar() } })
        }) {
            if (belumTerkirim) Pesan("Masih ada data yang belum terkirim. Data tetap disimpan di HP dan terkirim setelah Anda masuk lagi dengan akun yang sama.", Nada.WASPADA)
            Text("PIN, sidik jari, dan ciri wajah di HP ini akan dihapus.", style = MaterialTheme.typography.bodyLarge)
        }
        return
    }

    LayarGulir(b.profil.nama, kembali = nav::kembali, subjudul = listOfNotNull(b.profil.jabatan, b.profil.nik?.let { "NIK $it" }).joinToString(", ").ifBlank { null }) {
        Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.padding(bottom = 6.dp)) {
            Inisial(b.profil.nama, 64.dp)
            Column(Modifier.padding(start = 16.dp)) {
                Text(b.profil.noHp, style = MaterialTheme.typography.bodyLarge, color = Warna.Teks)
                b.profil.email?.let { Text(it, style = MaterialTheme.typography.bodyMedium, color = Warna.TeksRedup) }
                b.site?.let { Text(it.nama, style = MaterialTheme.typography.bodyMedium, color = Warna.TeksRedup) }
            }
        }
        GrupMenu {
            BarisMenu(Icons.Outlined.Badge, "Kartu karyawan", null, { nav.buka("kartu") }); Pemisah()
            BarisMenu(Icons.Outlined.Payments, "Slip gaji", null, { nav.buka("slip") }); Pemisah()
            BarisMenu(Icons.Outlined.CalendarMonth, "Jadwal", null, { nav.buka("jadwal") }); Pemisah()
            BarisMenu(Icons.Outlined.Inventory2, "Antrean kiriman", null, { nav.buka("antrean") }); Pemisah()
            BarisMenu(Icons.Outlined.BeachAccess, "Sisa cuti") { Text("${b.profil.sisaCuti} hari", style = MaterialTheme.typography.bodyLarge, color = Warna.TeksRedup) }
        }
        JudulBagian("Pengaturan")
        GrupMenu {
            BarisSaklar("Mode lapangan", lapangan, { w.sesi.setModeLapangan(it) }, "Huruf besar dan kontras tinggi")
            BarisSaklar("Ingatkan absen", pengingat, { pengingat = it; w.sesi.pengingatAbsen = it; Pengingat.jadwalkan(ctx, w) }, "Sebelum jam masuk dan sesudah jam pulang")
            if (bisaBiometrik) BarisSaklar("Buka dengan sidik jari", biometrik, { biometrik = it; w.sesi.biometrikAktif = it })
            BarisMenu(null, "Wajah terdaftar", "Daftar ulang lewat HR") {
                Text("${b.profil.wajahTerdaftar.size.coerceAtLeast(w.sesi.wajahTersimpan().size)} dari 3 arah", style = MaterialTheme.typography.bodyMedium, color = Warna.TeksRedup)
            }
            Pemisah()
            BarisMenu(null, "Bantuan", null, { nav.buka("bantuan") }); Pemisah()
            BarisMenu(null, "Keluar", null, { konfirmasiKeluar = true }, warna = Warna.Bahaya, kanan = {})
        }
        Text("FieldOps ${BuildConfig.VERSION_NAME}", style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar)
    }
}

// ----------------------------------------------------------------------------- Antrean kiriman

@Composable
fun LayarAntrean() {
    val w = LocalWadah.current
    val nav = LocalNav.current
    val ctx = LocalContext.current
    val cakupan = rememberCoroutineScope()
    val daftar by w.repo.antrean.collectAsState(initial = emptyList())
    val menunggu = daftar.count { it.status == StatusKirim.TERSIMPAN || it.status == StatusKirim.MENGIRIM }
    var mengirim by remember { mutableStateOf(false) }
    var belumTembus by remember { mutableStateOf(false) }
    val sub = when {
        menunggu == 0 -> "Semua data sudah terkirim"
        belumTembus -> "$menunggu belum terkirim. Dicoba lagi otomatis saat ada sinyal"
        else -> "$menunggu belum terkirim"
    }
    Layar("Antrean kiriman", kembali = nav::kembali, subjudul = sub, bawah = if (menunggu == 0) null else {
        {
            TombolUtama("Kirim sekarang", memuat = mengirim, teksMemuat = "Mengirim…", onClick = {
                if (!mengirim) cakupan.launch {
                    mengirim = true
                    belumTembus = !Sinkron.kirimLangsung(ctx)
                    mengirim = false
                }
            })
        }
    }) {
        if (daftar.isEmpty()) item { Kosong("Antrean kosong", "Formulir yang Anda kirim tercatat di sini selama 30 hari.") }
        items(daftar, key = { it.idKlien }) { k -> BarisKiriman(k, onUlang = { cakupan.launch { w.repo.cobaLagi(k.idKlien) } }, onHapus = { cakupan.launch { w.repo.hapusGagal(k.idKlien) } }) }
    }
}

@Composable
private fun BarisKiriman(k: Kiriman, onUlang: () -> Unit, onHapus: () -> Unit) {
    Kartu {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text(k.judul, style = MaterialTheme.typography.bodyLarge, modifier = Modifier.weight(1f), maxLines = 1, overflow = TextOverflow.Ellipsis)
            when (k.status) {
                StatusKirim.TERKIRIM -> Lencana("Terkirim", Nada.AMAN)
                StatusKirim.MENGIRIM -> Lencana("Mengirim", Nada.INFO)
                StatusKirim.GAGAL -> Lencana("Gagal", Nada.BAHAYA)
                else -> Lencana("Menunggu", Nada.WASPADA)
            }
        }
        Text(
            "Dibuat ${Waktu.relatif(k.dibuat)}" + (k.terkirim?.let { ", terkirim ${Waktu.relatif(it)}" } ?: "") + if (k.percobaan > 0 && k.status != StatusKirim.TERKIRIM) ", dicoba ${k.percobaan} kali" else "",
            style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar,
        )
        k.galat?.let { if (k.status != StatusKirim.TERKIRIM) Text(it, style = MaterialTheme.typography.bodySmall, color = if (k.status == StatusKirim.GAGAL) Warna.Bahaya else Warna.Waspada) }
        if (k.status == StatusKirim.GAGAL) {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                TextButton(onClick = onUlang) { Text("Kirim ulang") }
                TextButton(onClick = onHapus) { Text("Hapus", color = Warna.Bahaya) }
            }
        }
    }
}

/** Lingkaran berisi huruf depan nama. */
@Composable
fun Inisial(nama: String, ukuran: androidx.compose.ui.unit.Dp = 42.dp) {
    Box(Modifier.size(ukuran).background(Warna.BiruMuda, CircleShape), contentAlignment = Alignment.Center) {
        Text(inisial(nama), style = if (ukuran > 50.dp) MaterialTheme.typography.titleLarge else MaterialTheme.typography.labelMedium, fontWeight = FontWeight.SemiBold, color = Warna.Biru)
    }
}
