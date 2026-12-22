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
import androidx.compose.material.icons.automirrored.outlined.Assignment
import androidx.compose.material.icons.automirrored.outlined.EventNote
import androidx.compose.material.icons.automirrored.outlined.FactCheck
import androidx.compose.material.icons.automirrored.outlined.HelpOutline
import androidx.compose.material.icons.automirrored.outlined.ReceiptLong
import androidx.compose.material.icons.outlined.AccountBalanceWallet
import androidx.compose.material.icons.outlined.AccountCircle
import androidx.compose.material.icons.outlined.Badge
import androidx.compose.material.icons.outlined.CalendarMonth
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
import androidx.compose.material.icons.outlined.RequestQuote
import androidx.compose.material.icons.outlined.Schedule
import androidx.compose.material.icons.outlined.ShoppingCart
import androidx.compose.material.icons.outlined.Science
import androidx.compose.material.icons.outlined.SolarPower
import androidx.compose.material.icons.outlined.Sos
import androidx.compose.material.icons.outlined.TaskAlt
import androidx.compose.material.icons.outlined.Checklist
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
 * Kelompok fitur. Gaya ikon: glyph garis biru tanpa kotak,
 * dan merah logo hanya untuk fitur bahaya (SOS, insiden, padam) supaya merah tetap berarti.
 * [terang] = warna glyph, [gelap] = warna glyph saat ditekan/aksen, [muda] = latar kotak.
 */
enum class Kategori(val terang: Color, val gelap: Color, val muda: Color, val bibir: Color = BIBIR_NAVY) {
    HADIR(BIRU, BIRU, LATAR_NAVY),
    LAPORAN(BIRU, BIRU, LATAR_NAVY),
    K3(BIRU, BIRU, LATAR_NAVY),
    BAHAYA(MERAH, MERAH, LATAR_MERAH, BIBIR_MERAH),
    UANG(BIRU, BIRU, LATAR_NAVY),
    UJI(BIRU, BIRU, LATAR_NAVY),
    TIM(BIRU, BIRU, LATAR_NAVY),
    SERAH(BIRU, BIRU, LATAR_NAVY),
    INFO(BIRU, BIRU, LATAR_NAVY),
}

private val NAVY = Color(0xFF0E1A33)
private val BIRU = Color(0xFF15499A)
private val MERAH = Color(0xFFC62828)
private val LATAR_NAVY = Color(0xFFEEF2F8)
private val LATAR_MERAH = Color(0xFFFDECEC)
private val BIBIR_NAVY = Color(0xFFD5DDEA)
private val BIBIR_MERAH = Color(0xFFF5C6C6)

data class InfoFitur(val label: String, val ikon: ImageVector, val kategori: Kategori)

/** Satu sumber kebenaran ikon dan warna fitur, dipakai di grid, aksi cepat, tugas, dan kepala layar. */
val KATALOG: Map<String, InfoFitur> = mapOf(
    "absen" to InfoFitur("Absen", Icons.Outlined.Fingerprint, Kategori.HADIR),
    "jadwal" to InfoFitur("Jadwal shift", Icons.Outlined.CalendarMonth, Kategori.HADIR),
    "pengajuan" to InfoFitur("Pengajuan", Icons.AutoMirrored.Outlined.EventNote, Kategori.HADIR),
    "absen_tim" to InfoFitur("Absen tim", Icons.Outlined.Groups, Kategori.TIM),
    "laporan" to InfoFitur("Laporan harian", Icons.AutoMirrored.Outlined.Assignment, Kategori.LAPORAN),
    "periksa" to InfoFitur("Periksa laporan", Icons.AutoMirrored.Outlined.FactCheck, Kategori.TIM),
    "timesheet" to InfoFitur("Timesheet klien", Icons.Outlined.Schedule, Kategori.LAPORAN),
    "temuan" to InfoFitur("Temuan", Icons.Outlined.Construction, Kategori.LAPORAN),
    "permintaan" to InfoFitur("Minta barang", Icons.Outlined.ShoppingCart, Kategori.LAPORAN),
    "fit" to InfoFitur("Siap kerja", Icons.Outlined.HealthAndSafety, Kategori.K3),
    "tbm" to InfoFitur("Toolbox meeting", Icons.Outlined.RecordVoiceOver, Kategori.K3),
    "izin_kerja" to InfoFitur("Izin kerja & LOTO", Icons.Outlined.Lock, Kategori.K3),
    "inspeksi" to InfoFitur("Inspeksi K3", Icons.Outlined.Checklist, Kategori.K3),
    "insiden" to InfoFitur("Lapor insiden", Icons.Outlined.ReportProblem, Kategori.BAHAYA),
    "sos" to InfoFitur("SOS", Icons.Outlined.Sos, Kategori.BAHAYA),
    "padam" to InfoFitur("Jendela padam", Icons.Outlined.PowerOff, Kategori.BAHAYA),
    "uji" to InfoFitur("Form uji", Icons.Outlined.Science, Kategori.UJI),
    "alat" to InfoFitur("Alat uji", Icons.Outlined.QrCodeScanner, Kategori.UJI),
    "survei" to InfoFitur("Survei PLTS", Icons.Outlined.SolarPower, Kategori.UJI),
    "bast" to InfoFitur("Tanda tangan BAST", Icons.Outlined.Handshake, Kategori.SERAH),
    "persetujuan" to InfoFitur("Persetujuan", Icons.Outlined.TaskAlt, Kategori.TIM),
    "reimburse" to InfoFitur("Reimburse", Icons.AutoMirrored.Outlined.ReceiptLong, Kategori.UANG),
    "kasbon" to InfoFitur("Kasbon", Icons.Outlined.AccountBalanceWallet, Kategori.UANG),
    "slip" to InfoFitur("Slip gaji", Icons.Outlined.Payments, Kategori.UANG),
    "dana" to InfoFitur("Dana operasional", Icons.Outlined.RequestQuote, Kategori.UANG),
    "notifikasi" to InfoFitur("Notifikasi", Icons.Outlined.Notifications, Kategori.INFO),
    "akun" to InfoFitur("Akun", Icons.Outlined.AccountCircle, Kategori.INFO),
    "kartu" to InfoFitur("Kartu karyawan", Icons.Outlined.Badge, Kategori.INFO),
    "antrean" to InfoFitur("Antrean kiriman", Icons.Outlined.Inventory2, Kategori.INFO),
    "bantuan" to InfoFitur("Bantuan", Icons.AutoMirrored.Outlined.HelpOutline, Kategori.INFO),
)

fun infoFitur(rute: String?): InfoFitur? = rute?.substringBefore('/')?.let { KATALOG[it] }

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
 * Ikon fitur polos: glyph garis biru tanpa kotak, latar, atau gerak. Merah hanya untuk fitur bahaya.
 */
@Composable
fun IkonFitur(
    ikon: ImageVector,
    kategori: Kategori,
    modifier: Modifier = Modifier,
    ukuran: Dp = 24.dp,
    redup: Boolean = false,
) {
    Box(modifier.size(ukuran), contentAlignment = androidx.compose.ui.Alignment.Center) {
        Icon(ikon, null, tint = if (redup) Color(0xFF9AA3B2) else kategori.terang, modifier = Modifier.size(ukuran))
    }
}

@Composable
fun IkonFitur(info: InfoFitur, modifier: Modifier = Modifier, ukuran: Dp = 24.dp, redup: Boolean = false) {
    IkonFitur(info.ikon, info.kategori, modifier, ukuran, redup)
}

@Composable
fun IkonFitur(rute: String, modifier: Modifier = Modifier, ukuran: Dp = 24.dp, redup: Boolean = false) {
    val f = infoFitur(rute) ?: return
    IkonFitur(f, modifier, ukuran, redup)
}

/** true untuk layar tab utama: bilah tab melayang di atas isinya, jadi isi perlu ruang di bawah. */
val LocalDiTab = compositionLocalOf { false }

@Composable
fun ruangBawah(): Dp {
    if (!LocalDiTab.current) return 0.dp
    val nav = androidx.compose.foundation.layout.WindowInsets.navigationBars.asPaddingValues().calculateBottomPadding()
    return 64.dp + nav
}
