package id.magflow.fieldops.ui.layar

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.animation.scaleOut
import androidx.compose.foundation.border
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.lazy.itemsIndexed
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
import id.magflow.fieldops.ui.komponen.UbinIkon
import id.magflow.fieldops.ui.komponen.JudulBesar
import id.magflow.fieldops.ui.tema.Gerak
import id.magflow.fieldops.ui.tema.efekTekan
import id.magflow.fieldops.ui.tema.muncul
import android.app.Activity
import android.view.WindowManager
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.HelpOutline
import androidx.compose.material.icons.automirrored.outlined.Logout
import androidx.compose.material.icons.outlined.Badge
import androidx.compose.material.icons.outlined.CalendarMonth
import androidx.compose.material.icons.outlined.Face
import androidx.compose.material.icons.outlined.Fingerprint
import androidx.compose.material.icons.outlined.Inventory2
import androidx.compose.material.icons.outlined.Payments
import androidx.compose.material.icons.outlined.WbSunny
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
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
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.biometric.BiometricManager
import id.magflow.fieldops.BuildConfig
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
import id.magflow.fieldops.ui.komponen.BarisMenu
import id.magflow.fieldops.ui.komponen.DaftarPilih
import id.magflow.fieldops.ui.komponen.DeretFoto
import id.magflow.fieldops.ui.komponen.GrupMenu
import id.magflow.fieldops.ui.komponen.Isian
import id.magflow.fieldops.ui.komponen.IsianTanggal
import id.magflow.fieldops.ui.komponen.JudulBagian
import id.magflow.fieldops.ui.komponen.Kartu
import id.magflow.fieldops.ui.komponen.KartuGeser
import id.magflow.fieldops.ui.komponen.KepalaLayar
import id.magflow.fieldops.ui.komponen.Kosong
import id.magflow.fieldops.ui.komponen.Layar
import id.magflow.fieldops.ui.komponen.LayarGulir
import id.magflow.fieldops.ui.komponen.Lencana
import id.magflow.fieldops.ui.komponen.LencanaStatus
import id.magflow.fieldops.ui.komponen.Nada
import id.magflow.fieldops.ui.komponen.Pemisah
import id.magflow.fieldops.ui.komponen.Pesan
import id.magflow.fieldops.ui.komponen.Segmen
import id.magflow.fieldops.ui.komponen.SudutKartu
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

    pengirim.idKlien?.let { id ->
        SuksesKiriman(id, "Reimburse diajukan", "${Waktu.rupiah(nominal.toLongOrNull() ?: 0)} · menunggu persetujuan", onSelesai = nav::kembali)
        return
    }
    if (lapisanKamera(kamera, watermark = false)) return
    if (baru) {
        val n = nominal.toLongOrNull()
        LayarGulir("Ajukan reimburse", kembali = { baru = false }, bawah = {
            TombolTahan("Tahan untuk ajukan", aktif = kategori != null && n != null && n >= 1000 && ket.trim().length >= 3 && struk.isNotEmpty(), onSelesai = {
                pengirim.kirim("reimburse", "Reimburse ${Waktu.rupiah(n!!)}", buildJsonObject {
                    b.site?.projectId?.let { put("projectId", it) }
                    put("kategori", kategori!!); put("tanggal", tanggal); put("nominal", n); put("keterangan", ket.trim())
                }, fotoTunggal = mapOf("strukPath" to struk.first()), folder = "reimburse")
            })
        }) {
            DaftarPilih(KATEGORI_REIMBURSE, kategori, { kategori = it })
            IsianTanggal(tanggal, { tanggal = it }, "Tanggal pengeluaran")
            Isian(nominal, { nominal = it.filter(Char::isDigit).take(9) }, "Nominal", papanKetik = KeyboardType.Number, akhiran = n?.let { Waktu.rupiah(it) })
            Isian(ket, { ket = it }, "Keterangan", petunjuk = "Contoh: Tol Cikampek–Bandung PP")
            DeretFoto("Foto struk", struk, 1, onTambah = { kamera.buka("Foto struk dengan jelas, tidak terlipat") { struk.add(it) } }, onHapus = { struk.remove(it); it.delete() })
        }
        return
    }
    Layar("Reimburse", kembali = nav::kembali, bawah = { TombolUtama("Ajukan reimburse", onClick = { baru = true; kategori = null; nominal = ""; ket = ""; struk.clear() }) }) {
        if (b.reimburseSaya.isEmpty()) item { Kosong("Belum ada pengajuan reimburse") }
        items(b.reimburseSaya, key = { it.id }) { r ->
            Kartu {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(Waktu.rupiah(r.nominal), style = MaterialTheme.typography.titleMedium, color = Warna.Navy, modifier = Modifier.weight(1f))
                    LencanaStatus(r.status)
                }
                Text("${KATEGORI_REIMBURSE.firstOrNull { it.first == r.kategori }?.second ?: r.kategori} · ${Waktu.tanggal(r.tanggal)} · ${r.keterangan}", style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar)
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
            IsianTanggal(mulai, { mulai = it }, "Mulai")
            IsianTanggal(selesai, { selesai = it }, "Selesai (opsional untuk satu hari)")
            Isian(alasan, { alasan = it }, "Alasan", baris = 3)
        }
        return
    }
    Layar("Pengajuan", kembali = nav::kembali, bawah = { TombolUtama("Buat pengajuan", onClick = { baru = true; mulai = ""; selesai = ""; alasan = "" }) }) {
        item { Text("Sisa cuti ${b.profil.sisaCuti} hari", style = MaterialTheme.typography.bodyMedium, color = Warna.TeksRedup) }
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
                Text("${Waktu.tanggal(p.mulai)}${p.selesai?.let { " – ${Waktu.tanggal(it)}" } ?: ""} · ${p.alasan ?: ""}", style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar, maxLines = 2, overflow = TextOverflow.Ellipsis)
                if (p.status == "menunggu" && !batal) {
                    TextButton(onClick = {
                        dibatalkan[p.id] = true
                        cakupan.launch { w.repo.antre("pengajuan_batal", "Batalkan pengajuan ${p.jenis}", buildJsonObject { put("id", p.id) }) }
                    }) { Text("Batalkan pengajuan", color = Warna.Bahaya) }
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
    Layar("Persetujuan", kembali = nav::kembali, bawah = if (tertunda.isEmpty()) null else {
        {
            val t = tertunda.values.last()
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(
                    "${if (t.keputusan == "disetujui") "Disetujui" else "Ditolak"}: ${t.p.pemohon} · dikirim dalam $hitung dtk",
                    style = MaterialTheme.typography.bodyMedium, modifier = Modifier.weight(1f),
                )
                TextButton(onClick = { t.tugas.cancel(); tertunda.remove(t.p.id) }) { Text("Urungkan") }
            }
        }
    }) {
        if (daftar.isNotEmpty()) item { JudulBesar("${daftar.size} menunggu keputusanmu", "Geser kartu ke kanan untuk setujui, ke kiri untuk tolak. Ada 5 detik untuk mengurungkan.") }
        if (daftar.isEmpty() && tertunda.isEmpty()) item { Kosong("Tidak ada yang menunggu", "Pengajuan tim akan muncul di sini.") }
        items(daftar, key = { it.objek + it.id }) { p ->
            Box(Modifier.animateItem()) { KartuGeser(onSetuju = { putuskan(p, "disetujui") }, onTolak = { putuskan(p, "ditolak") }) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(p.pemohon, style = MaterialTheme.typography.titleMedium, color = Warna.Navy, modifier = Modifier.weight(1f))
                    Text(Waktu.relatifIso(p.waktu, w.sesi.waktuSekarang()), style = MaterialTheme.typography.labelSmall, color = Warna.TeksSamar)
                }
                Text(p.ringkasan, style = MaterialTheme.typography.bodyLarge, color = Warna.Teks)
                val rentang = listOfNotNull(p.mulai?.let { Waktu.tanggal(it) }, p.selesai?.let { Waktu.tanggal(it) }).distinct().joinToString(" – ")
                if (rentang.isNotBlank() && p.objek == "requests") Text(rentang, style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar)
                if (p.detail.isNotBlank()) Text(p.detail, style = MaterialTheme.typography.bodyMedium, color = Warna.TeksRedup)
                p.berkas?.let { GambarServer(it, ukuran = 120.dp) }
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    TombolKedua("Tolak", onClick = { putuskan(p, "ditolak") }, modifier = Modifier.weight(1f), warna = Warna.Bahaya)
                    TombolUtama("Setujui", onClick = { putuskan(p, "disetujui") }, modifier = Modifier.weight(1f))
                }
            } }
        }
        if (diputuskan.isNotEmpty()) item { Text("${diputuskan.size} keputusan tersimpan dan dikirim.", style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar) }
    }
}

// ----------------------------------------------------------------------------- Jadwal shift

@Composable
fun LayarJadwal() {
    val nav = LocalNav.current
    val b = beranda() ?: return
    Layar("Jadwal shift", kembali = nav::kembali) {
        if (b.jadwal.isEmpty()) item { Kosong("Belum ada jadwal", "Penugasan diatur PM dari Panel Kantor.") }
        items(b.jadwal) { j ->
            Kartu {
                Text(j.siteNama, style = MaterialTheme.typography.titleMedium, color = Warna.Navy)
                BarisInfo("Periode", "${Waktu.tanggal(j.mulai)}${j.selesai?.let { " – ${Waktu.tanggal(it)}" } ?: " – selesai proyek"}")
                BarisInfo("Shift", "${j.shift.replaceFirstChar { it.uppercase() }} · ${j.jamMasuk}–${j.jamPulang}")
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
    Layar("Notifikasi", kembali = nav::kembali) {
        item {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                kelompok.forEach { (k, label) ->
                    val aktif = saring == k
                    val latar by animateColorAsState(if (aktif) Warna.Biru else Color.White, tween(Gerak.CEPAT), label = "chip")
                    val teks by animateColorAsState(if (aktif) Color.White else Warna.Teks, tween(Gerak.CEPAT), label = "chipTeks")
                    Text(
                        label, style = MaterialTheme.typography.labelMedium, color = teks,
                        modifier = Modifier.clip(RoundedCornerShape(8.dp)).background(latar).border(1.dp, if (aktif) Warna.Biru else Warna.Garis, RoundedCornerShape(8.dp))
                            .selectable(aktif, role = Role.Tab) { saring = k }.padding(horizontal = 12.dp, vertical = 8.dp),
                    )
                }
            }
        }
        item {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(if (belum == 0) "Semua sudah dibaca" else "$belum belum dibaca", style = MaterialTheme.typography.labelMedium, color = Warna.TeksRedup, modifier = Modifier.weight(1f))
                if (belum > 0) TextButton(onClick = {
                    b.notifikasi.forEach { dibaca[it.id] = true }
                    cakupan.launch { w.repo.antre("notif_baca", "Tandai kabar dibaca", buildJsonObject { put("semua", true) }) }
                }) { Text("Tandai semua dibaca", color = Warna.Biru) }
            }
        }
        val tampil = b.notifikasi.filter { cocok(it.kategori) }
        if (tampil.isEmpty()) item { Kosong("Belum ada kabar di sini", "Persetujuan, tugas, dan peringatan K3 muncul di sini.") }
        itemsIndexed(tampil, key = { _, n -> n.id }) { i, n ->
            val baru = !n.dibaca && dibaca[n.id] != true
            val latar by animateColorAsState(if (baru) Color.White else Warna.Latar, tween(Gerak.SEDANG), label = "notif")
            val sumber = remember { MutableInteractionSource() }
            Row(
                Modifier.fillMaxWidth().animateItem().muncul(i).efekTekan(sumber, 0.985f).clip(SudutKartu).background(latar)
                    .border(1.dp, Warna.Garis, SudutKartu)
                    .clickable(interactionSource = sumber, indication = id.magflow.fieldops.ui.tema.SorotTekan) {
                        if (baru) {
                            dibaca[n.id] = true
                            cakupan.launch { w.repo.antre("notif_baca", "Baca kabar", buildJsonObject { put("id", n.id) }) }
                        }
                        when (n.kategori) {
                            "persetujuan" -> nav.buka("persetujuan")
                            "laporan" -> nav.buka(if (b.profil.siteLead) "periksa" else "laporan")
                            "k3" -> if (n.judul.contains("SOS", true)) Unit else nav.buka("insiden")
                        }
                    }.padding(14.dp),
                verticalAlignment = Alignment.Top,
            ) {
                val (ikon, warna, muda) = when (n.kategori) {
                    "k3" -> Triple(Icons.Outlined.WarningAmber, Warna.Bahaya, Warna.BahayaMuda)
                    "persetujuan" -> Triple(Icons.Outlined.TaskAlt, Warna.Aman, Warna.AmanMuda)
                    "laporan" -> Triple(Icons.AutoMirrored.Outlined.Assignment, Warna.Biru, Warna.BiruMuda)
                    else -> Triple(Icons.Outlined.Notifications, Warna.TeksRedup, Warna.Latar)
                }
                UbinIkon(ikon, 32.dp, warna, muda)
                Column(Modifier.weight(1f).padding(horizontal = 12.dp)) {
                    Text(n.judul, style = MaterialTheme.typography.titleSmall, color = Warna.Teks, fontWeight = if (baru) FontWeight.SemiBold else FontWeight.Medium)
                    Text(n.isi, style = MaterialTheme.typography.bodySmall, color = Warna.TeksRedup)
                    Text(Waktu.relatifIso(n.dibuat, w.sesi.waktuSekarang()), style = MaterialTheme.typography.labelSmall, color = Warna.TeksSamar, modifier = Modifier.padding(top = 4.dp))
                }
                AnimatedVisibility(baru, enter = scaleIn(Gerak.pegasLentur()), exit = scaleOut(tween(Gerak.CEPAT)) + fadeOut()) {
                    Box(Modifier.padding(top = 4.dp).size(8.dp).clip(CircleShape).background(Warna.Biru))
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
        Column(
            Modifier.fillMaxSize().background(Warna.Latar).statusBarsPadding().navigationBarsPadding(),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            KepalaLayar("Slip gaji", kembali = nav::kembali)
            Text(galat ?: "Masukkan PIN untuk membuka slip gaji.", color = if (galat != null) Warna.Bahaya else Warna.TeksRedup, style = MaterialTheme.typography.bodyMedium, modifier = Modifier.padding(vertical = 24.dp))
            PapanPin(pin.length, onAngka = { c ->
                if (pin.length < 6) pin += c
                if (pin.length == 6) {
                    if (w.sesi.cekPin(pin)) terbuka = true else { galat = "PIN salah."; Perangkat.getarPeringatan(ctx) }
                    pin = ""
                }
            }, onHapus = { pin = pin.dropLast(1) })
        }
        return
    }
    Layar("Slip gaji", kembali = nav::kembali) {
        if (b.slip.isEmpty()) {
            item { Kosong("Slip belum tersedia", "Slip muncul setelah payroll bulan berjalan dikunci Finance.") }
            return@Layar
        }
        if (b.slip.size > 1) item { Segmen(b.slip.take(3).mapIndexed { i, s -> i to Waktu.bulan(s.bulan) }, pilih, { pilih = it }) }
        val s = b.slip[pilih.coerceIn(0, b.slip.lastIndex)]
        item { KartuSlip(s) }
        item {
            TombolKedua(if (memuatPdf) "Menyiapkan PDF…" else "Unduh slip PDF", aktif = !memuatPdf && s.bulan != null, onClick = {
                val bln = s.bulan?.take(7) ?: return@TombolKedua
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
        galatPdf?.let { g -> item { TeksGalat(g) } }
        item { Text("Layar ini tidak bisa direkam atau di-screenshot.", style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar) }
    }
}

@Composable
private fun KartuSlip(s: Slip) {
    Kartu {
        Text(Waktu.bulan(s.bulan), style = MaterialTheme.typography.titleMedium, color = Warna.Navy)
        BarisInfo("Hari masuk", "${s.hariMasuk} hari (${s.hariDiSite} di site)")
        BarisInfo("Lembur", "${s.lemburJam} jam")
        if (s.hariSppd > 0) BarisInfo("SPPD", "${s.hariSppd} hari")
        Pemisah()
        BarisInfo("Gaji pokok / upah", Waktu.rupiah(s.gajiPokok))
        BarisInfo("Tunjangan", Waktu.rupiah(s.tunjangan))
        if (s.uangMakan > 0) BarisInfo("Uang makan", Waktu.rupiah(s.uangMakan))
        if (s.transport > 0) BarisInfo("Transport", Waktu.rupiah(s.transport))
        BarisInfo("Lembur", Waktu.rupiah(s.lembur))
        if (s.sppd > 0) BarisInfo("Uang SPPD", Waktu.rupiah(s.sppd))
        if (s.bonus > 0) BarisInfo("Bonus", Waktu.rupiah(s.bonus))
        Pemisah()
        BarisInfo("BPJS", "− " + Waktu.rupiah(s.potonganBpjs))
        if (s.pph21 > 0) BarisInfo("PPh 21", "− " + Waktu.rupiah(s.pph21))
        if (s.potonganKasbon > 0) BarisInfo("Cicilan kasbon", "− " + Waktu.rupiah(s.potonganKasbon))
        if (s.potonganLain > 0) BarisInfo("Potongan lain", "− " + Waktu.rupiah(s.potonganLain))
        Pemisah()
        BarisInfo("Diterima", Waktu.rupiah(s.bersih), tebal = true)
        s.catatan?.let { Text(it, style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar) }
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
    LayarGulir("Kartu karyawan", kembali = nav::kembali) {
        Column(
            Modifier.fillMaxWidth().clip(SudutKartu).background(Color.White),
        ) {
            Column(Modifier.fillMaxWidth().background(Warna.Navy).padding(20.dp)) {
                Text("PT. Magflow Elektrindo Persada", style = MaterialTheme.typography.labelMedium, color = Color.White.copy(alpha = 0.7f))
                Spacer(Modifier.height(10.dp))
                Text(b.profil.nama, style = MaterialTheme.typography.headlineSmall, color = Color.White)
                Text(listOfNotNull(b.profil.jabatan, nik).joinToString(" · "), style = MaterialTheme.typography.bodyMedium, color = Color.White.copy(alpha = 0.8f))
            }
            Column(Modifier.padding(20.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                if (nik != null) {
                    val qr = remember(nik) { Qr.buat(w.api.urlKartu(nik)).asImageBitmap() }
                    Image(qr, contentDescription = "QR kartu karyawan $nik", modifier = Modifier.fillMaxWidth(0.75f).aspectRatio(1f))
                    Text("Pindai untuk memeriksa status & sertifikat", style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar, modifier = Modifier.padding(top = 8.dp))
                } else {
                    Pesan("NIK belum diisi HR, kartu belum bisa diverifikasi.", Nada.WASPADA)
                }
            }
        }
        if (b.sertifikat.isNotEmpty()) {
            JudulBagian("Sertifikat")
            b.sertifikat.forEach { s ->
                Kartu {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text(s.jenis, style = MaterialTheme.typography.bodyLarge, modifier = Modifier.weight(1f))
                        Lencana(if (s.berlaku) "Berlaku" else "Kedaluwarsa", if (s.berlaku) Nada.AMAN else Nada.BAHAYA)
                    }
                    Text(listOfNotNull(s.nomor, s.berlakuSampai?.let { "s.d. ${Waktu.tanggal(it)}" }).joinToString(" · "), style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar)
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
    "Kiriman gagal" to "Buka Antrean kiriman. Alasan gagal tertulis di sana. Perbaiki lalu kirim ulang, atau hubungi site lead.",
)

@Composable
fun LayarBantuan() {
    val w = LocalWadah.current
    val nav = LocalNav.current
    var buka by remember { mutableStateOf<Int?>(null) }
    LayarGulir("Bantuan", kembali = nav::kembali) {
        TANYA.forEachIndexed { i, (t, j) ->
            Kartu(onClick = { buka = if (buka == i) null else i }) {
                Text(t, style = MaterialTheme.typography.titleSmall, color = Warna.Navy)
                if (buka == i) Text(j, style = MaterialTheme.typography.bodyMedium, color = Warna.TeksRedup)
            }
        }
        JudulBagian("Info untuk HR")
        Kartu {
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

    Layar("Akun", kembali = nav::kembali) {
        item {
            Kartu {
                Text(b.profil.nama, style = MaterialTheme.typography.titleLarge, color = Warna.Navy)
                Text(listOfNotNull(b.profil.jabatan, b.profil.nik).joinToString(" · "), style = MaterialTheme.typography.bodyMedium, color = Warna.TeksRedup)
                BarisInfo("Nomor HP", b.profil.noHp)
                b.profil.email?.let { BarisInfo("Email", it) }
                b.site?.let { BarisInfo("Site", it.nama) }
                BarisInfo("Sisa cuti", "${b.profil.sisaCuti} hari")
            }
        }
        item {
            GrupMenu {
                BarisMenu(Icons.Outlined.Badge, "Kartu karyawan", "QR verifikasi", { nav.buka("kartu") })
                Pemisah(); BarisMenu(Icons.Outlined.Payments, "Slip gaji", null, { nav.buka("slip") })
                Pemisah(); BarisMenu(Icons.Outlined.CalendarMonth, "Jadwal shift", null, { nav.buka("jadwal") })
                Pemisah(); BarisMenu(Icons.Outlined.Inventory2, "Antrean kiriman", null, { nav.buka("antrean") })
            }
        }
        item { JudulBagian("Pengaturan") }
        item {
            GrupMenu {
                BarisMenu(Icons.Outlined.WbSunny, "Mode lapangan", "Huruf lebih besar & kontras tinggi untuk di bawah terik", { w.sesi.setModeLapangan(!lapangan) }) {
                    Switch(lapangan, { w.sesi.setModeLapangan(it) }, colors = SwitchDefaults.colors(checkedTrackColor = Warna.Biru))
                }
                if (bisaBiometrik) {
                    Pemisah()
                    BarisMenu(Icons.Outlined.Fingerprint, "Buka dengan sidik jari", null, { biometrik = !biometrik; w.sesi.biometrikAktif = biometrik }) {
                        Switch(biometrik, { biometrik = it; w.sesi.biometrikAktif = it }, colors = SwitchDefaults.colors(checkedTrackColor = Warna.Biru))
                    }
                }
                Pemisah()
                BarisMenu(Icons.Outlined.Face, "Wajah terdaftar", "${b.profil.wajahTerdaftar.size.coerceAtLeast(w.sesi.wajahTersimpan().size)} dari 3 sudut · daftar ulang lewat HR", {})
            }
        }
        item {
            GrupMenu {
                BarisMenu(Icons.AutoMirrored.Outlined.HelpOutline, "Bantuan", null, { nav.buka("bantuan") })
                Pemisah(); BarisMenu(Icons.AutoMirrored.Outlined.Logout, "Keluar", null, { konfirmasiKeluar = true })
            }
        }
        item { Text("Magflow FieldOps ${BuildConfig.VERSION_NAME}", style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar, modifier = Modifier.padding(top = 8.dp)) }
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
        belumTembus -> "$menunggu belum terkirim. Server belum terjangkau, dicoba lagi otomatis"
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
                StatusKirim.MENGIRIM -> Lencana("Sedang dikirim", Nada.INFO)
                StatusKirim.GAGAL -> Lencana("Gagal", Nada.BAHAYA)
                else -> Lencana("Tersimpan di HP", Nada.WASPADA)
            }
        }
        Text(
            "Dibuat ${Waktu.relatif(k.dibuat)}" + (k.terkirim?.let { " · terkirim ${Waktu.relatif(it)}" } ?: "") + if (k.percobaan > 0 && k.status != StatusKirim.TERKIRIM) " · dicoba ${k.percobaan}×" else "",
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

