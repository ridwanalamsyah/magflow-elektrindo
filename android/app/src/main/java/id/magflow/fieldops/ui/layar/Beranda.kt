package id.magflow.fieldops.ui.layar

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.material.icons.outlined.Search
import androidx.compose.material.icons.outlined.Cancel
import androidx.compose.animation.animateContentSize
import androidx.compose.animation.core.tween
import androidx.compose.animation.expandVertically
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkVertically
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.Assignment
import androidx.compose.material.icons.automirrored.outlined.EventNote
import androidx.compose.material.icons.automirrored.outlined.FactCheck
import androidx.compose.material.icons.automirrored.outlined.HelpOutline
import androidx.compose.material.icons.automirrored.outlined.ReceiptLong
import androidx.compose.material.icons.outlined.AccountBalanceWallet
import androidx.compose.material.icons.outlined.RequestQuote
import androidx.compose.material.icons.outlined.AccountCircle
import androidx.compose.material.icons.outlined.Badge
import androidx.compose.material.icons.outlined.Bolt
import androidx.compose.material.icons.outlined.CalendarMonth
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.ChevronRight
import androidx.compose.material.icons.outlined.Checklist
import androidx.compose.material.icons.outlined.Cloud
import androidx.compose.material.icons.outlined.Construction
import androidx.compose.material.icons.outlined.Fingerprint
import androidx.compose.material.icons.outlined.Groups
import androidx.compose.material.icons.outlined.Handshake
import androidx.compose.material.icons.outlined.HealthAndSafety
import androidx.compose.material.icons.outlined.Inventory2
import androidx.compose.material.icons.outlined.Lock
import androidx.compose.material.icons.outlined.Notifications
import androidx.compose.material.icons.outlined.Payments
import androidx.compose.material.icons.outlined.PowerOff
import androidx.compose.material.icons.outlined.QrCodeScanner
import androidx.compose.material.icons.outlined.RecordVoiceOver
import androidx.compose.material.icons.outlined.ReportProblem
import androidx.compose.material.icons.outlined.Schedule
import androidx.compose.material.icons.outlined.Science
import androidx.compose.material.icons.outlined.SolarPower
import androidx.compose.material.icons.outlined.TaskAlt
import androidx.compose.material.icons.outlined.Thunderstorm
import androidx.compose.material.icons.outlined.WbSunny
import androidx.compose.material.icons.outlined.WaterDrop
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import id.magflow.fieldops.data.Beranda
import id.magflow.fieldops.data.Cuaca
import id.magflow.fieldops.data.Salat
import id.magflow.fieldops.ui.LocalNav
import id.magflow.fieldops.ui.LocalWadah
import id.magflow.fieldops.ui.beranda
import id.magflow.fieldops.ui.komponen.LayarGulir
import id.magflow.fieldops.ui.komponen.BilahProgres
import id.magflow.fieldops.ui.komponen.ChipSinkron
import id.magflow.fieldops.ui.komponen.JudulBagian
import id.magflow.fieldops.ui.komponen.Kartu
import id.magflow.fieldops.ui.komponen.LencanaStatus
import id.magflow.fieldops.ui.komponen.Pemisah
import id.magflow.fieldops.ui.komponen.SudutKartu
import id.magflow.fieldops.ui.komponen.LatarFoto
import id.magflow.fieldops.ui.komponen.AngkaUtama
import id.magflow.fieldops.ui.komponen.BarisMenu
import id.magflow.fieldops.ui.komponen.Panah
import id.magflow.fieldops.ui.komponen.Pesan
import id.magflow.fieldops.ui.komponen.TombolKedua
import id.magflow.fieldops.ui.komponen.TEPI
import androidx.compose.material.icons.outlined.ShoppingCart
import androidx.compose.material.icons.outlined.SystemUpdate
import androidx.compose.material.icons.outlined.GppMaybe
import androidx.compose.material.icons.outlined.VerifiedUser
import androidx.compose.ui.layout.layout
import androidx.compose.ui.platform.LocalUriHandler
import id.magflow.fieldops.BuildConfig
import id.magflow.fieldops.ui.komponen.IkonStatusPutih
import id.magflow.fieldops.ui.komponen.bayangKartu
import id.magflow.fieldops.ui.komponen.SudutTombol
import id.magflow.fieldops.ui.komponen.TombolUtama
import id.magflow.fieldops.ui.tema.Gerak
import id.magflow.fieldops.ui.tema.LocalMulaiLayar
import id.magflow.fieldops.ui.tema.TeksGulir
import id.magflow.fieldops.ui.tema.Warna
import id.magflow.fieldops.ui.tema.angkaBerjalan
import id.magflow.fieldops.ui.tema.efekTekan
import id.magflow.fieldops.ui.tema.muncul
import id.magflow.fieldops.ui.tema.rememberMulaiLayar
import id.magflow.fieldops.util.Waktu
import kotlinx.coroutines.delay
import androidx.compose.material.icons.outlined.FactCheck
import androidx.compose.material.icons.outlined.Handyman
import id.magflow.fieldops.ui.komponen.TombolBulat
import id.magflow.fieldops.ui.komponen.Lencana
import id.magflow.fieldops.ui.komponen.Nada
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.key
import androidx.compose.ui.platform.LocalDensity
import id.magflow.fieldops.ui.tema.SorotTekan
import id.magflow.fieldops.ui.tema.isiBerjalan
import id.magflow.fieldops.ui.komponen.Kosong
import id.magflow.fieldops.ui.tema.infoFitur
import id.magflow.fieldops.ui.tema.ikonBersama
import androidx.compose.ui.text.style.TextAlign
import kotlinx.coroutines.launch
import java.time.Instant
import java.time.LocalTime

/** Ringkasan status kiriman; tampil hanya bila ada yang belum terkirim. */
@Composable
fun ChipAntrean(selalu: Boolean = true) {
    val w = LocalWadah.current
    val nav = LocalNav.current
    val menunggu by w.repo.jumlahMenunggu.collectAsState(0)
    val mengirim by w.repo.jumlahMengirim.collectAsState(0)
    val gagal by w.repo.jumlahGagal.collectAsState(0)
    AnimatedVisibility(
        visible = selalu || menunggu + mengirim + gagal > 0,
        enter = fadeIn(tween(Gerak.SEDANG)) + expandVertically(tween(Gerak.SEDANG, easing = Gerak.Standar)),
        exit = fadeOut(tween(Gerak.CEPAT)) + shrinkVertically(tween(Gerak.CEPAT)),
    ) { ChipSinkron(menunggu, mengirim, gagal) { nav.buka("antrean") } }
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

// ============================================================================ Beranda

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun LayarBeranda() {
    val w = LocalWadah.current
    val b = beranda() ?: return
    val muat by w.repo.status.collectAsState()
    val menunggu by w.repo.jumlahMenunggu.collectAsState(0)
    val mengirim by w.repo.jumlahMengirim.collectAsState(0)
    val gagal by w.repo.jumlahGagal.collectAsState(0)
    val adaKabar = menunggu + mengirim + gagal > 0 || muat.galat != null || (b.aplikasi?.kode ?: 0) > BuildConfig.VERSION_CODE
    val cakupan = rememberCoroutineScope()
    val sekarang = jamServer()
    IkonStatusPutih()
    // Gerak masuk dimulai ulang saat pembuka memudar, supaya tidak terlewat di balik pembuka.
    key(id.magflow.fieldops.ui.komponen.Pembuka.selesaiPada) {
        val mulai = rememberMulaiLayar()
        val daftar = rememberLazyListState()
        val batasBilah = with(LocalDensity.current) { 230.dp.toPx() }
        CompositionLocalProvider(LocalMulaiLayar provides mulai) {
            Box(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background)) {
                PullToRefreshBox(isRefreshing = muat.memuat, onRefresh = { cakupan.launch { w.repo.segarkan() } }, modifier = Modifier.fillMaxSize()) {
                    val tepi = Modifier.padding(horizontal = TEPI)
                    LazyColumn(
                        Modifier.fillMaxSize(), state = daftar,
                        contentPadding = PaddingValues(bottom = 28.dp + id.magflow.fieldops.ui.tema.ruangBawah()),
                        verticalArrangement = Arrangement.spacedBy(22.dp),
                    ) {
                        item(key = "kepala") {
                            Column {
                                KepalaSapa(b, sekarang) { if (daftar.firstVisibleItemIndex == 0) daftar.firstVisibleItemScrollOffset.toFloat() else 0f }
                                KartuKerja(b, sekarang, Modifier.naik(MENUMPANG).padding(horizontal = 16.dp).muncul(0))
                            }
                        }
                        item(key = "cepat") { AksiCepat(b, Modifier.padding(horizontal = 10.dp).muncul(1)) }
                        if (adaKabar) item(key = "status") { StatusData(b, muat.galat != null, Waktu.relatif(muat.terakhir), tepi) }
                        if (b.site != null) item(key = "cuaca") { CuacaSite(b.cuaca, tepi.muncul(2)) }
                        item(key = "tugas") { PerluDikerjakan(b, tepi.muncul(2)) }
                        if (b.pengumuman.isNotEmpty()) item(key = "pengumuman") { BagianPengumuman(b, tepi.muncul(3)) }
                        if (b.site != null && b.tim.isNotEmpty()) item(key = "tim") { TimDiSite(b, tepi.muncul(4)) }
                        item(key = "bulan") { AngkaBulan(b, tepi.muncul(5)) }
                    }
                }
                val lewat by remember { derivedStateOf { daftar.firstVisibleItemIndex > 0 || daftar.firstVisibleItemScrollOffset > batasBilah } }
                BilahRingkas(b, sekarang, lewat)
            }
        }
    }
}

/** Kartu absen menumpang di tepi bawah foto sebesar ini. */
private val MENUMPANG = 56.dp

/** Menggeser isi ke atas sekaligus mengurangi tingginya, supaya isi berikutnya ikut naik. */
private fun Modifier.naik(jarak: androidx.compose.ui.unit.Dp) = layout { m, k ->
    val p = m.measure(k)
    val dy = jarak.roundToPx()
    layout(p.width, (p.height - dy).coerceAtLeast(0)) { p.place(0, -dy) }
}

private fun salam(jam: Int) = when (jam) { in 4..10 -> "Selamat pagi"; in 11..14 -> "Selamat siang"; in 15..17 -> "Selamat sore"; else -> "Selamat malam" }

/** Kepala beranda: foto terlihat jelas, sapaan, site, dan cuaca singkat. */
@Composable
private fun KepalaSapa(b: Beranda, sekarang: Long, geser: () -> Float) {
    val nav = LocalNav.current
    val belum = b.notifikasi.count { !it.dibaca }
    val kini = Instant.ofEpochMilli(sekarang).atZone(Waktu.zona(b.site?.zonaWaktu)).toLocalTime()
    val depan = b.profil.nama.trim().split(' ').firstOrNull { it.isNotBlank() } ?: b.profil.nama
    LatarFoto(Modifier.fillMaxWidth(), geser = geser) {
        Column(Modifier.fillMaxWidth().statusBarsPadding().heightIn(min = 340.dp).padding(start = TEPI, end = TEPI, top = 8.dp, bottom = MENUMPANG + 40.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(
                    Modifier.size(44.dp).clip(CircleShape).clickable(role = Role.Button, onClickLabel = "Buka akun") { nav.buka("akun") }.semantics { contentDescription = "Akun" },
                    contentAlignment = Alignment.CenterStart,
                ) {
                    Box(Modifier.size(38.dp).background(Color.White, CircleShape), contentAlignment = Alignment.Center) {
                        Text(inisial(b.profil.nama), style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.SemiBold, color = Warna.Navy)
                    }
                }
                Spacer(Modifier.weight(1f))
                TombolBulat(Icons.Outlined.Notifications, if (belum > 0) "Notifikasi, $belum belum dibaca" else "Notifikasi", { nav.buka("notifikasi") }) {
                    if (belum > 0) Box(Modifier.offset(x = 7.dp, y = (-8).dp).size(8.dp).background(Color(0xFFFF6A5E), CircleShape))
                }
                Spacer(Modifier.width(6.dp))
                val sumber = remember { MutableInteractionSource() }
                Box(
                    Modifier.heightIn(min = 44.dp).clickable(interactionSource = sumber, indication = null, role = Role.Button) { nav.buka("sos") }.semantics { contentDescription = "Darurat SOS" },
                    contentAlignment = Alignment.Center,
                ) {
                    Box(Modifier.efekTekan(sumber, 0.92f).background(Color(0xFFC5281C), RoundedCornerShape(10.dp)).heightIn(min = 38.dp).padding(horizontal = 16.dp), contentAlignment = Alignment.Center) {
                        Text("SOS", color = Color.White, style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.SemiBold)
                    }
                }
            }
            Text(
                "${salam(kini.hour)},\n$depan", style = MaterialTheme.typography.displaySmall.copy(fontSize = 30.sp, lineHeight = 36.sp), color = Color.White,
                modifier = Modifier.padding(top = 18.dp).muncul(0).semantics { heading() },
            )
            Text(b.site?.nama ?: "Belum ditugaskan ke site", style = MaterialTheme.typography.bodyLarge, color = Color.White, modifier = Modifier.padding(top = 6.dp).muncul(1))
            b.cuaca?.let { c ->
                Row(Modifier.padding(top = 6.dp).muncul(2), verticalAlignment = Alignment.CenterVertically) {
                    Icon(ikonCuaca(c.kode), null, tint = Color.White, modifier = Modifier.size(18.dp))
                    Text("${c.suhuC}°, ${ringkasCuaca(c)}", color = Color.White, style = MaterialTheme.typography.bodyMedium, modifier = Modifier.padding(start = 7.dp))
                }
            }
        }
    }
}

fun inisial(nama: String) = nama.split(' ').filter { it.isNotBlank() }.take(2).joinToString("") { it.first().uppercase() }

private fun ringkasCuaca(c: Cuaca): String {
    val hujan = c.perJam.take(8).firstOrNull { it.peluangHujan >= 50 || it.kode in 61..82 }
    return when {
        c.kode in 61..82 || c.kode >= 95 || hujan == null -> c.kondisi.lowercase()
        else -> "hujan mulai ${hujan.jam.replace(':', '.')}"
    }
}

/** Bilah tipis berfoto yang muncul setelah kepala tergulir: jam dan tombol absen tetap di jangkauan. */
@Composable
private fun BilahRingkas(b: Beranda, sekarang: Long, tampil: Boolean) {
    val nav = LocalNav.current
    AnimatedVisibility(tampil, enter = fadeIn(tween(Gerak.CEPAT)), exit = fadeOut(tween(Gerak.CEPAT))) {
        LatarFoto(Modifier.fillMaxWidth(), gelap = true) {
            Row(Modifier.fillMaxWidth().statusBarsPadding().heightIn(min = 56.dp).padding(horizontal = TEPI), verticalAlignment = Alignment.CenterVertically) {
                Text(Waktu.jamMs(sekarang, b.site?.zonaWaktu), style = MaterialTheme.typography.titleLarge, color = Color.White, modifier = Modifier.weight(1f))
                if (b.site != null && b.absenHariIni.pulang == null) {
                    Box(
                        Modifier.clip(RoundedCornerShape(10.dp)).background(Color.White).clickable(role = Role.Button) { nav.buka("absen") }.heightIn(min = 40.dp).padding(horizontal = 16.dp),
                        contentAlignment = Alignment.Center,
                    ) { Text(if (b.absenHariIni.masuk == null) "Absen masuk" else "Absen pulang", style = MaterialTheme.typography.labelLarge, color = Warna.Biru) }
                }
            }
        }
    }
}

/** Kartu absen hari ini: satu-satunya kartu berbayang di Beranda. */
@Composable
private fun KartuKerja(b: Beranda, sekarang: Long, modifier: Modifier) {
    val nav = LocalNav.current
    val site = b.site
    val zona = site?.zonaWaktu
    val kini = Instant.ofEpochMilli(sekarang).atZone(Waktu.zona(zona)).toLocalTime()
    val masuk = b.absenHariIni.masuk
    val pulang = b.absenHariIni.pulang
    val menunggu = b.absenHariIni.statusMasuk == "menunggu"
    Column(modifier.fillMaxWidth().bayangKartu().clip(SudutKartu).background(Color.White).padding(18.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f)) {
                Text(
                    when {
                        site == null -> "Belum ada site"
                        pulang != null -> "Pulang ${Waktu.jam(pulang, zona)}"
                        masuk != null -> "Masuk ${Waktu.jam(masuk, zona)}"
                        else -> "Belum absen"
                    },
                    style = MaterialTheme.typography.labelMedium, color = if (menunggu) Warna.Waspada else if (masuk != null) Warna.Aman else Warna.TeksRedup,
                )
                Box(Modifier.semantics(mergeDescendants = true) { contentDescription = "Jam ${Waktu.jamMs(sekarang, zona)}" }) {
                    TeksGulir(Waktu.jamMs(sekarang, zona), MaterialTheme.typography.displaySmall.copy(fontSize = 34.sp, lineHeight = 42.sp, letterSpacing = (-1).sp), Warna.Teks)
                }
            }
            if (site != null && pulang == null) {
                if (masuk == null) TombolUtama("Absen masuk", onClick = { nav.buka("absen") }, modifier = Modifier.width(148.dp))
                else TombolKedua("Absen pulang", onClick = { nav.buka("absen") }, modifier = Modifier.width(148.dp))
            }
        }
        if (site == null) {
            Text("Hubungi site lead atau HR untuk penugasan.", style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar)
            return@Column
        }
        val jMasuk = runCatching { LocalTime.parse(site.jamMasuk) }.getOrNull()
        val jPulang = runCatching { LocalTime.parse(site.jamPulang) }.getOrNull()
        val rentang = "${site.jamMasuk.replace(':', '.')} sampai ${site.jamPulang.replace(':', '.')}"
        if (masuk == null || pulang != null || jMasuk == null || jPulang == null || !jPulang.isAfter(jMasuk)) {
            Text(if (pulang != null) "Absen hari ini lengkap" else "Shift ${site.shift}, $rentang", style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar, modifier = Modifier.padding(top = 2.dp))
        } else {
            val total = java.time.Duration.between(jMasuk, jPulang).toMinutes().toFloat()
            val lewat = java.time.Duration.between(jMasuk, kini).toMinutes().toFloat()
            val sisa = java.time.Duration.between(kini, jPulang).toMinutes()
            BilahProgres(isiBerjalan((lewat / total).coerceIn(0f, 1f), 900), Modifier.padding(top = 10.dp))
            Row(Modifier.fillMaxWidth().padding(top = 8.dp)) {
                Text(
                    if (sisa > 0) "Sisa ${durasi(sisa)}" else "Lewat jam pulang, jangan lupa absen pulang",
                    style = MaterialTheme.typography.bodySmall, color = if (sisa <= 0) Warna.Waspada else Warna.TeksSamar, modifier = Modifier.weight(1f),
                )
                salatBerikut(b.salat, kini)?.let { (n, j) -> Text("$n $j", style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar) }
            }
        }
        if (menunggu) Text("Absen di luar area, menunggu persetujuan site lead.", style = MaterialTheme.typography.bodySmall, color = Warna.Waspada, modifier = Modifier.padding(top = 6.dp))
    }
}

private fun durasi(menit: Long): String = when {
    menit >= 60 -> "${menit / 60} jam ${menit % 60} menit"
    else -> "$menit menit"
}

private fun salatBerikut(s: Salat?, kini: LocalTime): Pair<String, String>? {
    s ?: return null
    val daftar = listOf("Subuh" to s.subuh, "Zuhur" to s.dzuhur, "Asar" to s.ashar, "Magrib" to s.maghrib, "Isya" to s.isya)
    return daftar.firstOrNull { (_, j) -> runCatching { LocalTime.parse(j.replace('.', ':')) }.getOrNull()?.isAfter(kini) == true }
        ?.let { it.first to it.second.replace(':', '.') }
}

/** Versi baru, kiriman yang belum sampai, dan data lama. Kosong bila semuanya beres. */
@Composable
private fun StatusData(b: Beranda, gagalMuat: Boolean, terakhir: String, modifier: Modifier) {
    val tautan = LocalUriHandler.current
    val baru = b.aplikasi?.takeIf { it.kode > BuildConfig.VERSION_CODE }
    Column(modifier, verticalArrangement = Arrangement.spacedBy(10.dp)) {
        if (baru != null) {
            val wajib = baru.kodeMinimal > BuildConfig.VERSION_CODE
            val alamat = if (baru.unduh.startsWith("http")) baru.unduh else BuildConfig.API_BASE_URL.trimEnd('/') + baru.unduh
            Row(
                Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp)).background(if (wajib) Warna.WaspadaMuda else Warna.BiruMuda)
                    .clickable(role = Role.Button) { runCatching { tautan.openUri(alamat) } }.padding(horizontal = 14.dp, vertical = 13.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Icon(Icons.Outlined.SystemUpdate, null, tint = if (wajib) Warna.Waspada else Warna.Biru, modifier = Modifier.size(22.dp))
                Column(Modifier.weight(1f).padding(horizontal = 12.dp)) {
                    Text(if (wajib) "Aplikasi perlu diperbarui" else "Versi baru ${baru.nama} tersedia", style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.SemiBold, color = Warna.Teks)
                    Text(baru.catatan.ifBlank { "Pasang di atas versi lama, data tidak hilang." }, style = MaterialTheme.typography.bodySmall, color = Warna.TeksRedup)
                }
                Text("Unduh", style = MaterialTheme.typography.labelLarge, color = Warna.Biru)
            }
        }
        ChipAntrean(selalu = false)
        if (gagalMuat) Text("Data terakhir dimuat $terakhir. Tarik ke bawah untuk memuat ulang.", style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar)
    }
}

@Composable
private fun AksiCepat(b: Beranda, modifier: Modifier) {
    val pimpin = b.profil.hse || b.profil.siteLead
    GridFitur(
        listOf(
            Fitur(Icons.AutoMirrored.Outlined.Assignment, "Laporan", "", "laporan"),
            if (pimpin) Fitur(Icons.Outlined.RecordVoiceOver, "Toolbox", "", "tbm") else Fitur(Icons.Outlined.HealthAndSafety, "Siap kerja", "", "fit"),
            Fitur(Icons.AutoMirrored.Outlined.ReceiptLong, "Reimburse", "", "reimburse"),
            Fitur(Icons.AutoMirrored.Outlined.EventNote, "Pengajuan", "", "pengajuan"),
        ),
        modifier = modifier,
    )
}

/** Pengumuman kantor: judul dan awal isinya; ketuk untuk membaca lengkap. */
@Composable
private fun BagianPengumuman(b: Beranda, modifier: Modifier) {
    Column(modifier.fillMaxWidth()) {
        JudulBagian("Pengumuman")
        b.pengumuman.take(3).forEach { p ->
            var buka by rememberSaveable(p.id) { mutableStateOf(false) }
            Kartu(Modifier.padding(top = 12.dp), onClick = { buka = !buka }) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(p.judul, style = MaterialTheme.typography.bodyLarge, fontWeight = FontWeight.Medium, color = Warna.Teks, modifier = Modifier.weight(1f))
                    if (p.penting) Lencana("Penting", Nada.WASPADA)
                }
                Text(p.isi, style = MaterialTheme.typography.bodyMedium, color = Warna.TeksRedup, maxLines = if (buka) Int.MAX_VALUE else 2, overflow = TextOverflow.Ellipsis)
                Text(Waktu.tanggal(p.tanggal.take(10)), style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar)
            }
        }
    }
}

/** Siapa yang sudah dan belum absen di site. */
@Composable
private fun TimDiSite(b: Beranda, modifier: Modifier) {
    val nav = LocalNav.current
    val sudah = b.tim.count { it.jamMasuk != null }
    var semua by rememberSaveable { mutableStateOf(false) }
    val urut = b.tim.sortedBy { it.jamMasuk != null }
    Column(modifier.fillMaxWidth()) {
        JudulBagian("Tim di site") { Text("$sudah dari ${b.tim.size} sudah absen", style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar) }
        (if (semua) urut else urut.take(4)).forEach { a ->
            BarisMenu(null, a.nama, a.jabatan) {
                Text(
                    when { a.jamMasuk == null -> "Belum"; a.sudahPulang -> "Pulang"; else -> Waktu.jam(a.jamMasuk, b.site?.zonaWaktu) },
                    style = MaterialTheme.typography.labelMedium, color = if (a.jamMasuk == null) Warna.Waspada else if (a.sudahPulang) Warna.TeksSamar else Warna.Aman,
                )
            }
            Pemisah()
        }
        Row(horizontalArrangement = Arrangement.spacedBy(20.dp)) {
            if (urut.size > 4) TautanBaris(if (semua) "Tampilkan lebih sedikit" else "Lihat semua (${urut.size})") { semua = !semua }
            if (b.profil.siteLead) TautanBaris("Absenkan tim") { nav.buka("absen_tim") }
        }
    }
}

@Composable
private fun TautanBaris(teks: String, onClick: () -> Unit) = Text(
    teks, style = MaterialTheme.typography.labelLarge, color = Warna.Biru,
    modifier = Modifier.clip(RoundedCornerShape(6.dp)).clickable(role = Role.Button, onClick = onClick).padding(vertical = 14.dp),
)

private data class Tugas(val judul: String, val keterangan: String, val selesai: Boolean, val rute: String?, val mendesak: Boolean = false)

private fun ikonTugas(t: Tugas): ImageVector = when {
    t.rute == null && t.judul.startsWith("Toolbox") -> Icons.Outlined.RecordVoiceOver
    t.rute == null -> Icons.Outlined.CheckCircle
    t.rute.startsWith("laporan") -> Icons.AutoMirrored.Outlined.Assignment
    t.rute == "persetujuan" -> Icons.Outlined.TaskAlt
    t.rute == "periksa" -> Icons.Outlined.FactCheck
    t.rute == "fit" -> Icons.Outlined.HealthAndSafety
    t.rute == "absen" -> Icons.Outlined.Fingerprint
    t.rute == "tbm" -> Icons.Outlined.RecordVoiceOver
    t.rute == "izin_kerja" -> Icons.Outlined.Lock
    t.rute == "padam" -> Icons.Outlined.PowerOff
    t.rute == "alat" -> Icons.Outlined.Handyman
    t.rute == "temuan" -> Icons.Outlined.ReportProblem
    t.rute == "slip" -> Icons.Outlined.Payments
    else -> Icons.Outlined.ChevronRight
}

private fun daftarTugas(b: Beranda): List<Tugas> {
    val site = b.site
    val pimpin = b.profil.hse || b.profil.siteLead
    return buildList {
        b.laporanDikembalikan.firstOrNull()?.let { add(Tugas("Perbaiki laporan ${Waktu.tanggal(it.tanggal)}", it.alasan ?: "Dikembalikan site lead", false, "laporan/${it.id}", true)) }
        if (b.persetujuan.isNotEmpty()) add(Tugas("Persetujuan", "${b.persetujuan.size} menunggu keputusan Anda", false, "persetujuan", true))
        if (b.laporanTim.isNotEmpty()) add(Tugas("Periksa laporan tim", "${b.laporanTim.size} perlu dicek", false, "periksa"))
        if (site != null) {
            add(Tugas("Fit to work", if (b.fitToWorkHariIni) "Sudah diisi" else "Isi sebelum mulai bekerja", b.fitToWorkHariIni, if (b.fitToWorkHariIni) null else "fit"))
            add(Tugas("Absen masuk", if (b.absenHariIni.masuk != null) "Tercatat ${Waktu.jam(b.absenHariIni.masuk, site.zonaWaktu)}" else "Jam masuk ${site.jamMasuk.replace(':', '.')}", b.absenHariIni.masuk != null, if (b.absenHariIni.masuk == null) "absen" else null))
            add(Tugas("Toolbox meeting", b.tbmHariIni?.topik ?: if (pimpin) "Pimpin rapat pagi tim" else "Ikuti rapat pagi bersama HSE", b.tbmHariIni != null, if (b.tbmHariIni == null && pimpin) "tbm" else null))
            val lap = b.laporanHariIni
            add(
                Tugas(
                    "Laporan harian",
                    when (lap?.status) { null -> "Batas hari ini ${site.jamPulang.replace(':', '.')}"; "dikirim" -> "Menunggu site lead"; "diterima" -> "Diterima"; "dikembalikan" -> "Dikembalikan, perlu diperbaiki"; else -> lap.status },
                    lap != null && lap.status != "dikembalikan",
                    if (lap == null) "laporan" else if (lap.status == "dikembalikan") "laporan/${lap.id}" else null,
                    mendesak = lap == null,
                ),
            )
        }
        b.izinKerjaAktif.forEach { add(Tugas("Izin kerja ${it.jenis}", "Terpasang oleh ${it.pemasangNama}", false, "izin_kerja")) }
        b.padam.forEach { add(Tugas("Jendela padam ${it.nomorIzin}", "Cek dua orang sebelum energize", false, "padam", true)) }
        b.alat.filter { it.dipegangSaya }.forEach { add(Tugas("Kembalikan ${it.nama}", if (it.kalibrasiLewat) "Kalibrasi lewat, kembalikan hari ini" else "Atas nama Anda, ${it.kode}", false, "alat", it.kalibrasiLewat)) }
        b.temuan.filter { it.status != "selesai" }.take(3).forEach { add(Tugas("${it.nomor} ${it.judul}", "Batas ${Waktu.tanggal(it.batasWaktu)}, ${it.penanggungJawab}", false, "temuan")) }
        b.slip.firstOrNull()?.bulan?.let { add(Tugas("Slip gaji ${Waktu.bulan(it)} terbit", "Ketuk untuk melihat", false, "slip")) }
    }
}

/** Tugas hari ini yang belum selesai; empat teratas tampil, sisanya dibuka dengan "Lihat semua". */
@Composable
private fun PerluDikerjakan(b: Beranda, modifier: Modifier) {
    val nav = LocalNav.current
    // Yang mendesak naik ke atas supaya terlihat di baris pertama.
    val terbuka = daftarTugas(b).filter { !it.selesai }.sortedByDescending { it.mendesak }
    var semuaTampil by rememberSaveable { mutableStateOf(false) }
    val tampil = if (semuaTampil) terbuka else terbuka.take(4)
    Column(modifier.fillMaxWidth().animateContentSize(tween(Gerak.LAMBAT, easing = Gerak.Ios))) {
        JudulBagian("Perlu dikerjakan") { if (terbuka.isNotEmpty()) Text("${terbuka.size} lagi", style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar) }
        if (terbuka.isEmpty()) BarisMenu(Icons.Outlined.CheckCircle, "Semua tugas hari ini selesai")
        tampil.forEachIndexed { i, t ->
            Row(
                Modifier.fillMaxWidth().muncul(3 + i).then(if (t.rute != null) Modifier.clickable(role = Role.Button) { nav.buka(t.rute) } else Modifier).heightIn(min = 62.dp).padding(vertical = 11.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Icon(infoFitur(t.rute)?.ikon ?: ikonTugas(t), null, tint = Warna.Biru, modifier = Modifier.size(24.dp))
                Column(Modifier.weight(1f).padding(start = 14.dp, end = 8.dp)) {
                    Text(t.judul, style = MaterialTheme.typography.bodyLarge, fontWeight = FontWeight.Medium, color = Warna.Teks, maxLines = 1, overflow = TextOverflow.Ellipsis)
                    Text(t.keterangan, style = MaterialTheme.typography.bodySmall, color = if (t.mendesak) Warna.Waspada else Warna.TeksSamar, maxLines = 1, overflow = TextOverflow.Ellipsis)
                }
                if (t.rute != null) Panah()
            }
            Pemisah()
        }
        if (terbuka.size > 4) TautanBaris(if (semuaTampil) "Tampilkan lebih sedikit" else "Lihat semua (${terbuka.size})") { semuaTampil = !semuaTampil }
    }
}

@Composable
private fun AngkaBulan(b: Beranda, modifier: Modifier) {
    val r = b.ringkasanBulan
    val lembur = angkaBerjalan((r.lemburJam * 10).toInt())
    Column(modifier.fillMaxWidth()) {
        JudulBagian("Bulan ${Waktu.bulan(b.waktuServer).substringBefore(' ')}")
        Row(Modifier.fillMaxWidth().padding(top = 12.dp)) {
            listOf(
                "${angkaBerjalan(r.hariMasuk)}" to "hari masuk",
                (if (lembur % 10 == 0) "${lembur / 10}" else "${lembur / 10},${lembur % 10}") to "jam lembur",
                "${angkaBerjalan(r.sisaCuti)}" to "hari sisa cuti",
            ).forEach { (nilai, label) ->
                Column(Modifier.weight(1f)) {
                    Text(nilai, style = MaterialTheme.typography.headlineMedium, color = Warna.Teks)
                    Text(label, style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar)
                }
            }
        }
    }
}

/** Prakiraan enam jam ke depan di lokasi site; peringatan petir tampil di atasnya. */
@Composable
private fun CuacaSite(c: Cuaca?, modifier: Modifier) {
    Column(modifier.fillMaxWidth()) {
        JudulBagian("Cuaca di site") {
            if (c != null) Text("${c.suhuC}°, ${ringkasCuaca(c)}", style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar)
        }
        if (c == null || c.perJam.isEmpty()) {
            Text("Prakiraan belum bisa dimuat.", style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar, modifier = Modifier.padding(top = 8.dp))
            return@Column
        }
        c.peringatanPetir?.let { Spacer(Modifier.height(12.dp)); Pesan(it, Nada.WASPADA) }
        Row(Modifier.fillMaxWidth().padding(top = 14.dp), horizontalArrangement = Arrangement.SpaceBetween) {
            c.perJam.take(6).forEach { j ->
                val basah = j.peluangHujan >= 50 || j.kode in 61..99
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Text(j.jam.replace(':', '.'), style = MaterialTheme.typography.labelSmall, color = Warna.TeksSamar)
                    Icon(ikonCuaca(j.kode), null, tint = if (j.kode >= 95) Warna.Waspada else if (basah) Warna.Biru else Warna.TeksRedup, modifier = Modifier.padding(vertical = 8.dp).size(24.dp))
                    Text("${j.peluangHujan}%", style = MaterialTheme.typography.labelSmall, fontWeight = if (basah) FontWeight.SemiBold else FontWeight.Medium, color = if (basah) Warna.Biru else Warna.TeksRedup)
                }
            }
        }
        Text("${saranCuaca(c)} Angka menunjukkan peluang hujan.", style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar, modifier = Modifier.padding(top = 12.dp))
    }
}

/**
 * Satu kalimat saran kerja dari prakiraan beberapa jam ke depan, diurutkan dari yang paling
 * berisiko: petir, hujan, panas, lalu cuaca aman.
 */
internal fun saranCuaca(c: Cuaca): String {
    val depan = c.perJam.take(8)
    val petir = depan.firstOrNull { it.kode >= 95 }
    val hujan = depan.firstOrNull { it.peluangHujan >= 50 || it.kode in 61..82 }
    return when {
        c.kode >= 95 -> "Petir sekarang. Hentikan kerja di switchyard dan area terbuka."
        petir != null -> "Potensi petir mulai ${petir.jam}. Selesaikan kerja di area terbuka sebelumnya."
        c.kode in 61..82 -> "Sedang hujan. Pakai jas hujan dan hati-hati di lantai licin."
        hujan != null -> "Hujan mulai ${hujan.jam}, siapkan jas hujan."
        c.suhuC >= 32 -> "Panas terik. Minum air tiap jam dan istirahat di tempat teduh."
        else -> "Cuaca aman untuk kerja lapangan."
    }
}

private fun ikonCuaca(kode: Int): ImageVector = when (kode) {
    0, 1 -> Icons.Outlined.WbSunny
    2, 3, 45, 48 -> Icons.Outlined.Cloud
    in 95..99 -> Icons.Outlined.Thunderstorm
    else -> Icons.Outlined.WaterDrop
}

// ============================================================================ Grid fitur

data class Fitur(val ikon: ImageVector, val judul: String, val keterangan: String, val rute: String, val penting: Boolean = false)

/** Empat ikon per baris tanpa kotak; titik jingga menandai yang perlu perhatian. */
@Composable
fun GridFitur(daftar: List<Fitur>, modifier: Modifier = Modifier, urutanAwal: Int = 0, judul: String? = null) {
    if (daftar.isEmpty()) return
    val nav = LocalNav.current
    Column(modifier.fillMaxWidth()) {
        if (judul != null) JudulBagian(judul)
        daftar.chunked(4).forEachIndexed { baris, empat ->
            Row(Modifier.fillMaxWidth().padding(top = 6.dp)) {
                empat.forEachIndexed { k, f ->
                    val sumber = remember { MutableInteractionSource() }
                    Column(
                        Modifier.weight(1f).muncul(urutanAwal + baris + k / 2)
                            .clickable(interactionSource = sumber, indication = null, role = Role.Button, onClickLabel = f.judul) { nav.buka(f.rute) }
                            .efekTekan(sumber, 0.92f).padding(vertical = 10.dp),
                        horizontalAlignment = Alignment.CenterHorizontally,
                    ) {
                        Box {
                            Icon(infoFitur(f.rute)?.ikon ?: f.ikon, null, tint = Warna.Biru, modifier = Modifier.ikonBersama(f.rute).size(28.dp))
                            if (f.penting) Box(Modifier.align(Alignment.TopEnd).offset(x = 5.dp, y = (-3).dp).size(8.dp).background(Color(0xFFF08A00), CircleShape))
                        }
                        Text(
                            f.judul, style = MaterialTheme.typography.labelSmall.copy(fontSize = 12.sp, lineHeight = 15.sp), color = Warna.Teks,
                            textAlign = TextAlign.Center, maxLines = 2, overflow = TextOverflow.Ellipsis, modifier = Modifier.padding(top = 8.dp, start = 2.dp, end = 2.dp),
                        )
                    }
                }
                repeat(4 - empat.size) { Spacer(Modifier.weight(1f)) }
            }
        }
    }
}

/** Baris fitur: ikon, judul, keterangan, panah. */
@Composable
fun DaftarFitur(daftar: List<Fitur>, urutanAwal: Int = 0) {
    val nav = LocalNav.current
    Column(Modifier.fillMaxWidth()) {
        daftar.forEachIndexed { i, f ->
            val sumber = remember { MutableInteractionSource() }
            Column(Modifier.muncul(urutanAwal + i).clickable(interactionSource = sumber, indication = SorotTekan, role = Role.Button) { nav.buka(f.rute) }) {
                Row(Modifier.fillMaxWidth().heightIn(min = 62.dp).padding(vertical = 11.dp), verticalAlignment = Alignment.CenterVertically) {
                    Icon(infoFitur(f.rute)?.ikon ?: f.ikon, null, tint = Warna.Biru, modifier = Modifier.ikonBersama(f.rute).size(24.dp))
                    Column(Modifier.weight(1f).padding(start = 14.dp, end = 8.dp)) {
                        Text(f.judul, style = MaterialTheme.typography.bodyLarge, fontWeight = FontWeight.Medium, color = Warna.Teks)
                        Text(f.keterangan, style = MaterialTheme.typography.bodySmall, color = if (f.penting) Warna.Waspada else Warna.TeksSamar)
                    }
                    Panah()
                }
                Pemisah()
            }
        }
    }
}

@Composable
private fun LayarTab(judul: String, subjudul: String? = null, isi: @Composable ColumnScope.() -> Unit) {
    LayarGulir(judul, kembali = null, subjudul = subjudul, aksi = { ChipAntrean(selalu = false) }, isi = isi)
}

// ============================================================================ Tab Lainnya: Semua fitur

@Composable
fun LayarLainnya() {
    val nav = LocalNav.current
    val b = beranda() ?: return
    val lead = b.profil.siteLead
    val peran = b.profil.peran
    val pimpin = lead || b.profil.hse
    val bisaBast = lead || "pm" in peran || "direktur" in peran
    val atasan = lead || listOf("pm", "direktur", "hr", "finance").any { it in peran }
    val belumDibaca = b.notifikasi.count { !it.dibaca }
    val bagian = listOf(
        "Kerja harian" to buildList {
            add(Fitur(Icons.Outlined.Fingerprint, "Absen", "Masuk, pulang, riwayat", "absen"))
            add(Fitur(Icons.AutoMirrored.Outlined.Assignment, "Laporan", "Progres dan foto", "laporan"))
            add(Fitur(Icons.AutoMirrored.Outlined.EventNote, "Pengajuan", "Izin, cuti, lembur, SPPD", "pengajuan"))
            add(Fitur(Icons.Outlined.CalendarMonth, "Jadwal", "Penugasan dan jam kerja", "jadwal"))
            add(Fitur(Icons.Outlined.Construction, "Temuan", "Punch list dan hambatan", "temuan"))
            add(Fitur(Icons.Outlined.ShoppingCart, "Minta barang", "Material dan alat untuk site", "permintaan"))
            add(Fitur(Icons.Outlined.Badge, "Kartu karyawan", "QR untuk gerbang site", "kartu"))
            add(Fitur(Icons.Outlined.Notifications, "Notifikasi", if (belumDibaca > 0) "$belumDibaca belum dibaca" else "Semua sudah dibaca", "notifikasi", belumDibaca > 0))
            add(Fitur(Icons.Outlined.Inventory2, "Antrean", "Data tersimpan di HP", "antrean"))
        },
        "Keselamatan" to buildList {
            add(Fitur(Icons.Outlined.HealthAndSafety, "Siap kerja", if (b.fitToWorkHariIni) "Fit to work sudah diisi" else "Fit to work hari ini", "fit", !b.fitToWorkHariIni && b.site != null))
            if (pimpin) add(Fitur(Icons.Outlined.RecordVoiceOver, "Toolbox", "TBM dan peserta", "tbm"))
            add(Fitur(Icons.Outlined.Lock, "Izin kerja", "Pasang dan cabut gembok", "izin_kerja"))
            add(Fitur(Icons.Outlined.Checklist, "Inspeksi", "Inspeksi, tamu, limbah B3", "inspeksi"))
            add(Fitur(Icons.Outlined.ReportProblem, "Insiden", "Kecelakaan, nyaris celaka", "insiden"))
            add(Fitur(Icons.Outlined.PowerOff, "Padam", if (b.padam.isNotEmpty()) "${b.padam.size} aktif, cek energize" else "Hitung mundur, cek energize", "padam", b.padam.isNotEmpty()))
            add(Fitur(Icons.Outlined.Bolt, "SOS", "Tahan 2 detik", "sos"))
        },
        "Uang dan gaji" to buildList {
            add(Fitur(Icons.Outlined.Payments, "Slip gaji", "Terkunci PIN", "slip"))
            add(Fitur(Icons.AutoMirrored.Outlined.ReceiptLong, "Reimburse", "Foto struk", "reimburse"))
            add(Fitur(Icons.Outlined.AccountBalanceWallet, "Kasbon", b.kasbonSaya.firstOrNull { it.status == "menunggu" }?.let { "Menunggu persetujuan" } ?: "Pinjaman potong gaji", "kasbon"))
            if (b.bisaAjukanDana) add(Fitur(Icons.Outlined.RequestQuote, "Dana site", b.danaSite.count { it.status == "menunggu" }.let { if (it > 0) "$it menunggu persetujuan" else "Ajukan dana untuk site" }, "dana"))
        },
        "Pengujian dan serah terima" to buildList {
            add(Fitur(Icons.Outlined.Science, "Form uji", "Hasil uji ber-QR", "uji"))
            add(Fitur(Icons.Outlined.QrCodeScanner, "Alat uji", "Pinjam dan kembalikan", "alat"))
            add(Fitur(Icons.Outlined.SolarPower, "Survei PLTS", "Atap dan beban listrik", "survei"))
            if (bisaBast) add(Fitur(Icons.Outlined.Handshake, "BAST", "Tanda tangan di lokasi", "bast"))
        },
        "Tim" to buildList {
            if (atasan) add(Fitur(Icons.Outlined.TaskAlt, "Persetujuan", if (b.persetujuan.isEmpty()) "Tidak ada yang menunggu" else "${b.persetujuan.size} menunggu", "persetujuan", b.persetujuan.isNotEmpty()))
            if (lead) add(Fitur(Icons.AutoMirrored.Outlined.FactCheck, "Periksa laporan", "${b.laporanTim.size} perlu dicek", "periksa", b.laporanTim.isNotEmpty()))
            if (lead) add(Fitur(Icons.Outlined.Groups, "Absen tim", "Saat sinyal lemah", "absen_tim"))
            if (atasan) add(Fitur(Icons.Outlined.Schedule, "Timesheet", "Tanda tangan pengawas", "timesheet"))
        },
        "Akun" to listOf(
            Fitur(Icons.Outlined.AccountCircle, "Akun", "Kartu identitas, PIN, HP", "akun"),
            Fitur(Icons.AutoMirrored.Outlined.HelpOutline, "Bantuan", "Pengumuman dan panduan", "bantuan"),
        ),
    )
    var cari by rememberSaveable { mutableStateOf("") }
    LayarTab("Semua fitur") {
        KolomCari(cari, { cari = it }, Modifier.muncul(0))
        val kunci = cari.trim().lowercase()
        if (kunci.isEmpty()) {
            bagian.forEachIndexed { i, (judul, isi) -> GridFitur(isi, urutanAwal = 1 + i, judul = judul) }
        } else {
            val hasil = bagian.flatMap { it.second }.filter {
                kunci in it.judul.lowercase() || kunci in it.keterangan.lowercase() || kunci in (infoFitur(it.rute)?.label?.lowercase() ?: "")
            }
            if (hasil.isEmpty()) Kosong("Tidak ada fitur \u201c${cari.trim()}\u201d", "Coba kata lain, misalnya gaji, izin, atau uji.")
            else DaftarFitur(hasil)
        }
        Text(
            "Keluar dari akun", style = MaterialTheme.typography.labelLarge, color = Warna.Bahaya,
            modifier = Modifier.align(Alignment.CenterHorizontally).padding(top = 12.dp).clip(RoundedCornerShape(8.dp)).clickable(role = Role.Button) { nav.buka("keluar") }.padding(12.dp),
        )
    }
}

/** Kolom cari abu dengan tombol hapus saat ada isi. */
@Composable
private fun KolomCari(nilai: String, ubah: (String) -> Unit, modifier: Modifier = Modifier) {
    Row(
        modifier.fillMaxWidth().heightIn(min = 48.dp).clip(SudutTombol).background(Warna.Isi).padding(start = 14.dp, end = 4.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Icon(Icons.Outlined.Search, null, tint = Warna.TeksSamar, modifier = Modifier.size(22.dp))
        Box(Modifier.weight(1f).padding(start = 10.dp)) {
            if (nilai.isEmpty()) Text("Cari fitur, misalnya kasbon", style = MaterialTheme.typography.bodyLarge, color = Warna.TeksSamar)
            androidx.compose.foundation.text.BasicTextField(
                nilai, ubah, singleLine = true, textStyle = MaterialTheme.typography.bodyLarge.copy(color = Warna.Teks),
                cursorBrush = androidx.compose.ui.graphics.SolidColor(Warna.Biru), modifier = Modifier.fillMaxWidth().semantics { contentDescription = "Cari fitur" },
            )
        }
        if (nilai.isNotEmpty()) IconButton(onClick = { ubah("") }) { Icon(Icons.Outlined.Cancel, "Hapus pencarian", tint = Warna.TeksSamar, modifier = Modifier.size(20.dp)) }
    }
}

// ============================================================================ Tab K3

@Composable
fun LayarTabK3() {
    val nav = LocalNav.current
    val b = beranda() ?: return
    val pimpin = b.profil.siteLead || b.profil.hse
    LayarTab("Keselamatan", b.site?.nama) {
        if (b.site != null) Column(Modifier.muncul(0), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            val siap = b.fitToWorkHariIni
            val dasar = if (siap) Warna.AmanMuda else Warna.WaspadaMuda
            val depan = if (siap) Warna.Aman else Warna.Waspada
            Row(Modifier.fillMaxWidth().clip(SudutTombol).background(dasar).padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
                Icon(if (siap) Icons.Outlined.VerifiedUser else Icons.Outlined.GppMaybe, null, tint = depan, modifier = Modifier.size(28.dp))
                Column(Modifier.padding(start = 14.dp)) {
                    Text(if (siap) "Siap kerja" else "Belum siap kerja", style = MaterialTheme.typography.titleMedium, color = Warna.Teks)
                    Text(if (siap) "Fit to work hari ini sudah diisi" else "Fit to work hari ini belum diisi", style = MaterialTheme.typography.bodyMedium, color = Warna.TeksRedup)
                }
            }
            if (!siap) TombolUtama("Isi fit to work", onClick = { nav.buka("fit") })
        }
        DaftarFitur(
            buildList {
                if (b.fitToWorkHariIni || b.site == null) add(Fitur(Icons.Outlined.HealthAndSafety, "Fit to work", "Kesiapan sebelum bekerja", "fit"))
                if (pimpin) add(Fitur(Icons.Outlined.RecordVoiceOver, "Toolbox meeting", b.tbmHariIni?.let { "Hari ini: ${it.topik}" } ?: "Belum tercatat hari ini", "tbm"))
                add(Fitur(Icons.Outlined.Lock, "Izin kerja dan LOTO", if (b.izinKerjaAktif.isEmpty()) "Tidak ada gembok terpasang" else "${b.izinKerjaAktif.size} gembok terpasang", "izin_kerja", b.izinKerjaAktif.isNotEmpty()))
                add(Fitur(Icons.Outlined.Checklist, "Inspeksi", "K3, tamu, limbah B3", "inspeksi"))
                add(Fitur(Icons.Outlined.ReportProblem, "Lapor insiden", "Kecelakaan dan nyaris celaka", "insiden"))
                add(Fitur(Icons.Outlined.PowerOff, "Jendela padam", if (b.padam.isEmpty()) "Cek dua orang sebelum energize" else "${b.padam.size} aktif, cek sebelum energize", "padam", b.padam.isNotEmpty()))
                add(Fitur(Icons.Outlined.Bolt, "Darurat SOS", "Tahan 2 detik untuk minta bantuan", "sos"))
            },
            urutanAwal = 1,
        )
    }
}

// ============================================================================ Tab Laporan

@Composable
fun LayarTabLaporan() {
    val nav = LocalNav.current
    val b = beranda() ?: return
    val lap = b.laporanHariIni
    val terakhir = b.laporanSaya.firstOrNull()
    LayarTab("Laporan", b.site?.nama) {
        Column(Modifier.muncul(0), verticalArrangement = Arrangement.spacedBy(16.dp)) {
            if (terakhir != null) {
                AngkaUtama("Progres terakhir", "${angkaBerjalan(terakhir.progresPersen)}%", progres = isiBerjalan(terakhir.progresPersen / 100f)) {
                    if (lap != null) LencanaStatus(lap.status) else if (b.site != null) Lencana("Hari ini belum dikirim", Nada.WASPADA)
                }
            }
            when {
                lap == null && b.site != null -> TombolUtama("Isi laporan hari ini", onClick = { nav.buka("laporan") })
                lap?.status == "dikembalikan" -> TombolUtama("Perbaiki laporan", onClick = { nav.buka("laporan/${lap.id}") })
            }
        }
        if (b.profil.siteLead && b.laporanTim.isNotEmpty()) DaftarFitur(listOf(Fitur(Icons.AutoMirrored.Outlined.FactCheck, "Periksa laporan tim", "${b.laporanTim.size} perlu dicek", "periksa", true)), urutanAwal = 1)
        JudulBagian("Riwayat")
        if (b.laporanSaya.isEmpty()) Text("Belum ada laporan. Laporan yang dikirim akan tampil di sini.", style = MaterialTheme.typography.bodyMedium, color = Warna.TeksRedup)
        Column(Modifier.muncul(2)) {
            b.laporanSaya.take(10).forEach { l ->
                BarisMenu(null, Waktu.tanggal(l.tanggal), "Progres ${l.progresPersen}%", onClick = if (l.status == "dikembalikan") ({ nav.buka("laporan/${l.id}") }) else null) { LencanaStatus(l.status) }
                Pemisah()
            }
        }
        JudulBagian("Lainnya")
        DaftarFitur(
            listOf(
                Fitur(Icons.Outlined.Construction, "Temuan", "Punch list dan hambatan", "temuan"),
                Fitur(Icons.Outlined.ShoppingCart, "Minta barang", "Material dan alat untuk site", "permintaan"),
                Fitur(Icons.Outlined.Science, "Form uji", "Hasil uji ber-QR", "uji"),
                Fitur(Icons.Outlined.Schedule, "Timesheet", "Tanda tangan pengawas", "timesheet"),
                Fitur(Icons.Outlined.SolarPower, "Survei PLTS", "Atap dan beban listrik", "survei"),
            ),
            urutanAwal = 3,
        )
    }
}
