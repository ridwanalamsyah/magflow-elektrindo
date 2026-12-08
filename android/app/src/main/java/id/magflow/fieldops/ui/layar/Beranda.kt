package id.magflow.fieldops.ui.layar

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.animateContentSize
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.animation.expandVertically
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.animation.scaleOut
import androidx.compose.animation.shrinkVertically
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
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
import androidx.compose.material.icons.outlined.AccountCircle
import androidx.compose.material.icons.outlined.Badge
import androidx.compose.material.icons.outlined.Bolt
import androidx.compose.material.icons.outlined.CalendarMonth
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.ChevronRight
import androidx.compose.material.icons.outlined.Checklist
import androidx.compose.material.icons.outlined.Cloud
import androidx.compose.material.icons.outlined.Construction
import androidx.compose.material.icons.outlined.ExpandMore
import androidx.compose.material.icons.outlined.Fingerprint
import androidx.compose.material.icons.outlined.Grain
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
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.material3.ripple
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
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import id.magflow.fieldops.R
import id.magflow.fieldops.data.Beranda
import id.magflow.fieldops.data.Cuaca
import id.magflow.fieldops.data.Salat
import id.magflow.fieldops.ui.LocalNav
import id.magflow.fieldops.ui.LocalWadah
import id.magflow.fieldops.ui.beranda
import id.magflow.fieldops.ui.komponen.BilahProgres
import id.magflow.fieldops.ui.komponen.ChipSinkron
import id.magflow.fieldops.ui.komponen.JudulBagian
import id.magflow.fieldops.ui.komponen.JudulBesar
import id.magflow.fieldops.ui.komponen.Kartu
import id.magflow.fieldops.ui.komponen.KepalaLayar
import id.magflow.fieldops.ui.komponen.LencanaStatus
import id.magflow.fieldops.ui.komponen.Pemisah
import id.magflow.fieldops.ui.komponen.PetaTim
import id.magflow.fieldops.ui.komponen.SudutKartu
import id.magflow.fieldops.ui.komponen.TombolUtama
import id.magflow.fieldops.ui.komponen.UbinIkon
import id.magflow.fieldops.ui.tema.Gerak
import id.magflow.fieldops.ui.tema.LocalGerakDikurangi
import id.magflow.fieldops.ui.tema.LocalMulaiLayar
import id.magflow.fieldops.ui.tema.TeksGulir
import id.magflow.fieldops.ui.tema.Warna
import id.magflow.fieldops.ui.tema.angkaBerjalan
import id.magflow.fieldops.ui.tema.efekTekan
import id.magflow.fieldops.ui.tema.muncul
import id.magflow.fieldops.ui.tema.rememberMulaiLayar
import id.magflow.fieldops.util.Waktu
import kotlinx.coroutines.delay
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
    val cakupan = rememberCoroutineScope()
    val sekarang = jamServer()
    val mulai = rememberMulaiLayar()

    CompositionLocalProvider(LocalMulaiLayar provides mulai) {
        Column(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background)) {
            KepalaMerek(b)
            PullToRefreshBox(isRefreshing = muat.memuat, onRefresh = { cakupan.launch { w.repo.segarkan() } }, modifier = Modifier.weight(1f)) {
                LazyColumn(
                    Modifier.fillMaxSize(),
                    contentPadding = PaddingValues(start = 16.dp, end = 16.dp, top = 12.dp, bottom = 28.dp),
                    verticalArrangement = Arrangement.spacedBy(14.dp),
                ) {
                    item { PanelJam(b, sekarang, Modifier.muncul(0)) }
                    item {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            ChipAntrean(selalu = false)
                            Spacer(Modifier.weight(1f))
                            if (muat.galat != null) Text("Data ${Waktu.relatif(muat.terakhir)}", style = MaterialTheme.typography.labelSmall, color = Warna.TeksSamar)
                        }
                    }
                    b.cuaca?.peringatanPetir?.let { p -> item { KartuPetir(p, b.cuaca, Modifier.muncul(1)) } }
                    item { KartuSite(b, Modifier.muncul(2)) }
                    item { AksiCepat(b, Modifier.muncul(3)) }
                    if (b.site != null && b.tim.isNotEmpty()) item { KartuDiSite(b, Modifier.muncul(4)) }
                    item { PerluDikerjakan(b, Modifier.muncul(5)) }
                    item { AngkaBulan(b, Modifier.muncul(6)) }
                }
            }
        }
    }
}

/** Kepala beranda sesuai desain: logo + nama perusahaan, lonceng kabar, dan SOS bergaris merah. */
@Composable
private fun KepalaMerek(b: Beranda) {
    val nav = LocalNav.current
    val belum = b.notifikasi.count { !it.dibaca }
    Row(
        Modifier.fillMaxWidth().background(Color.White).statusBarsPadding().heightIn(min = 60.dp).padding(start = 16.dp, end = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Image(painterResource(R.drawable.logo_magflow), contentDescription = null, modifier = Modifier.width(34.dp).height(22.dp))
        Text(
            "PT. Magflow\nElektrindo Persada",
            style = MaterialTheme.typography.labelMedium.copy(lineHeight = 14.sp),
            color = Warna.Biru, fontWeight = FontWeight.SemiBold,
            modifier = Modifier.padding(start = 8.dp).weight(1f),
        )
        IconButton(onClick = { nav.buka("notifikasi") }, modifier = Modifier.semantics { contentDescription = if (belum > 0) "Kabar, $belum belum dibaca" else "Kabar" }) {
            Box {
                Icon(Icons.Outlined.Notifications, null, tint = Warna.Navy)
                val titik by animateFloatAsState(if (belum > 0) 1f else 0f, if (belum > 0) Gerak.pegasLentur() else tween(Gerak.CEPAT), label = "titikKabar")
                Box(
                    Modifier.align(Alignment.TopEnd).offset(x = 2.dp, y = (-2).dp).size(9.dp).graphicsLayer { scaleX = titik; scaleY = titik; alpha = titik.coerceIn(0f, 1f) }
                        .clip(CircleShape).background(Warna.Bahaya).border(1.5.dp, Color.White, CircleShape),
                )
            }
        }
        val sumber = remember { MutableInteractionSource() }
        Box(
            Modifier.efekTekan(sumber).clip(RoundedCornerShape(10.dp)).border(1.5.dp, Warna.Bahaya, RoundedCornerShape(10.dp))
                .clickable(interactionSource = sumber, indication = ripple(color = Warna.Bahaya)) { nav.buka("sos") }
                .heightIn(min = 40.dp).padding(horizontal = 14.dp).semantics { contentDescription = "Darurat SOS" },
            contentAlignment = Alignment.Center,
        ) { Text("SOS", color = Warna.Bahaya, style = MaterialTheme.typography.labelLarge) }
    }
}

/** Jam server besar (digit bergulir per menit), cuaca, nama, dan sisa shift. */
@Composable
private fun PanelJam(b: Beranda, sekarang: Long, modifier: Modifier) {
    val site = b.site
    val zona = site?.zonaWaktu
    val kini = Instant.ofEpochMilli(sekarang).atZone(Waktu.zona(zona)).toLocalTime()
    Column(modifier.fillMaxWidth()) {
        Text(Waktu.hariIni(sekarang, zona), style = MaterialTheme.typography.labelMedium, color = Warna.TeksSamar)
        Row(verticalAlignment = Alignment.Bottom) {
            Box(Modifier.semantics(mergeDescendants = true) { contentDescription = "Jam server ${Waktu.jamMs(sekarang, zona)}" }) {
                TeksGulir(
                    Waktu.jamMs(sekarang, zona),
                    MaterialTheme.typography.displaySmall.copy(fontSize = 52.sp, lineHeight = 56.sp, letterSpacing = (-1.5).sp),
                    Warna.Teks,
                )
            }
            Spacer(Modifier.weight(1f))
            b.cuaca?.let { c ->
                Column(horizontalAlignment = Alignment.End, modifier = Modifier.padding(bottom = 6.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(ikonCuaca(c.kode), null, tint = Warna.TeksRedup, modifier = Modifier.size(22.dp))
                        Text("${c.suhuC}°", style = MaterialTheme.typography.headlineSmall, color = Warna.Teks, modifier = Modifier.padding(start = 6.dp))
                    }
                    Text(c.kondisi, style = MaterialTheme.typography.labelSmall, color = Warna.TeksSamar)
                }
            }
        }
        Text(
            if (site != null) "${b.profil.nama}, shift ${site.shift} di ${site.nama.substringAfterLast(' ')}" else b.profil.nama,
            style = MaterialTheme.typography.titleMedium, color = Warna.Teks, maxLines = 1, overflow = TextOverflow.Ellipsis,
            modifier = Modifier.padding(top = 2.dp),
        )
        if (site != null) {
            val masuk = runCatching { LocalTime.parse(site.jamMasuk) }.getOrNull()
            val pulang = runCatching { LocalTime.parse(site.jamPulang) }.getOrNull()
            if (masuk != null && pulang != null && pulang.isAfter(masuk)) {
                val total = java.time.Duration.between(masuk, pulang).toMinutes().toFloat()
                val lewat = java.time.Duration.between(masuk, kini).toMinutes().toFloat()
                val sisa = java.time.Duration.between(kini, pulang).toMinutes()
                Spacer(Modifier.height(10.dp))
                BilahProgres((lewat / total).coerceIn(0f, 1f), tinggi = 3.dp)
                Row(Modifier.fillMaxWidth().padding(top = 6.dp), verticalAlignment = Alignment.Top) {
                    Text(
                        when {
                            kini.isBefore(masuk) -> "Shift ${site.jamMasuk.replace(':', '.')} sampai ${site.jamPulang.replace(':', '.')}, mulai ${durasi(java.time.Duration.between(kini, masuk).toMinutes())} lagi"
                            sisa > 0 -> "Shift ${site.jamMasuk.replace(':', '.')} sampai ${site.jamPulang.replace(':', '.')}, sisa ${durasi(sisa)}"
                            else -> "Shift hari ini sudah selesai"
                        },
                        style = MaterialTheme.typography.labelSmall, color = Warna.TeksRedup, modifier = Modifier.weight(1f),
                    )
                    salatBerikut(b.salat, kini)?.let { (n, j) ->
                        Text("$n $j", style = MaterialTheme.typography.labelSmall, color = Warna.TeksRedup, modifier = Modifier.padding(start = 12.dp))
                    }
                }
            }
        }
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

/** Peringatan petir: ringkas, bisa dibuka untuk melihat cuaca per jam. Ikon berkedip pelan sekali saat tampil. */
@Composable
private fun KartuPetir(pesan: String, cuaca: Cuaca, modifier: Modifier) {
    var buka by rememberSaveable { mutableStateOf(false) }
    val putar by animateFloatAsState(if (buka) 180f else 0f, tween(Gerak.SEDANG, easing = Gerak.Standar), label = "chevron")
    val dikurangi = LocalGerakDikurangi.current
    val kedip = remember { Animatable(if (dikurangi) 1f else 0.3f) }
    LaunchedEffect(Unit) { if (!dikurangi) repeat(2) { kedip.animateTo(1f, tween(260)); kedip.animateTo(0.35f, tween(260)) }; kedip.animateTo(1f, tween(200)) }
    Column(
        modifier.fillMaxWidth().clip(SudutKartu).background(Color.White).border(1.dp, Warna.Garis, SudutKartu)
            .clickable(role = Role.Button, onClickLabel = if (buka) "Tutup cuaca per jam" else "Lihat cuaca per jam") { buka = !buka }
            .padding(14.dp).animateContentSize(tween(Gerak.SEDANG, easing = Gerak.Standar)),
    ) {
        Row(verticalAlignment = Alignment.Top) {
            Icon(Icons.Outlined.Bolt, null, tint = Warna.Waspada.copy(alpha = kedip.value), modifier = Modifier.size(20.dp))
            Text(pesan, style = MaterialTheme.typography.bodyMedium, color = Warna.Teks, fontWeight = FontWeight.Medium, modifier = Modifier.weight(1f).padding(horizontal = 10.dp))
            Icon(Icons.Outlined.ExpandMore, null, tint = Warna.TeksSamar, modifier = Modifier.rotate(putar))
        }
        if (buka && cuaca.perJam.isNotEmpty()) {
            Row(Modifier.fillMaxWidth().padding(top = 12.dp), horizontalArrangement = Arrangement.SpaceBetween) {
                cuaca.perJam.take(6).forEachIndexed { i, j ->
                    Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.muncul(i)) {
                        Text(j.jam, style = MaterialTheme.typography.labelSmall, color = Warna.TeksSamar)
                        Icon(ikonCuaca(j.kode), null, tint = if (j.kode >= 95) Warna.Bahaya else Warna.TeksRedup, modifier = Modifier.padding(vertical = 4.dp).size(18.dp))
                        Text("${j.peluangHujan}%", style = MaterialTheme.typography.labelSmall, color = Warna.TeksRedup)
                    }
                }
            }
        }
    }
}

/** Kartu biru lokasi kerja dengan motif 31° dan tombol absen putih. */
@Composable
private fun KartuSite(b: Beranda, modifier: Modifier) {
    val nav = LocalNav.current
    val site = b.site
    val zona = site?.zonaWaktu
    val masuk = b.absenHariIni.masuk
    val pulang = b.absenHariIni.pulang
    val dikurangi = LocalGerakDikurangi.current
    val sapu = remember { Animatable(if (dikurangi) 1f else 0f) }
    LaunchedEffect(Unit) { sapu.animateTo(1f, tween(700, delayMillis = 120, easing = Gerak.Masuk)) }
    Box(modifier.fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(Warna.Biru)) {
        Canvas(Modifier.matchParentSize()) {
            // Tiga pita 31° di sisi kanan, masuk menyapu dari kanan saat beranda dibuka.
            val miring = size.height * 0.6f
            val geser = (1f - sapu.value) * size.width * 0.4f
            for (i in 0 until 3) {
                val x = size.width * 0.58f + i * 46.dp.toPx() + geser
                val p = Path().apply {
                    moveTo(x + miring, 0f); lineTo(x + miring + 26.dp.toPx(), 0f)
                    lineTo(x + 26.dp.toPx(), size.height); lineTo(x, size.height); close()
                }
                drawPath(p, Color.White.copy(alpha = 0.07f * sapu.value))
            }
        }
        Column(Modifier.padding(16.dp)) {
            Text("Lokasi kerja hari ini", style = MaterialTheme.typography.labelSmall, color = Color.White.copy(alpha = 0.75f))
            Text(site?.nama ?: "Belum ditugaskan ke site", style = MaterialTheme.typography.titleLarge, color = Color.White, maxLines = 1, overflow = TextOverflow.Ellipsis)
            Text(
                listOfNotNull(site?.projectKode, site?.let { "shift ${it.shift} ${it.jamMasuk.replace(':', '.')} sampai ${it.jamPulang.replace(':', '.')}" })
                    .joinToString(", ").ifEmpty { "Hubungi site lead atau HR untuk penugasan." },
                style = MaterialTheme.typography.labelSmall, color = Color.White.copy(alpha = 0.75f),
            )
            if (site != null) {
                Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.padding(top = 10.dp)) {
                    TitikHidup(if (b.absenHariIni.statusMasuk == "menunggu") Color(0xFFFFC56B) else if (masuk != null && pulang == null) Color(0xFF4ADE80) else Color.White.copy(alpha = 0.6f), denyut = masuk != null && pulang == null)
                    Text(
                        when {
                            pulang != null -> "Masuk ${Waktu.jam(masuk, zona)}, pulang ${Waktu.jam(pulang, zona)}"
                            b.absenHariIni.statusMasuk == "menunggu" -> "Masuk ${Waktu.jam(masuk, zona)}, di luar area, menunggu site lead"
                            masuk != null -> "Masuk ${Waktu.jam(masuk, zona)}, sedang bekerja"
                            else -> "Belum absen. Absen dalam radius ${site.radiusM} m dari titik pusat"
                        },
                        style = MaterialTheme.typography.labelMedium, color = Color.White, modifier = Modifier.padding(start = 8.dp),
                    )
                }
                Spacer(Modifier.height(14.dp))
                val sumber = remember { MutableInteractionSource() }
                val selesai = pulang != null
                Box(
                    Modifier.fillMaxWidth().efekTekan(sumber).clip(RoundedCornerShape(10.dp))
                        .background(if (selesai) Color.White.copy(alpha = 0.16f) else Color.White)
                        .then(if (selesai) Modifier else Modifier.clickable(interactionSource = sumber, indication = ripple(color = Warna.Biru)) { nav.buka("absen") })
                        .heightIn(min = 48.dp),
                    contentAlignment = Alignment.Center,
                ) {
                    Text(
                        when { selesai -> "Absen hari ini lengkap"; masuk == null -> "Absen masuk"; else -> "Absen pulang" },
                        style = MaterialTheme.typography.labelLarge, color = if (selesai) Color.White else Warna.Biru,
                    )
                }
            }
        }
    }
}

/** Titik status; berdenyut pelan bila sedang aktif (gerak dikurangi → diam). */
@Composable
fun TitikHidup(warna: Color, denyut: Boolean) {
    val dikurangi = LocalGerakDikurangi.current
    Box(Modifier.size(14.dp), contentAlignment = Alignment.Center) {
        if (denyut && !dikurangi) {
            val t = rememberInfiniteTransition(label = "denyut")
            val s by t.animateFloat(0.6f, 1.6f, infiniteRepeatable(tween(1400, easing = Gerak.Standar), RepeatMode.Restart), label = "s")
            Box(Modifier.size(8.dp).graphicsLayer { scaleX = s; scaleY = s }.clip(CircleShape).background(warna.copy(alpha = (1.6f - s) / 1.4f * 0.6f)))
        }
        Box(Modifier.size(8.dp).clip(CircleShape).background(warna))
    }
}

private data class Aksi(val ikon: ImageVector, val label: String, val rute: String)

@Composable
private fun AksiCepat(b: Beranda, modifier: Modifier) {
    val nav = LocalNav.current
    val pimpin = b.profil.hse || b.profil.siteLead
    val daftar = listOf(
        Aksi(Icons.AutoMirrored.Outlined.Assignment, "Laporan", "laporan"),
        if (pimpin) Aksi(Icons.Outlined.RecordVoiceOver, "TBM", "tbm") else Aksi(Icons.Outlined.HealthAndSafety, "Siap kerja", "fit"),
        Aksi(Icons.AutoMirrored.Outlined.ReceiptLong, "Reimburse", "reimburse"),
        Aksi(Icons.AutoMirrored.Outlined.EventNote, "Pengajuan", "pengajuan"),
    )
    Row(modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
        daftar.forEach { a ->
            val sumber = remember { MutableInteractionSource() }
            Column(
                Modifier.weight(1f).efekTekan(sumber, 0.92f).clip(RoundedCornerShape(12.dp))
                    .clickable(interactionSource = sumber, indication = null, role = Role.Button) { nav.buka(a.rute) }.padding(vertical = 4.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                Box(
                    Modifier.size(52.dp).clip(RoundedCornerShape(14.dp)).background(Color.White).border(1.dp, Warna.Garis, RoundedCornerShape(14.dp)),
                    contentAlignment = Alignment.Center,
                ) { Icon(a.ikon, null, tint = Warna.Biru, modifier = Modifier.size(22.dp)) }
                Text(a.label, style = MaterialTheme.typography.labelSmall, color = Warna.Teks, modifier = Modifier.padding(top = 6.dp))
            }
        }
    }
}

@Composable
private fun KartuDiSite(b: Beranda, modifier: Modifier) {
    val nav = LocalNav.current
    val site = b.site ?: return
    val sudah = b.tim.count { it.jamMasuk != null }
    val n = angkaBerjalan(sudah)
    val belum = b.tim.filter { it.jamMasuk == null }.map { it.nama.substringBefore(' ') }
    Kartu(modifier, padding = 14.dp) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text("Di site hari ini", style = MaterialTheme.typography.titleSmall, color = Warna.Teks, modifier = Modifier.weight(1f).semantics { heading() })
            Text("$n", style = MaterialTheme.typography.titleSmall, color = Warna.Biru)
            Text(" dari ${b.tim.size} sudah absen", style = MaterialTheme.typography.labelMedium, color = Warna.TeksRedup)
        }
        PetaTim(site, b.tim)
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text(
                if (belum.isEmpty()) "Semua anggota tim sudah absen." else "Belum absen: ${belum.take(4).joinToString(", ")}${if (belum.size > 4) " +${belum.size - 4}" else ""}.",
                style = MaterialTheme.typography.bodySmall, color = Warna.TeksRedup, modifier = Modifier.weight(1f),
            )
            if (b.profil.siteLead) {
                Text(
                    "Daftar hadir", style = MaterialTheme.typography.labelMedium, color = Warna.Biru,
                    modifier = Modifier.clip(RoundedCornerShape(6.dp)).clickable(role = Role.Button) { nav.buka("absen_tim") }.padding(8.dp),
                )
            }
        }
    }
}

private data class Tugas(val judul: String, val keterangan: String, val selesai: Boolean, val rute: String?, val mendesak: Boolean = false)

private fun daftarTugas(b: Beranda): List<Tugas> {
    val site = b.site
    val pimpin = b.profil.hse || b.profil.siteLead
    return buildList {
        b.laporanDikembalikan.firstOrNull()?.let { add(Tugas("Perbaiki laporan ${Waktu.tanggal(it.tanggal)}", it.alasan ?: "Dikembalikan site lead", false, "laporan/${it.id}", true)) }
        if (b.persetujuan.isNotEmpty()) add(Tugas("Persetujuan", "${b.persetujuan.size} menunggu keputusanmu", false, "persetujuan", true))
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
        b.alat.filter { it.dipegangSaya }.forEach { add(Tugas("Kembalikan ${it.nama}", if (it.kalibrasiLewat) "Kalibrasi lewat, kembalikan hari ini" else "Atas namamu, ${it.kode}", false, "alat", it.kalibrasiLewat)) }
        b.temuan.filter { it.status != "selesai" }.take(3).forEach { add(Tugas("${it.nomor} ${it.judul}", "Batas ${Waktu.tanggal(it.batasWaktu)}, ${it.penanggungJawab}", false, "temuan")) }
        b.slip.firstOrNull()?.bulan?.let { add(Tugas("Slip gaji ${Waktu.bulan(it)} terbit", "Ketuk untuk melihat", false, "slip")) }
    }
}

@Composable
private fun PerluDikerjakan(b: Beranda, modifier: Modifier) {
    val nav = LocalNav.current
    val semua = daftarTugas(b)
    val terbuka = semua.filter { !it.selesai }
    val selesai = semua.count { it.selesai }
    Column(modifier.fillMaxWidth()) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text("Perlu kamu kerjakan", style = MaterialTheme.typography.titleSmall, color = Warna.Teks, modifier = Modifier.weight(1f).semantics { heading() })
            if (semua.isNotEmpty()) Text("$selesai dari ${semua.size} selesai", style = MaterialTheme.typography.labelSmall, color = Warna.TeksSamar)
        }
        Spacer(Modifier.height(8.dp))
        Column(Modifier.fillMaxWidth().clip(SudutKartu).background(Color.White).border(1.dp, Warna.Garis, SudutKartu).animateContentSize(tween(Gerak.SEDANG))) {
            if (terbuka.isEmpty()) {
                Row(Modifier.padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
                    Icon(Icons.Outlined.CheckCircle, null, tint = Warna.Aman)
                    Text("Semua tugas hari ini selesai.", style = MaterialTheme.typography.bodyMedium, color = Warna.Teks, modifier = Modifier.padding(start = 10.dp))
                }
            }
            terbuka.forEachIndexed { i, t ->
                if (i > 0) Pemisah()
                Row(
                    Modifier.fillMaxWidth().heightIn(min = 56.dp)
                        .then(if (t.rute != null) Modifier.clickable { nav.buka(t.rute) } else Modifier)
                        .padding(horizontal = 14.dp, vertical = 10.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Column(Modifier.weight(1f)) {
                        Text(t.judul, style = MaterialTheme.typography.bodyMedium, fontWeight = FontWeight.Medium, color = Warna.Teks, maxLines = 1, overflow = TextOverflow.Ellipsis)
                        Text(t.keterangan, style = MaterialTheme.typography.labelSmall, color = if (t.mendesak) Warna.Waspada else Warna.TeksSamar, maxLines = 1, overflow = TextOverflow.Ellipsis)
                    }
                    if (t.rute != null) Icon(Icons.Outlined.ChevronRight, null, tint = Warna.TeksSamar)
                }
            }
        }
    }
}

@Composable
private fun AngkaBulan(b: Beranda, modifier: Modifier) {
    val r = b.ringkasanBulan
    val bulan = Waktu.bulan(b.waktuServer).substringBefore(' ')
    Row(modifier.fillMaxWidth().height(IntrinsicSize.Min).padding(vertical = 4.dp)) {
        SelAngka(angkaBerjalan(r.hariMasuk).toString(), "hari masuk\n$bulan", Modifier.weight(1f))
        Box(Modifier.fillMaxHeight().width(1.dp).background(Warna.Garis))
        val lembur = angkaBerjalan((r.lemburJam * 10).toInt())
        SelAngka(if (lembur % 10 == 0) "${lembur / 10} jam" else "${lembur / 10},${lembur % 10} jam", "lembur\n$bulan", Modifier.weight(1f).padding(start = 14.dp))
        Box(Modifier.fillMaxHeight().width(1.dp).background(Warna.Garis))
        SelAngka("${angkaBerjalan(r.sisaCuti)} hari", "sisa cuti", Modifier.weight(1f).padding(start = 14.dp))
    }
}

@Composable
private fun SelAngka(nilai: String, label: String, modifier: Modifier) {
    Column(modifier) {
        Text(nilai, style = MaterialTheme.typography.headlineSmall, color = Warna.Teks)
        Text(label, style = MaterialTheme.typography.labelSmall, color = Warna.TeksSamar)
    }
}

private fun ikonCuaca(kode: Int): ImageVector = when (kode) {
    0, 1 -> Icons.Outlined.WbSunny
    2, 3, 45, 48 -> Icons.Outlined.Cloud
    in 95..99 -> Icons.Outlined.Thunderstorm
    else -> Icons.Outlined.Grain
}

// ============================================================================ Grid fitur

data class Fitur(val ikon: ImageVector, val judul: String, val keterangan: String, val rute: String, val penting: Boolean = false)

/** Grid 2 kolom ubin fitur; tiap ubin mengecil saat ditekan dan muncul beruntun. */
@Composable
fun GridFitur(daftar: List<Fitur>, urutanAwal: Int = 0) {
    val nav = LocalNav.current
    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
        daftar.chunked(2).forEachIndexed { baris, pasang ->
            Row(Modifier.fillMaxWidth().height(IntrinsicSize.Min), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                pasang.forEach { f ->
                    val sumber = remember { MutableInteractionSource() }
                    Column(
                        Modifier.weight(1f).fillMaxHeight().muncul(urutanAwal + baris).efekTekan(sumber, 0.96f)
                            .clip(RoundedCornerShape(14.dp)).background(Color.White).border(1.dp, Warna.Garis, RoundedCornerShape(14.dp))
                            .clickable(interactionSource = sumber, indication = ripple(color = Warna.Biru), role = Role.Button) { nav.buka(f.rute) }
                            .padding(12.dp),
                    ) {
                        UbinIkon(f.ikon, 32.dp)
                        Spacer(Modifier.height(14.dp))
                        Text(f.judul, style = MaterialTheme.typography.labelLarge, color = Warna.Teks, maxLines = 1, overflow = TextOverflow.Ellipsis)
                        Text(f.keterangan, style = MaterialTheme.typography.labelSmall, color = if (f.penting) Warna.Waspada else Warna.TeksSamar, maxLines = 2, overflow = TextOverflow.Ellipsis)
                    }
                }
                if (pasang.size == 1) Spacer(Modifier.weight(1f))
            }
        }
    }
}

@Composable
private fun LayarTab(judul: String, isi: @Composable ColumnScope.() -> Unit) {
    val mulai = rememberMulaiLayar()
    CompositionLocalProvider(LocalMulaiLayar provides mulai) {
        Column(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background)) {
            KepalaLayar(judul, kembali = null, aksi = { ChipAntrean(selalu = false) })
            LazyColumn(
                Modifier.weight(1f).fillMaxWidth(),
                contentPadding = PaddingValues(start = 16.dp, end = 16.dp, top = 12.dp, bottom = 28.dp),
            ) { item { Column(verticalArrangement = Arrangement.spacedBy(12.dp), content = isi) } }
        }
    }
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
    LayarTab("Semua fitur") {
        JudulBagian("Kerja harian")
        GridFitur(
            buildList {
                add(Fitur(Icons.Outlined.Fingerprint, "Absen", "Masuk, pulang, riwayat", "absen"))
                add(Fitur(Icons.AutoMirrored.Outlined.Assignment, "Laporan harian", "Progres dan foto", "laporan"))
                if (pimpin) add(Fitur(Icons.Outlined.RecordVoiceOver, "Toolbox meeting", "TBM dan peserta", "tbm"))
                add(Fitur(Icons.AutoMirrored.Outlined.ReceiptLong, "Reimburse", "Foto struk", "reimburse"))
                add(Fitur(Icons.AutoMirrored.Outlined.EventNote, "Pengajuan", "Izin, cuti, lembur, SPPD", "pengajuan"))
                add(Fitur(Icons.Outlined.CalendarMonth, "Jadwal shift", "Penugasan dan jam kerja", "jadwal"))
                add(Fitur(Icons.Outlined.HealthAndSafety, "Siap kerja", if (b.fitToWorkHariIni) "Fit to work sudah diisi" else "Fit to work hari ini", "fit", !b.fitToWorkHariIni))
                add(Fitur(Icons.Outlined.ReportProblem, "Lapor insiden", "Kecelakaan, nyaris celaka", "insiden"))
                add(Fitur(Icons.Outlined.Notifications, "Notifikasi", if (belumDibaca > 0) "$belumDibaca belum dibaca" else "Semua sudah dibaca", "notifikasi", belumDibaca > 0))
                add(Fitur(Icons.Outlined.AccountCircle, "Akun", "Kartu identitas, PIN, HP", "akun"))
                add(Fitur(Icons.Outlined.Payments, "Slip gaji", "Terkunci PIN", "slip"))
                add(Fitur(Icons.Outlined.Badge, "Kartu karyawan", "QR untuk gerbang site", "kartu"))
                add(Fitur(Icons.Outlined.Inventory2, "Antrean kiriman", "Data tersimpan di HP", "antrean"))
                add(Fitur(Icons.AutoMirrored.Outlined.HelpOutline, "Bantuan", "Pengumuman dan panduan", "bantuan"))
            },
        )
        JudulBagian("Pengujian dan serah terima")
        GridFitur(
            buildList {
                add(Fitur(Icons.Outlined.PowerOff, "Jendela padam", if (b.padam.isNotEmpty()) "${b.padam.size} aktif, cek energize" else "Hitung mundur, cek energize", "padam", b.padam.isNotEmpty()))
                add(Fitur(Icons.Outlined.QrCodeScanner, "Alat uji", "Pinjam dan kembalikan", "alat"))
                add(Fitur(Icons.Outlined.Science, "Form uji", "Hasil uji ber-QR", "uji"))
                add(Fitur(Icons.Outlined.SolarPower, "Survei PLTS", "Atap dan beban listrik", "survei"))
                if (bisaBast) add(Fitur(Icons.Outlined.Handshake, "Tanda tangan BAST", "Di lokasi bersama klien", "bast"))
                add(Fitur(Icons.Outlined.Construction, "Temuan", "Punch list dan hambatan", "temuan"))
            },
            urutanAwal = 2,
        )
        if (atasan) {
            JudulBagian("Untuk site lead dan PM")
            GridFitur(
                buildList {
                    if (lead) add(Fitur(Icons.AutoMirrored.Outlined.FactCheck, "Periksa laporan", "${b.laporanTim.size} perlu dicek hari ini", "periksa", b.laporanTim.isNotEmpty()))
                    add(Fitur(Icons.Outlined.Schedule, "Timesheet klien", "Tanda tangan pengawas", "timesheet"))
                    if (lead) add(Fitur(Icons.Outlined.Groups, "Absen tim", "Saat sinyal lemah, mobilisasi", "absen_tim"))
                    add(Fitur(Icons.Outlined.TaskAlt, "Persetujuan", if (b.persetujuan.isEmpty()) "Tidak ada yang menunggu" else "${b.persetujuan.size} menunggu, geser untuk putuskan", "persetujuan", b.persetujuan.isNotEmpty()))
                },
                urutanAwal = 4,
            )
        }
        Text(
            "Keluar dari akun", style = MaterialTheme.typography.labelLarge, color = Warna.Bahaya,
            modifier = Modifier.align(Alignment.CenterHorizontally).clip(RoundedCornerShape(8.dp)).clickable(role = Role.Button) { nav.buka("keluar") }.padding(12.dp),
        )
    }
}

// ============================================================================ Tab K3

@Composable
fun LayarTabK3() {
    val nav = LocalNav.current
    val b = beranda() ?: return
    val pimpin = b.profil.siteLead || b.profil.hse
    LayarTab("K3") {
        JudulBesar("Keselamatan kerja", b.site?.let { "Hari ini di ${it.nama}" })
        Kartu(Modifier.muncul(1)) {
            Text("Siap kerja hari ini", style = MaterialTheme.typography.titleSmall, color = Warna.Teks)
            BarisCek("Fit to work", if (b.fitToWorkHariIni) "Sudah diisi" else "Belum diisi", b.fitToWorkHariIni)
            BarisCek("Toolbox meeting", b.tbmHariIni?.topik ?: "Belum tercatat", b.tbmHariIni != null)
            BarisCek("Izin kerja aktif", if (b.izinKerjaAktif.isEmpty()) "Tidak ada gembok terpasang" else "${b.izinKerjaAktif.size} gembok terpasang", b.izinKerjaAktif.isEmpty())
            if (!b.fitToWorkHariIni) TombolUtama("Isi fit to work", onClick = { nav.buka("fit") })
        }
        GridFitur(
            buildList {
                add(Fitur(Icons.Outlined.HealthAndSafety, "Fit to work", "Kesiapan sebelum bekerja", "fit"))
                if (pimpin) add(Fitur(Icons.Outlined.RecordVoiceOver, "Toolbox meeting", "Peserta, PTW, LOTO", "tbm"))
                add(Fitur(Icons.Outlined.Lock, "Izin kerja dan LOTO", "Pasang dan cabut gembok", "izin_kerja"))
                add(Fitur(Icons.Outlined.Checklist, "Inspeksi K3", "Inspeksi, tamu, limbah B3", "inspeksi"))
                add(Fitur(Icons.Outlined.ReportProblem, "Lapor insiden", "Kecelakaan, nyaris celaka", "insiden"))
                add(Fitur(Icons.Outlined.PowerOff, "Jendela padam", "Cek dua orang sebelum energize", "padam", b.padam.isNotEmpty()))
                add(Fitur(Icons.Outlined.Bolt, "Darurat SOS", "Tahan 2 detik", "sos"))
            },
            urutanAwal = 2,
        )
    }
}

@Composable
private fun BarisCek(judul: String, ket: String, ok: Boolean) {
    Row(Modifier.fillMaxWidth().padding(vertical = 2.dp), verticalAlignment = Alignment.CenterVertically) {
        Box(
            Modifier.size(22.dp).clip(CircleShape).background(if (ok) Warna.AmanMuda else Warna.WaspadaMuda),
            contentAlignment = Alignment.Center,
        ) { Icon(if (ok) Icons.Outlined.CheckCircle else Icons.Outlined.Schedule, null, tint = if (ok) Warna.Aman else Warna.Waspada, modifier = Modifier.size(15.dp)) }
        Column(Modifier.padding(start = 10.dp)) {
            Text(judul, style = MaterialTheme.typography.bodyMedium, color = Warna.Teks)
            Text(ket, style = MaterialTheme.typography.labelSmall, color = Warna.TeksSamar, maxLines = 1, overflow = TextOverflow.Ellipsis)
        }
    }
}

// ============================================================================ Tab Laporan

@Composable
fun LayarTabLaporan() {
    val nav = LocalNav.current
    val b = beranda() ?: return
    val lap = b.laporanHariIni
    val terakhir = b.laporanSaya.firstOrNull()
    LayarTab("Laporan") {
        JudulBesar("Laporan harian", b.site?.let { "${it.nama}, batas ${it.jamPulang.replace(':', '.')}" })
        Kartu(Modifier.muncul(1)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text("Hari ini", style = MaterialTheme.typography.titleSmall, color = Warna.Teks, modifier = Modifier.weight(1f))
                if (lap != null) LencanaStatus(lap.status) else Text("Belum dikirim", style = MaterialTheme.typography.labelSmall, color = Warna.Waspada)
            }
            if (terakhir != null) {
                Row(verticalAlignment = Alignment.Bottom) {
                    Text("${angkaBerjalan(terakhir.progresPersen)}%", style = MaterialTheme.typography.headlineSmall, color = Warna.Biru)
                    Text("  progres terakhir, ${Waktu.tanggal(terakhir.tanggal)}", style = MaterialTheme.typography.labelSmall, color = Warna.TeksSamar, modifier = Modifier.padding(bottom = 4.dp))
                }
                BilahProgres(terakhir.progresPersen / 100f)
            }
            when {
                lap == null && b.site != null -> TombolUtama("Isi laporan hari ini", onClick = { nav.buka("laporan") })
                lap?.status == "dikembalikan" -> TombolUtama("Perbaiki laporan", onClick = { nav.buka("laporan/${lap.id}") })
                else -> Unit
            }
        }
        if (b.profil.siteLead && b.laporanTim.isNotEmpty()) {
            Kartu(Modifier.muncul(2), onClick = { nav.buka("periksa") }) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    UbinIkon(Icons.AutoMirrored.Outlined.FactCheck)
                    Column(Modifier.weight(1f).padding(start = 12.dp)) {
                        Text("Periksa laporan tim", style = MaterialTheme.typography.titleSmall, color = Warna.Teks)
                        Text("${b.laporanTim.size} perlu kamu cek", style = MaterialTheme.typography.labelSmall, color = Warna.Waspada)
                    }
                    Icon(Icons.Outlined.ChevronRight, null, tint = Warna.TeksSamar)
                }
            }
        }
        if (b.laporanSaya.isNotEmpty()) {
            JudulBagian("Riwayat")
            Column(Modifier.fillMaxWidth().muncul(3).clip(SudutKartu).background(Color.White).border(1.dp, Warna.Garis, SudutKartu)) {
                b.laporanSaya.take(10).forEachIndexed { i, l ->
                    if (i > 0) Pemisah()
                    Row(
                        Modifier.fillMaxWidth().heightIn(min = 56.dp)
                            .then(if (l.status == "dikembalikan") Modifier.clickable { nav.buka("laporan/${l.id}") } else Modifier)
                            .padding(horizontal = 14.dp, vertical = 10.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Column(Modifier.weight(1f)) {
                            Text(Waktu.tanggal(l.tanggal), style = MaterialTheme.typography.bodyMedium, color = Warna.Teks)
                            Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.padding(top = 4.dp)) {
                                BilahProgres(l.progresPersen / 100f, Modifier.width(90.dp), tinggi = 3.dp)
                                Text("${l.progresPersen}%", style = MaterialTheme.typography.labelSmall, color = Warna.TeksSamar, modifier = Modifier.padding(start = 8.dp))
                            }
                        }
                        LencanaStatus(l.status)
                    }
                }
            }
        }
        JudulBagian("Lainnya")
        GridFitur(
            listOf(
                Fitur(Icons.Outlined.Construction, "Temuan", "Punch list dan hambatan", "temuan"),
                Fitur(Icons.Outlined.Science, "Form uji", "Hasil uji ber-QR", "uji"),
                Fitur(Icons.Outlined.Schedule, "Timesheet", "Tanda tangan pengawas", "timesheet"),
                Fitur(Icons.Outlined.SolarPower, "Survei PLTS", "Atap dan beban listrik", "survei"),
            ),
            urutanAwal = 4,
        )
    }
}
