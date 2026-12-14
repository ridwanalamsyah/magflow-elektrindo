package id.magflow.fieldops.ui.layar

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.material.icons.outlined.Search
import androidx.compose.material.icons.outlined.Cancel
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
import id.magflow.fieldops.ui.komponen.LayarGulir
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
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.ui.input.pointer.PointerEventPass
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.spring
import androidx.compose.ui.graphics.Brush
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material.icons.outlined.TaskAlt
import androidx.compose.material.icons.outlined.FactCheck
import androidx.compose.material.icons.outlined.Handyman
import androidx.compose.material.icons.outlined.Payments
import androidx.compose.material.icons.outlined.EventAvailable
import androidx.compose.material.icons.outlined.BeachAccess
import id.magflow.fieldops.ui.komponen.TombolBulat
import id.magflow.fieldops.ui.komponen.Lencana
import id.magflow.fieldops.ui.komponen.Nada
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.runtime.derivedStateOf
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.draw.drawBehind
import id.magflow.fieldops.ui.tema.SorotTekan
import id.magflow.fieldops.ui.tema.isiBerjalan
import id.magflow.fieldops.ui.tema.IkonFitur
import id.magflow.fieldops.ui.komponen.Kosong
import id.magflow.fieldops.ui.tema.Kategori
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
    val cakupan = rememberCoroutineScope()
    val sekarang = jamServer()
    val mulai = rememberMulaiLayar()
    val daftar = rememberLazyListState()

    CompositionLocalProvider(LocalMulaiLayar provides mulai) {
        Column(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background)) {
            KepalaSapa(b, sekarang, bergulir = daftar.canScrollBackward)
            PullToRefreshBox(isRefreshing = muat.memuat, onRefresh = { cakupan.launch { w.repo.segarkan() } }, modifier = Modifier.weight(1f)) {
                LazyColumn(
                    Modifier.fillMaxSize(),
                    state = daftar,
                    contentPadding = PaddingValues(start = 18.dp, end = 18.dp, top = 6.dp, bottom = 24.dp + id.magflow.fieldops.ui.tema.ruangBawah()),
                    verticalArrangement = Arrangement.spacedBy(16.dp),
                ) {
                    item { KartuKerja(b, sekarang, Modifier.muncul(0)) }
                    item { AksiCepat(b, Modifier.muncul(1)) }
                    item(key = "antrean") {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            ChipAntrean(selalu = false)
                            Spacer(Modifier.weight(1f))
                            if (muat.galat != null) Text("Data ${Waktu.relatif(muat.terakhir)}", style = MaterialTheme.typography.labelSmall, color = Warna.TeksSamar)
                        }
                    }
                    b.cuaca?.peringatanPetir?.let { p -> item { KartuPetir(p, b.cuaca, Modifier.muncul(2)) } }
                    item { PerluDikerjakan(b, Modifier.muncul(3)) }
                    if (b.site != null && b.tim.isNotEmpty()) item { KartuDiSite(b, Modifier.muncul(4)) }
                    item { AngkaBulan(b, Modifier.muncul(5)) }
                }
            }
        }
    }
}

private fun salam(jam: Int) = when (jam) { in 4..10 -> "Selamat pagi"; in 11..14 -> "Selamat siang"; in 15..17 -> "Selamat sore"; else -> "Selamat malam" }

/** Kepala beranda: inisial, salam sesuai jam, nama; kabar dan SOS di kanan. Garis tipis muncul saat digulir. */
@Composable
private fun KepalaSapa(b: Beranda, sekarang: Long, bergulir: Boolean) {
    val nav = LocalNav.current
    val belum = b.notifikasi.count { !it.dibaca }
    val kini = Instant.ofEpochMilli(sekarang).atZone(Waktu.zona(b.site?.zonaWaktu)).toLocalTime()
    val garis by animateFloatAsState(if (bergulir) 1f else 0f, tween(Gerak.SEDANG), label = "garisBeranda")
    val latar = MaterialTheme.colorScheme.background
    Row(
        Modifier.fillMaxWidth()
            .drawBehind {
                drawRect(androidx.compose.ui.graphics.lerp(latar, Color.White, garis))
                drawLine(Warna.Garis.copy(alpha = garis), Offset(0f, size.height), Offset(size.width, size.height), 1.dp.toPx())
            }
            .statusBarsPadding().heightIn(min = 64.dp).padding(start = 18.dp, end = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        val inisial = b.profil.nama.split(' ').filter { it.isNotBlank() }.take(2).joinToString("") { it.first().uppercase() }
        Box(Modifier.size(40.dp).clip(CircleShape).background(Warna.Navy), contentAlignment = Alignment.Center) {
            Text(inisial, style = MaterialTheme.typography.labelLarge, color = Color.White)
        }
        Column(Modifier.weight(1f).padding(start = 10.dp)) {
            Text(salam(kini.hour), style = MaterialTheme.typography.labelSmall, color = Warna.TeksSamar)
            Text(b.profil.nama, style = MaterialTheme.typography.titleMedium, color = Warna.Teks, maxLines = 1, overflow = TextOverflow.Ellipsis)
        }
        TombolBulat(Icons.Outlined.Notifications, if (belum > 0) "Kabar, $belum belum dibaca" else "Kabar", { nav.buka("notifikasi") }) {
            val titik by animateFloatAsState(if (belum > 0) 1f else 0f, if (belum > 0) Gerak.pegasLentur() else tween(Gerak.CEPAT), label = "titikKabar")
            Box(
                Modifier.offset(x = 8.dp, y = (-8).dp).size(9.dp).graphicsLayer { scaleX = titik; scaleY = titik; alpha = titik.coerceIn(0f, 1f) }
                    .clip(CircleShape).background(Warna.Bahaya).border(1.5.dp, Color.White, CircleShape),
            )
        }
        Spacer(Modifier.width(4.dp))
        val sumber = remember { MutableInteractionSource() }
        Box(
            Modifier.efekTekan(sumber, 0.92f).clip(RoundedCornerShape(50)).background(Warna.Bahaya)
                .clickable(interactionSource = sumber, indication = SorotTekan) { nav.buka("sos") }
                .heightIn(min = 36.dp).padding(horizontal = 14.dp).semantics { contentDescription = "Darurat SOS" },
            contentAlignment = Alignment.Center,
        ) { Text("SOS", color = Color.White, style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.SemiBold) }
    }
}

/**
 * Kartu kerja hari ini: tanggal, jam server bergulir, lokasi, sisa shift, status, dan tombol absen.
 * Kartu miring mengikuti jari dan kilau ikut bergerak; dilepas, kembali dengan pegas.
 */
@Composable
private fun KartuKerja(b: Beranda, sekarang: Long, modifier: Modifier) {
    val nav = LocalNav.current
    val site = b.site
    val zona = site?.zonaWaktu
    val kini = Instant.ofEpochMilli(sekarang).atZone(Waktu.zona(zona)).toLocalTime()
    val masuk = b.absenHariIni.masuk
    val pulang = b.absenHariIni.pulang
    val dikurangi = LocalGerakDikurangi.current

    var jariX by remember { mutableStateOf(0.5f) }
    var jariY by remember { mutableStateOf(0.5f) }
    var ditekan by remember { mutableStateOf(false) }
    val rx by animateFloatAsState(if (ditekan) (0.5f - jariY) * 9f else 0f, if (ditekan) spring(stiffness = Spring.StiffnessMedium) else Gerak.pegasLentur(), label = "miringX")
    val ry by animateFloatAsState(if (ditekan) (jariX - 0.5f) * 11f else 0f, if (ditekan) spring(stiffness = Spring.StiffnessMedium) else Gerak.pegasLentur(), label = "miringY")
    val kilau by animateFloatAsState(if (ditekan) 1f else 0f, tween(Gerak.SEDANG), label = "kilau")
    val sapu = remember { Animatable(if (dikurangi) 1f else 0f) }
    LaunchedEffect(Unit) { sapu.animateTo(1f, tween(700, delayMillis = 120, easing = Gerak.Masuk)) }

    Box(
        modifier.fillMaxWidth()
            .graphicsLayer { rotationX = rx; rotationY = ry; cameraDistance = 14f * density }
            .then(
                if (dikurangi) Modifier else Modifier.pointerInput(Unit) {
                    awaitEachGesture {
                        val turun = awaitFirstDown(requireUnconsumed = false)
                        ditekan = true
                        jariX = turun.position.x / size.width; jariY = turun.position.y / size.height
                        while (true) {
                            val e = awaitPointerEvent(PointerEventPass.Initial)
                            val c = e.changes.firstOrNull { it.id == turun.id } ?: break
                            if (!c.pressed) break
                            jariX = (c.position.x / size.width).coerceIn(0f, 1f); jariY = (c.position.y / size.height).coerceIn(0f, 1f)
                        }
                        ditekan = false
                    }
                },
            )
            .clip(RoundedCornerShape(18.dp)).background(Brush.linearGradient(listOf(Warna.Biru, Color(0xFF0F3A7D)))),
    ) {
        Canvas(Modifier.matchParentSize()) {
            // Tiga pita 31° menyapu masuk dari kanan.
            val miring = size.height * 0.6f
            val geser = (1f - sapu.value) * size.width * 0.4f
            for (i in 0 until 3) {
                val x = size.width * 0.6f + i * 44.dp.toPx() + geser
                val p = Path().apply {
                    moveTo(x + miring, 0f); lineTo(x + miring + 24.dp.toPx(), 0f)
                    lineTo(x + 24.dp.toPx(), size.height); lineTo(x, size.height); close()
                }
                drawPath(p, Color.White.copy(alpha = 0.06f * sapu.value))
            }
            // Kilau mengikuti jari.
            if (kilau > 0f) {
                val cx = size.width * jariX
                drawRect(
                    Brush.linearGradient(
                        listOf(Color.Transparent, Color.White.copy(alpha = 0.16f * kilau), Color.Transparent),
                        start = Offset(cx - size.width * 0.35f, 0f), end = Offset(cx + size.width * 0.35f, size.height),
                    ),
                )
            }
        }
        Column(Modifier.padding(18.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(Waktu.hariIni(sekarang, zona), style = MaterialTheme.typography.labelMedium, color = Color.White.copy(alpha = 0.8f), modifier = Modifier.weight(1f))
                b.cuaca?.let { c ->
                    Icon(ikonCuaca(c.kode), null, tint = Color.White.copy(alpha = 0.85f), modifier = Modifier.size(16.dp))
                    Text("${c.suhuC}° ${c.kondisi}", style = MaterialTheme.typography.labelMedium, color = Color.White.copy(alpha = 0.85f), modifier = Modifier.padding(start = 4.dp))
                }
            }
            Box(Modifier.padding(top = 2.dp).semantics(mergeDescendants = true) { contentDescription = "Jam server ${Waktu.jamMs(sekarang, zona)}" }) {
                TeksGulir(
                    Waktu.jamMs(sekarang, zona),
                    MaterialTheme.typography.displaySmall.copy(fontSize = 48.sp, lineHeight = 54.sp, letterSpacing = (-1.5).sp),
                    Color.White,
                )
            }
            Text(site?.nama ?: "Belum ditugaskan ke site", style = MaterialTheme.typography.titleMedium, color = Color.White, maxLines = 1, overflow = TextOverflow.Ellipsis)
            Text(
                listOfNotNull(site?.projectKode, site?.let { "shift ${it.shift} ${it.jamMasuk.replace(':', '.')} sampai ${it.jamPulang.replace(':', '.')}" })
                    .joinToString(", ").ifEmpty { "Hubungi site lead atau HR untuk penugasan." },
                style = MaterialTheme.typography.labelSmall, color = Color.White.copy(alpha = 0.75f),
            )
            if (site != null) {
                val jMasuk = runCatching { LocalTime.parse(site.jamMasuk) }.getOrNull()
                val jPulang = runCatching { LocalTime.parse(site.jamPulang) }.getOrNull()
                if (jMasuk != null && jPulang != null && jPulang.isAfter(jMasuk)) {
                    val total = java.time.Duration.between(jMasuk, jPulang).toMinutes().toFloat()
                    val lewat = java.time.Duration.between(jMasuk, kini).toMinutes().toFloat()
                    val sisa = java.time.Duration.between(kini, jPulang).toMinutes()
                    Spacer(Modifier.height(12.dp))
                    BilahProgres(isiBerjalan((lewat / total).coerceIn(0f, 1f), 900), warna = Color.White, latar = Color.White.copy(alpha = 0.2f), tinggi = 4.dp)
                    Row(Modifier.fillMaxWidth().padding(top = 6.dp)) {
                        Text(
                            when {
                                kini.isBefore(jMasuk) -> "Mulai ${durasi(java.time.Duration.between(kini, jMasuk).toMinutes())} lagi"
                                sisa > 0 -> "Sisa ${durasi(sisa)}"
                                masuk != null && pulang == null -> "Lewat jam pulang ${durasi(-sisa)}, jangan lupa absen pulang"
                                else -> "Shift hari ini sudah selesai"
                            },
                            style = MaterialTheme.typography.labelSmall, color = Color.White.copy(alpha = 0.8f), modifier = Modifier.weight(1f),
                        )
                        salatBerikut(b.salat, kini)?.let { (n, j) -> Text("$n $j", style = MaterialTheme.typography.labelSmall, color = Color.White.copy(alpha = 0.8f)) }
                    }
                }
                Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.padding(top = 12.dp)) {
                    TitikHidup(if (b.absenHariIni.statusMasuk == "menunggu") Color(0xFFFFC56B) else if (masuk != null && pulang == null) Color(0xFF4ADE80) else Color.White.copy(alpha = 0.6f), denyut = masuk != null && pulang == null)
                    Text(
                        when {
                            pulang != null -> "Masuk ${Waktu.jam(masuk, zona)}, pulang ${Waktu.jam(pulang, zona)}"
                            b.absenHariIni.statusMasuk == "menunggu" -> "Masuk ${Waktu.jam(masuk, zona)}, di luar area, menunggu site lead"
                            masuk != null -> "Masuk ${Waktu.jam(masuk, zona)}, sedang bekerja"
                            else -> "Belum absen. Radius ${site.radiusM} m dari titik pusat"
                        },
                        style = MaterialTheme.typography.labelMedium, color = Color.White, modifier = Modifier.padding(start = 8.dp),
                    )
                }
                Spacer(Modifier.height(14.dp))
                val sumber = remember { MutableInteractionSource() }
                val selesai = pulang != null
                Box(
                    Modifier.fillMaxWidth().efekTekan(sumber).clip(RoundedCornerShape(12.dp))
                        .background(if (selesai) Color.White.copy(alpha = 0.16f) else Color.White)
                        .then(if (selesai) Modifier else Modifier.clickable(interactionSource = sumber, indication = SorotTekan) { nav.buka("absen") })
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
        modifier.fillMaxWidth().clip(SudutKartu).background(Warna.WaspadaMuda)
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
        daftar.forEachIndexed { i, a ->
            val sumber = remember { MutableInteractionSource() }
            val info = infoFitur(a.rute)
            Column(
                Modifier.weight(1f).muncul(2 + i).clip(RoundedCornerShape(12.dp))
                    .clickable(interactionSource = sumber, indication = null, role = Role.Button) { nav.buka(a.rute) }.padding(vertical = 4.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                Box(Modifier.efekTekan(sumber, 0.86f)) {
                    if (info != null) IkonFitur(info.ikon, info.kategori, Modifier.ikonBersama(a.rute), ukuran = 54.dp)
                    else IkonFitur(a.ikon, Kategori.INFO, ukuran = 54.dp)
                }
                Text(a.label, style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.Medium, color = Warna.Teks, modifier = Modifier.padding(top = 8.dp))
            }
        }
    }
}

/** Ringkas: cincin kehadiran yang terisi, jumlah, dan siapa yang belum. Peta lengkap ada di Daftar hadir. */
@Composable
private fun KartuDiSite(b: Beranda, modifier: Modifier) {
    val nav = LocalNav.current
    b.site ?: return
    val sudah = b.tim.count { it.jamMasuk != null }
    val n = angkaBerjalan(sudah)
    val isi = isiBerjalan(if (b.tim.isEmpty()) 0f else sudah / b.tim.size.toFloat(), 900)
    val belum = b.tim.filter { it.jamMasuk == null }.map { it.nama.substringBefore(' ') }
    Column(modifier.fillMaxWidth()) {
        JudulBagian("Tim di site")
        Spacer(Modifier.height(8.dp))
        Kartu(onClick = if (b.profil.siteLead) ({ nav.buka("absen_tim") }) else null) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(Modifier.size(48.dp), contentAlignment = Alignment.Center) {
                    Canvas(Modifier.matchParentSize()) {
                        val tebal = 5.dp.toPx()
                        val ukuran = androidx.compose.ui.geometry.Size(size.width - tebal, size.height - tebal)
                        val awal = Offset(tebal / 2, tebal / 2)
                        drawArc(Warna.Garis, 0f, 360f, false, awal, ukuran, style = Stroke(tebal))
                        drawArc(Warna.Aman, -90f, 360f * isi, false, awal, ukuran, style = Stroke(tebal, cap = StrokeCap.Round))
                    }
                    Text("$n", style = MaterialTheme.typography.titleSmall, color = Warna.Teks)
                }
                Column(Modifier.weight(1f).padding(start = 14.dp)) {
                    Text("$n dari ${b.tim.size} sudah absen", style = MaterialTheme.typography.bodyMedium, fontWeight = FontWeight.Medium, color = Warna.Teks)
                    Text(
                        if (belum.isEmpty()) "Semua anggota tim sudah absen" else "Belum: ${belum.take(3).joinToString(", ")}${if (belum.size > 3) " +${belum.size - 3}" else ""}",
                        style = MaterialTheme.typography.labelMedium, color = Warna.TeksSamar, maxLines = 1, overflow = TextOverflow.Ellipsis,
                    )
                }
                if (b.profil.siteLead) Icon(Icons.Outlined.ChevronRight, null, tint = Color(0xFFC7C7CC))
            }
        }
    }
}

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

/** Daftar tugas berkelompok gaya iOS; tiga teratas tampil, sisanya dibuka dengan "Lihat semua". */
@Composable
private fun PerluDikerjakan(b: Beranda, modifier: Modifier) {
    val nav = LocalNav.current
    val semua = daftarTugas(b)
    // Yang mendesak naik ke atas supaya terlihat di tiga baris pertama.
    val terbuka = semua.filter { !it.selesai }.sortedByDescending { it.mendesak }
    val selesai = semua.count { it.selesai }
    var semuaTampil by rememberSaveable { mutableStateOf(false) }
    val tampil = if (semuaTampil) terbuka else terbuka.take(3)
    Column(modifier.fillMaxWidth()) {
        JudulBagian("Perlu kamu kerjakan") {
            if (semua.isNotEmpty()) Text("$selesai dari ${semua.size} selesai", style = MaterialTheme.typography.labelMedium, color = Warna.TeksSamar)
        }
        Spacer(Modifier.height(8.dp))
        Column(Modifier.fillMaxWidth().clip(SudutKartu).background(Color.White).animateContentSize(tween(Gerak.LAMBAT, easing = Gerak.Ios))) {
            if (terbuka.isEmpty()) {
                Row(Modifier.padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
                    Icon(Icons.Outlined.CheckCircle, null, tint = Warna.Aman)
                    Text("Semua tugas hari ini selesai.", style = MaterialTheme.typography.bodyMedium, color = Warna.Teks, modifier = Modifier.padding(start = 10.dp))
                }
            }
            tampil.forEachIndexed { i, t ->
                if (i > 0) HorizontalDivider(Modifier.padding(start = 64.dp), thickness = 0.5.dp, color = Warna.Garis)
                Row(
                    Modifier.fillMaxWidth().muncul(4 + i).heightIn(min = 62.dp)
                        .then(if (t.rute != null) Modifier.clickable { nav.buka(t.rute) } else Modifier)
                        .padding(horizontal = 14.dp, vertical = 10.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    val info = infoFitur(t.rute)
                    if (info != null) IkonFitur(info.ikon, info.kategori, ukuran = 36.dp, bayangan = false)
                    else IkonFitur(ikonTugas(t), if (t.judul.startsWith("Toolbox")) Kategori.K3 else Kategori.SERAH, ukuran = 36.dp, bayangan = false, redup = !t.selesai && t.rute == null)
                    Column(Modifier.weight(1f).padding(start = 12.dp)) {
                        Text(t.judul, style = MaterialTheme.typography.bodyMedium, fontWeight = FontWeight.Medium, color = Warna.Teks, maxLines = 1, overflow = TextOverflow.Ellipsis)
                        Text(t.keterangan, style = MaterialTheme.typography.labelSmall, color = Warna.TeksSamar, maxLines = 1, overflow = TextOverflow.Ellipsis)
                    }
                    if (t.mendesak) Lencana("Hari ini", Nada.WASPADA)
                    if (t.rute != null) Icon(Icons.Outlined.ChevronRight, null, tint = Color(0xFFB4B4BB), modifier = Modifier.padding(start = 4.dp).size(20.dp))
                }
            }
            if (terbuka.size > 3) {
                Pemisah()
                Text(
                    if (semuaTampil) "Tampilkan lebih sedikit" else "Lihat semua (${terbuka.size})",
                    style = MaterialTheme.typography.bodyMedium, color = Warna.Biru,
                    modifier = Modifier.fillMaxWidth().clickable(role = Role.Button) { semuaTampil = !semuaTampil }.padding(horizontal = 16.dp, vertical = 16.dp),
                )
            }
        }
    }
}

@Composable
private fun AngkaBulan(b: Beranda, modifier: Modifier) {
    val r = b.ringkasanBulan
    val bulan = Waktu.bulan(b.waktuServer).substringBefore(' ')
    Column(modifier.fillMaxWidth()) {
        JudulBagian("Bulan $bulan")
        Spacer(Modifier.height(8.dp))
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            UbinAngka(Icons.Outlined.EventAvailable, Kategori.HADIR, "Hari masuk", angkaBerjalan(r.hariMasuk).toString(), Modifier.weight(1f))
            val lembur = angkaBerjalan((r.lemburJam * 10).toInt())
            UbinAngka(Icons.Outlined.Schedule, Kategori.UANG, "Lembur", if (lembur % 10 == 0) "${lembur / 10} jam" else "${lembur / 10},${lembur % 10} jam", Modifier.weight(1f))
            UbinAngka(Icons.Outlined.BeachAccess, Kategori.SERAH, "Sisa cuti", "${angkaBerjalan(r.sisaCuti)} hari", Modifier.weight(1f))
        }
    }
}

@Composable
private fun UbinAngka(ikon: ImageVector, kategori: Kategori, label: String, nilai: String, modifier: Modifier) {
    Column(
        modifier.clip(SudutKartu)
            .background(Color.White)
            .background(Brush.verticalGradient(listOf(kategori.terang.copy(alpha = 0.12f), Color.Transparent))).padding(12.dp),
    ) {
        Box(Modifier.size(30.dp).clip(RoundedCornerShape(9.dp)).background(kategori.terang.copy(alpha = 0.16f)), contentAlignment = Alignment.Center) {
            Icon(ikon, null, tint = kategori.gelap, modifier = Modifier.size(17.dp))
        }
        Text(label, style = MaterialTheme.typography.labelSmall, color = Warna.TeksSamar, modifier = Modifier.padding(top = 10.dp))
        Text(nilai, style = MaterialTheme.typography.titleMedium, color = Warna.Teks)
    }
}

@Composable
private fun SelAngka(nilai: String, label: String, modifier: Modifier) {
    Column(modifier) {
        Text(nilai, style = MaterialTheme.typography.titleLarge, color = Warna.Teks)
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

/**
 * Grid fitur gaya super-app: 4 kolom ikon berwarna per kategori dengan label di bawahnya,
 * dikemas dalam satu panel putih per bagian. Titik oranye menandai fitur yang perlu perhatian.
 * Ikon terbang ke kepala layar tujuan saat diketuk (elemen bersama).
 */
@Composable
fun GridFitur(daftar: List<Fitur>, urutanAwal: Int = 0, judul: String? = null) {
    if (daftar.isEmpty()) return
    val nav = LocalNav.current
    Column(Modifier.fillMaxWidth().muncul(urutanAwal).clip(SudutKartu).background(Color.White).padding(top = if (judul != null) 14.dp else 6.dp, bottom = 6.dp)) {
        if (judul != null) Text(judul, style = MaterialTheme.typography.titleSmall, color = Warna.Teks, modifier = Modifier.padding(horizontal = 16.dp).semantics { heading() })
        daftar.chunked(4).forEachIndexed { baris, empat ->
            Row(Modifier.fillMaxWidth().padding(horizontal = 6.dp, vertical = 4.dp)) {
                empat.forEachIndexed { k, f ->
                    val sumber = remember { MutableInteractionSource() }
                    val info = infoFitur(f.rute)
                    Column(
                        Modifier.weight(1f).muncul(urutanAwal + baris + k / 2).clip(RoundedCornerShape(14.dp))
                            .clickable(interactionSource = sumber, indication = null, role = Role.Button, onClickLabel = f.judul) { nav.buka(f.rute) }
                            .padding(vertical = 8.dp),
                        horizontalAlignment = Alignment.CenterHorizontally,
                    ) {
                        Box(Modifier.efekTekan(sumber, 0.86f)) {
                            if (info != null) IkonFitur(info.ikon, info.kategori, Modifier.ikonBersama(f.rute), ukuran = 48.dp)
                            else IkonFitur(f.ikon, Kategori.INFO, ukuran = 48.dp)
                            if (f.penting) TitikLencana(Modifier.align(Alignment.TopEnd).offset(x = 4.dp, y = (-4).dp))
                        }
                        Text(
                            f.judul, style = MaterialTheme.typography.labelSmall.copy(fontSize = 11.5.sp, lineHeight = 14.sp), color = Warna.Teks,
                            textAlign = TextAlign.Center, maxLines = 2, overflow = TextOverflow.Ellipsis,
                            modifier = Modifier.padding(top = 8.dp, start = 2.dp, end = 2.dp),
                        )
                    }
                }
                repeat(4 - empat.size) { Spacer(Modifier.weight(1f)) }
            }
        }
    }
}

/** Titik merah-oranye berdenyut halus di pojok ikon. */
@Composable
private fun TitikLencana(modifier: Modifier) {
    val dikurangi = LocalGerakDikurangi.current
    val s = if (dikurangi) 1f else {
        val t = rememberInfiniteTransition(label = "lencana")
        t.animateFloat(0.85f, 1.1f, infiniteRepeatable(tween(900, easing = Gerak.Standar), RepeatMode.Reverse), label = "s").value
    }
    Box(modifier.size(14.dp).graphicsLayer { scaleX = s; scaleY = s }.clip(CircleShape).background(Color.White).padding(2.dp).clip(CircleShape).background(Color(0xFFF97316)))
}

/** Daftar fitur berkelompok: ikon berwarna, judul, keterangan, panah. Untuk tab K3 dan Laporan. */
@Composable
fun DaftarFitur(daftar: List<Fitur>, urutanAwal: Int = 0) {
    val nav = LocalNav.current
    Column(Modifier.fillMaxWidth().muncul(urutanAwal).clip(SudutKartu).background(Color.White)) {
        daftar.forEachIndexed { i, f ->
            if (i > 0) HorizontalDivider(Modifier.padding(start = 66.dp), thickness = 0.5.dp, color = Warna.Garis)
            val sumber = remember { MutableInteractionSource() }
            val info = infoFitur(f.rute)
            Row(
                Modifier.fillMaxWidth().muncul(urutanAwal + 1 + i).heightIn(min = 64.dp)
                    .clickable(interactionSource = sumber, indication = id.magflow.fieldops.ui.tema.SorotTekan, role = Role.Button) { nav.buka(f.rute) }
                    .padding(horizontal = 14.dp, vertical = 10.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Box(Modifier.efekTekan(sumber, 0.88f)) {
                    if (info != null) IkonFitur(info.ikon, info.kategori, Modifier.ikonBersama(f.rute), ukuran = 38.dp)
                    else IkonFitur(f.ikon, Kategori.INFO, ukuran = 38.dp)
                }
                Column(Modifier.weight(1f).padding(start = 14.dp)) {
                    Text(f.judul, style = MaterialTheme.typography.bodyMedium, fontWeight = FontWeight.SemiBold, color = Warna.Teks, maxLines = 1, overflow = TextOverflow.Ellipsis)
                    Text(f.keterangan, style = MaterialTheme.typography.labelSmall, color = if (f.penting) Warna.Waspada else Warna.TeksSamar, maxLines = 1, overflow = TextOverflow.Ellipsis)
                }
                if (f.penting) TitikLencana(Modifier.padding(end = 6.dp))
                Icon(Icons.Outlined.ChevronRight, null, tint = Color(0xFFC7C7CC), modifier = Modifier.size(20.dp))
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
            modifier = Modifier.align(Alignment.CenterHorizontally).clip(RoundedCornerShape(8.dp)).clickable(role = Role.Button) { nav.buka("keluar") }.padding(12.dp),
        )
    }
}

/** Kolom cari berbentuk pil abu, dengan tombol hapus yang muncul saat ada isi. */
@Composable
private fun KolomCari(nilai: String, ubah: (String) -> Unit, modifier: Modifier = Modifier) {
    Row(
        modifier.fillMaxWidth().height(46.dp).clip(RoundedCornerShape(14.dp)).background(Color(0xFFE9EDF3)).padding(horizontal = 14.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Icon(Icons.Outlined.Search, null, tint = Warna.TeksSamar, modifier = Modifier.size(20.dp))
        Box(Modifier.weight(1f).padding(start = 10.dp)) {
            if (nilai.isEmpty()) Text("Cari fitur, mis. kasbon", style = MaterialTheme.typography.bodyMedium, color = Warna.TeksSamar)
            androidx.compose.foundation.text.BasicTextField(
                nilai, ubah, singleLine = true, textStyle = MaterialTheme.typography.bodyMedium.copy(color = Warna.Teks),
                cursorBrush = androidx.compose.ui.graphics.SolidColor(Warna.Biru), modifier = Modifier.fillMaxWidth().semantics { contentDescription = "Cari fitur" },
            )
        }
        AnimatedVisibility(nilai.isNotEmpty(), enter = fadeIn() + scaleIn(), exit = fadeOut() + scaleOut()) {
            Box(Modifier.size(28.dp).clip(CircleShape).clickable(role = Role.Button, onClickLabel = "Hapus") { ubah("") }, contentAlignment = Alignment.Center) {
                Icon(Icons.Outlined.Cancel, null, tint = Warna.TeksSamar, modifier = Modifier.size(18.dp))
            }
        }
    }
}

// ============================================================================ Tab K3

@Composable
fun LayarTabK3() {
    val nav = LocalNav.current
    val b = beranda() ?: return
    val pimpin = b.profil.siteLead || b.profil.hse
    LayarTab("Keselamatan", b.site?.let { "Hari ini di ${it.nama}" }) {
        Kartu(Modifier.muncul(1)) {
            Text("Siap kerja hari ini", style = MaterialTheme.typography.titleSmall, color = Warna.Teks)
            BarisCek("Fit to work", if (b.fitToWorkHariIni) "Sudah diisi" else "Belum diisi", b.fitToWorkHariIni)
            BarisCek("Toolbox meeting", b.tbmHariIni?.topik ?: "Belum tercatat", b.tbmHariIni != null)
            BarisCek("Izin kerja aktif", if (b.izinKerjaAktif.isEmpty()) "Tidak ada gembok terpasang" else "${b.izinKerjaAktif.size} gembok terpasang", b.izinKerjaAktif.isEmpty())
            if (!b.fitToWorkHariIni) TombolUtama("Isi fit to work", onClick = { nav.buka("fit") })
        }
        DaftarFitur(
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
    LayarTab("Laporan", b.site?.let { "${it.nama}, batas ${it.jamPulang.replace(':', '.')}" }) {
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
                    IkonFitur("periksa", Modifier.ikonBersama("periksa"), ukuran = 40.dp)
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
            Column(Modifier.fillMaxWidth().muncul(3).clip(SudutKartu).background(Color.White)) {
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
        DaftarFitur(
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
