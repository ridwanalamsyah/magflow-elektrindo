package id.magflow.fieldops.ui.tema

import androidx.compose.animation.AnimatedVisibilityScope
import androidx.compose.animation.ExperimentalSharedTransitionApi
import androidx.compose.animation.SharedTransitionScope
import androidx.compose.foundation.background
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.StartOffset
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.GraphicsLayerScope
import androidx.compose.ui.graphics.TransformOrigin
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.foundation.layout.Box

import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.asPaddingValues
import androidx.compose.foundation.layout.navigationBars
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.Assignment
import androidx.compose.material.icons.automirrored.rounded.EventNote
import androidx.compose.material.icons.automirrored.rounded.FactCheck
import androidx.compose.material.icons.automirrored.rounded.HelpOutline
import androidx.compose.material.icons.automirrored.rounded.ReceiptLong
import androidx.compose.material.icons.rounded.AccountBalanceWallet
import androidx.compose.material.icons.rounded.AccountCircle
import androidx.compose.material.icons.rounded.Badge
import androidx.compose.material.icons.rounded.CalendarMonth
import androidx.compose.material.icons.rounded.Construction
import androidx.compose.material.icons.rounded.Fingerprint
import androidx.compose.material.icons.rounded.Groups
import androidx.compose.material.icons.rounded.Handshake
import androidx.compose.material.icons.rounded.HealthAndSafety
import androidx.compose.material.icons.rounded.Inventory2
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material.icons.rounded.Notifications
import androidx.compose.material.icons.rounded.Payments
import androidx.compose.material.icons.rounded.PowerOff
import androidx.compose.material.icons.rounded.QrCodeScanner
import androidx.compose.material.icons.rounded.RecordVoiceOver
import androidx.compose.material.icons.rounded.ReportProblem
import androidx.compose.material.icons.rounded.RequestQuote
import androidx.compose.material.icons.rounded.Schedule
import androidx.compose.material.icons.rounded.Science
import androidx.compose.material.icons.rounded.SolarPower
import androidx.compose.material.icons.rounded.Sos
import androidx.compose.material.icons.rounded.TaskAlt
import androidx.compose.material.icons.rounded.Checklist
import androidx.compose.material3.Icon
import androidx.compose.runtime.Composable
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

/**
 * Kelompok fitur. Gaya ikon mengikuti logo: glyph navy di atas kotak biru sangat muda,
 * dan merah logo hanya untuk fitur bahaya (SOS, insiden, padam) supaya merah tetap berarti.
 * [terang] = warna glyph, [gelap] = warna glyph saat ditekan/aksen, [muda] = latar kotak.
 */
enum class Kategori(val terang: Color, val gelap: Color, val muda: Color, val bibir: Color = BIBIR_NAVY) {
    HADIR(NAVY, BIRU, LATAR_NAVY),
    LAPORAN(NAVY, BIRU, LATAR_NAVY),
    K3(NAVY, BIRU, LATAR_NAVY),
    BAHAYA(MERAH, MERAH, LATAR_MERAH, BIBIR_MERAH),
    UANG(NAVY, BIRU, LATAR_NAVY),
    UJI(NAVY, BIRU, LATAR_NAVY),
    TIM(NAVY, BIRU, LATAR_NAVY),
    SERAH(NAVY, BIRU, LATAR_NAVY),
    INFO(NAVY, BIRU, LATAR_NAVY),
}

private val NAVY = Color(0xFF0E1A33)
private val BIRU = Color(0xFF15499A)
private val MERAH = Color(0xFFC62828)
private val LATAR_NAVY = Color(0xFFEEF2F8)
private val LATAR_MERAH = Color(0xFFFDECEC)
private val BIBIR_NAVY = Color(0xFFD5DDEA)
private val BIBIR_MERAH = Color(0xFFF5C6C6)

data class InfoFitur(val label: String, val ikon: ImageVector, val kategori: Kategori, val gerak: GerakIkon = GerakIkon.LOMPAT)

/**
 * Gerak berulang tiap ikon, sesuai maknanya: sidik jari dipindai, lonceng berayun, perisai berdetak,
 * gembok bergetar, sinyal darurat memancar. Tiap siklus: bergerak sebentar lalu diam, dan fase tiap
 * ikon digeser supaya grid tidak bergerak serempak.
 */
enum class GerakIkon(val siklus: Int) {
    PINDAI(2400), AYUN(3200), DETAK(2600), GETAR(3400), GOYANG(3000), LOMPAT(3600), SINYAL(1800), POP(3000), PUTAR(6000), TULIS(3200)
}

private val GERAK_RUTE = mapOf(
    "absen" to GerakIkon.PINDAI, "alat" to GerakIkon.PINDAI, "kartu" to GerakIkon.PINDAI,
    "notifikasi" to GerakIkon.AYUN, "tbm" to GerakIkon.AYUN, "bantuan" to GerakIkon.AYUN,
    "fit" to GerakIkon.DETAK, "absen_tim" to GerakIkon.DETAK, "akun" to GerakIkon.DETAK,
    "izin_kerja" to GerakIkon.GETAR, "temuan" to GerakIkon.GETAR,
    "slip" to GerakIkon.GOYANG, "kasbon" to GerakIkon.GOYANG, "reimburse" to GerakIkon.GOYANG, "dana" to GerakIkon.GOYANG, "uji" to GerakIkon.GOYANG,
    "sos" to GerakIkon.SINYAL, "insiden" to GerakIkon.SINYAL, "padam" to GerakIkon.SINYAL,
    "persetujuan" to GerakIkon.POP, "periksa" to GerakIkon.POP, "inspeksi" to GerakIkon.POP, "bast" to GerakIkon.POP,
    "survei" to GerakIkon.PUTAR, "timesheet" to GerakIkon.PUTAR,
    "laporan" to GerakIkon.TULIS, "pengajuan" to GerakIkon.TULIS, "jadwal" to GerakIkon.TULIS,
)

/** Satu sumber kebenaran ikon dan warna fitur, dipakai di grid, aksi cepat, tugas, dan kepala layar. */
val KATALOG: Map<String, InfoFitur> = mapOf(
    "absen" to InfoFitur("Absen", Icons.Rounded.Fingerprint, Kategori.HADIR),
    "jadwal" to InfoFitur("Jadwal shift", Icons.Rounded.CalendarMonth, Kategori.HADIR),
    "pengajuan" to InfoFitur("Pengajuan", Icons.AutoMirrored.Rounded.EventNote, Kategori.HADIR),
    "absen_tim" to InfoFitur("Absen tim", Icons.Rounded.Groups, Kategori.TIM),
    "laporan" to InfoFitur("Laporan harian", Icons.AutoMirrored.Rounded.Assignment, Kategori.LAPORAN),
    "periksa" to InfoFitur("Periksa laporan", Icons.AutoMirrored.Rounded.FactCheck, Kategori.TIM),
    "timesheet" to InfoFitur("Timesheet klien", Icons.Rounded.Schedule, Kategori.LAPORAN),
    "temuan" to InfoFitur("Temuan", Icons.Rounded.Construction, Kategori.LAPORAN),
    "fit" to InfoFitur("Siap kerja", Icons.Rounded.HealthAndSafety, Kategori.K3),
    "tbm" to InfoFitur("Toolbox meeting", Icons.Rounded.RecordVoiceOver, Kategori.K3),
    "izin_kerja" to InfoFitur("Izin kerja & LOTO", Icons.Rounded.Lock, Kategori.K3),
    "inspeksi" to InfoFitur("Inspeksi K3", Icons.Rounded.Checklist, Kategori.K3),
    "insiden" to InfoFitur("Lapor insiden", Icons.Rounded.ReportProblem, Kategori.BAHAYA),
    "sos" to InfoFitur("SOS", Icons.Rounded.Sos, Kategori.BAHAYA),
    "padam" to InfoFitur("Jendela padam", Icons.Rounded.PowerOff, Kategori.BAHAYA),
    "uji" to InfoFitur("Form uji", Icons.Rounded.Science, Kategori.UJI),
    "alat" to InfoFitur("Alat uji", Icons.Rounded.QrCodeScanner, Kategori.UJI),
    "survei" to InfoFitur("Survei PLTS", Icons.Rounded.SolarPower, Kategori.UJI),
    "bast" to InfoFitur("Tanda tangan BAST", Icons.Rounded.Handshake, Kategori.SERAH),
    "persetujuan" to InfoFitur("Persetujuan", Icons.Rounded.TaskAlt, Kategori.TIM),
    "reimburse" to InfoFitur("Reimburse", Icons.AutoMirrored.Rounded.ReceiptLong, Kategori.UANG),
    "kasbon" to InfoFitur("Kasbon", Icons.Rounded.AccountBalanceWallet, Kategori.UANG),
    "slip" to InfoFitur("Slip gaji", Icons.Rounded.Payments, Kategori.UANG),
    "dana" to InfoFitur("Dana operasional", Icons.Rounded.RequestQuote, Kategori.UANG),
    "notifikasi" to InfoFitur("Notifikasi", Icons.Rounded.Notifications, Kategori.INFO),
    "akun" to InfoFitur("Akun", Icons.Rounded.AccountCircle, Kategori.INFO),
    "kartu" to InfoFitur("Kartu karyawan", Icons.Rounded.Badge, Kategori.INFO),
    "antrean" to InfoFitur("Antrean kiriman", Icons.Rounded.Inventory2, Kategori.INFO),
    "bantuan" to InfoFitur("Bantuan", Icons.AutoMirrored.Rounded.HelpOutline, Kategori.INFO),
)

fun infoFitur(rute: String?): InfoFitur? = rute?.substringBefore('/')?.let { r -> KATALOG[r]?.let { it.copy(gerak = GERAK_RUTE[r] ?: GerakIkon.LOMPAT) } }

// ----------------------------------------------------------------------------- Transisi elemen bersama

@OptIn(ExperimentalSharedTransitionApi::class)
val LocalTransisiBersama = compositionLocalOf<SharedTransitionScope?> { null }
val LocalLingkupLayar = compositionLocalOf<AnimatedVisibilityScope?> { null }
/** Rute layar yang sedang dirender; dipakai kepala layar untuk menampilkan ikon fiturnya. */
val LocalRuteLayar = compositionLocalOf<String?> { null }

/**
 * Ikon fitur melayang dari ubin yang diketuk ke kepala layar tujuan (dan kembali saat menutup),
 * sehingga perpindahan terasa satu gerakan, bukan ganti halaman.
 */
@OptIn(ExperimentalSharedTransitionApi::class)
@Composable
fun Modifier.ikonBersama(kunci: String?): Modifier {
    val t = LocalTransisiBersama.current ?: return this
    val l = LocalLingkupLayar.current ?: return this
    if (kunci == null || LocalGerakDikurangi.current) return this
    return with(t) {
        this@ikonBersama.sharedElement(
            rememberSharedContentState("ikon-$kunci"),
            animatedVisibilityScope = l,
            boundsTransform = { _, _ -> Gerak.pegas() },
        )
    }
}

/**
 * Ikon fitur datar dua warna: kotak bersudut lembut berwarna latar muda, glyph navy (atau merah untuk bahaya).
 * Dengan [gerak], glyph terus bergerak sesuai maknanya (lihat [GerakIkon]). Gerak dikurangi → diam.
 */
@Composable
fun IkonFitur(
    ikon: ImageVector,
    kategori: Kategori,
    modifier: Modifier = Modifier,
    ukuran: Dp = 44.dp,
    @Suppress("UNUSED_PARAMETER") bayangan: Boolean = false,
    redup: Boolean = false,
    gerak: GerakIkon? = null,
    fase: Int = 0,
) {
    val bentuk = RoundedCornerShape(ukuran * 0.28f)
    val warna = if (redup) Color(0xFF9AA3B2) else kategori.terang
    val aktif = gerak != null && !redup && !LocalGerakDikurangi.current
    val t = if (aktif) {
        val tr = rememberInfiniteTransition(label = "ikon")
        tr.animateFloat(
            0f, 1f,
            infiniteRepeatable(tween(gerak!!.siklus, easing = LinearEasing), RepeatMode.Restart, StartOffset(((fase * 397) % gerak.siklus))),
            label = "t",
        ).value
    } else 0f
    // Bibir bawah tebal ala tombol "chunky": kotak terlihat timbul seperti tombol mainan.
    val bibir = ukuran * 0.08f
    val latar = if (redup) Color(0xFFF1F3F6) else kategori.muda
    val latarBibir = if (redup) Color(0xFFE2E6EC) else kategori.bibir
    Box(
        modifier.size(ukuran).clip(bentuk).background(latarBibir).padding(bottom = bibir).clip(bentuk).background(latar)
            .then(if (aktif) Modifier.drawBehind { latarGerak(gerak!!, t, warna) } else Modifier),
        contentAlignment = androidx.compose.ui.Alignment.Center,
    ) {
        Icon(
            ikon, null, tint = warna,
            modifier = Modifier.size(ukuran * 0.5f)
                .then(if (aktif) Modifier.graphicsLayer { ubahGlyph(gerak!!, t, this) } else Modifier),
        )
        if (aktif && gerak == GerakIkon.PINDAI) {
            // Garis pindai yang turun-naik melintasi glyph.
            Canvas(Modifier.matchParentSize()) {
                val y = size.height * (0.2f + 0.6f * segitiga(t))
                drawRect(
                    Brush.verticalGradient(listOf(Color.Transparent, warna.copy(alpha = 0.22f), Color.Transparent), startY = y - 7.dp.toPx(), endY = y + 7.dp.toPx()),
                    topLeft = Offset(0f, y - 7.dp.toPx()), size = androidx.compose.ui.geometry.Size(size.width, 14.dp.toPx()),
                )
                drawLine(warna.copy(alpha = 0.7f), Offset(size.width * 0.18f, y), Offset(size.width * 0.82f, y), 1.5.dp.toPx())
            }
        }
    }
}

@Composable
fun IkonFitur(info: InfoFitur, modifier: Modifier = Modifier, ukuran: Dp = 44.dp, redup: Boolean = false, bergerak: Boolean = true) {
    IkonFitur(info.ikon, info.kategori, modifier, ukuran, redup = redup, gerak = if (bergerak) info.gerak else null, fase = info.label.hashCode().and(0xFFFF))
}

@Composable
fun IkonFitur(rute: String, modifier: Modifier = Modifier, ukuran: Dp = 44.dp, bayangan: Boolean = true, redup: Boolean = false) {
    val f = infoFitur(rute) ?: return
    IkonFitur(f, modifier, ukuran, redup)
}

/** 0→1→0 linear. */
private fun segitiga(t: Float) = if (t < 0.5f) t * 2f else (1f - t) * 2f

/** Jendela gerak: 0..1 selama [awal, akhir) siklus, selain itu -1 (diam). */
private fun jendela(t: Float, awal: Float, akhir: Float) = if (t in awal..akhir) (t - awal) / (akhir - awal) else -1f

private fun ubahGlyph(g: GerakIkon, t: Float, l: GraphicsLayerScope) = with(l) {
    val pi = Math.PI.toFloat()
    when (g) {
        GerakIkon.PINDAI -> Unit
        GerakIkon.AYUN -> {
            // Lonceng berayun dari atas, meredam.
            transformOrigin = TransformOrigin(0.5f, 0.1f)
            val w = jendela(t, 0f, 0.4f)
            rotationZ = if (w < 0f) 0f else 24f * kotlin.math.sin(w * 5f * pi) * (1f - w)
        }
        GerakIkon.DETAK -> {
            // Detak ganda seperti jantung.
            val a = jendela(t, 0f, 0.12f); val b = jendela(t, 0.16f, 0.30f)
            val s = when { a >= 0f -> kotlin.math.sin(a * pi) * 0.24f; b >= 0f -> kotlin.math.sin(b * pi) * 0.15f; else -> 0f }
            scaleX = 1f + s; scaleY = 1f + s
        }
        GerakIkon.GETAR -> {
            val w = jendela(t, 0f, 0.22f)
            translationX = if (w < 0f) 0f else kotlin.math.sin(w * 6f * pi) * 2.5f * density * (1f - w)
            rotationZ = if (w < 0f) 0f else kotlin.math.sin(w * 6f * pi) * 6f * (1f - w)
        }
        GerakIkon.GOYANG -> {
            // Goyang-goyang lucu: miring kiri-kanan makin kecil, sedikit melompat.
            val w = jendela(t, 0f, 0.45f)
            rotationZ = if (w < 0f) 0f else 18f * kotlin.math.sin(w * 4f * pi) * (1f - w)
            translationY = if (w < 0f) 0f else -4f * density * kotlin.math.sin(w * pi)
        }
        GerakIkon.LOMPAT -> {
            // Gaya kartun: jongkok (antisipasi), melompat sambil memanjang, mendarat penyet, lalu bergoyang memantul.
            transformOrigin = TransformOrigin(0.5f, 1f)
            when {
                t < 0.08f -> { val k = kotlin.math.sin(t / 0.08f * pi / 2); scaleY = 1f - 0.18f * k; scaleX = 1f + 0.14f * k }
                t < 0.30f -> {
                    val w = (t - 0.08f) / 0.22f
                    translationY = -8f * density * kotlin.math.sin(w * pi)
                    scaleY = 1f + 0.14f * kotlin.math.sin(w * pi); scaleX = 1f - 0.10f * kotlin.math.sin(w * pi)
                }
                t < 0.50f -> {
                    val w = (t - 0.30f) / 0.20f
                    val pantul = kotlin.math.exp(-5f * w) * kotlin.math.cos(w * 3f * pi)
                    scaleY = 1f - 0.20f * pantul; scaleX = 1f + 0.16f * pantul
                }
                else -> Unit
            }
        }
        GerakIkon.SINYAL -> {
            val s = 1f + 0.06f * kotlin.math.sin(t * 2f * pi)
            scaleX = s; scaleY = s
        }
        GerakIkon.POP -> {
            // Pop elastis: membesar melewati batas lalu memantul kembali (overshoot).
            val w = jendela(t, 0f, 0.35f)
            val s = if (w < 0f) 0f else 0.32f * kotlin.math.exp(-4f * w) * kotlin.math.sin(w * 3f * pi)
            scaleX = 1f + s; scaleY = 1f + s
            rotationZ = if (w < 0f) 0f else -14f * kotlin.math.exp(-4f * w) * kotlin.math.sin(w * 3f * pi)
        }
        GerakIkon.PUTAR -> {
            rotationZ = 6f * kotlin.math.sin(t * 2f * pi)
            translationY = -1.5f * density * kotlin.math.sin(t * 4f * pi)
        }
        GerakIkon.TULIS -> {
            // Seperti pena menulis: glyph bergeser kecil kiri-kanan dan miring.
            val w = jendela(t, 0f, 0.45f)
            translationX = if (w < 0f) 0f else 2f * density * kotlin.math.sin(w * 3f * pi)
            rotationZ = if (w < 0f) 0f else -5f * kotlin.math.sin(w * pi)
        }
    }
}

private fun DrawScope.latarGerak(g: GerakIkon, t: Float, warna: Color) {
    when (g) {
        GerakIkon.SINYAL -> {
            // Dua gelombang memancar dari tengah.
            for (k in 0..1) {
                val p = (t + k * 0.5f) % 1f
                drawCircle(warna.copy(alpha = 0.22f * (1f - p)), radius = size.minDimension * (0.18f + 0.5f * p), style = Stroke(1.5.dp.toPx()))
            }
        }
        GerakIkon.DETAK -> {
            val a = jendela(t, 0f, 0.4f)
            if (a >= 0f) drawCircle(warna.copy(alpha = 0.14f * (1f - a)), radius = size.minDimension * (0.25f + 0.35f * a))
        }
        GerakIkon.AYUN -> {
            val a = jendela(t, 0f, 0.4f)
            if (a >= 0f) {
                // Garis getar kecil di kiri-kanan lonceng.
                val al = 0.5f * (1f - a)
                val c = center; val r = size.minDimension * 0.34f
                drawLine(warna.copy(alpha = al), Offset(c.x - r, c.y - r * 0.3f), Offset(c.x - r - 3.dp.toPx(), c.y - r * 0.5f), 1.5.dp.toPx())
                drawLine(warna.copy(alpha = al), Offset(c.x + r, c.y - r * 0.3f), Offset(c.x + r + 3.dp.toPx(), c.y - r * 0.5f), 1.5.dp.toPx())
            }
        }
        else -> Unit
    }
}

/** true untuk layar tab utama: bilah tab melayang di atas isinya, jadi isi perlu ruang di bawah. */
val LocalDiTab = compositionLocalOf { false }

@Composable
fun ruangBawah(): Dp {
    if (!LocalDiTab.current) return 0.dp
    val nav = androidx.compose.foundation.layout.WindowInsets.navigationBars.asPaddingValues().calculateBottomPadding()
    return 96.dp + nav
}
