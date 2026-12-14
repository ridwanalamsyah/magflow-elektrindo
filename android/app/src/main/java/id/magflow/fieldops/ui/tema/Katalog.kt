package id.magflow.fieldops.ui.tema

import androidx.compose.animation.AnimatedVisibilityScope
import androidx.compose.animation.ExperimentalSharedTransitionApi
import androidx.compose.animation.SharedTransitionScope
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.Box

import androidx.compose.foundation.layout.size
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
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

/**
 * Tiap kelompok fitur punya warna sendiri supaya mata cepat mengenali fitur dari warnanya,
 * seperti aplikasi bank dan super-app. Pasangan terang/gelap dipakai untuk gradien ikon.
 */
enum class Kategori(val terang: Color, val gelap: Color) {
    HADIR(Color(0xFF3B82F6), Color(0xFF1D4ED8)),
    LAPORAN(Color(0xFF14B8A6), Color(0xFF0F766E)),
    K3(Color(0xFFFB923C), Color(0xFFEA580C)),
    BAHAYA(Color(0xFFF87171), Color(0xFFDC2626)),
    UANG(Color(0xFF8B5CF6), Color(0xFF6D28D9)),
    UJI(Color(0xFF22D3EE), Color(0xFF0891B2)),
    TIM(Color(0xFF6366F1), Color(0xFF4338CA)),
    SERAH(Color(0xFF34D399), Color(0xFF059669)),
    INFO(Color(0xFF94A3B8), Color(0xFF475569)),
    ;

    val muda: Color get() = terang.copy(alpha = 0.12f)
}

data class InfoFitur(val label: String, val ikon: ImageVector, val kategori: Kategori)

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
 * Ikon fitur: ubin bersudut lembut bergradien warna kategori, glyph putih terisi,
 * kilap tipis di atas, dan bayangan berwarna. Ukuran 44 dp untuk grid, 36 dp untuk daftar.
 */
@Composable
fun IkonFitur(
    ikon: ImageVector,
    kategori: Kategori,
    modifier: Modifier = Modifier,
    ukuran: Dp = 44.dp,
    bayangan: Boolean = true,
    redup: Boolean = false,
) {
    val bentuk = RoundedCornerShape(ukuran * 0.3f)
    val terang = if (redup) Color(0xFFCBD5E1) else kategori.terang
    val gelap = if (redup) Color(0xFF94A3B8) else kategori.gelap
    Box(
        modifier.size(ukuran)
            .then(if (bayangan && !redup) Modifier.shadow(ukuran * 0.16f, bentuk, ambientColor = gelap, spotColor = gelap) else Modifier)
            .clip(bentuk),
    ) {
        Canvas(Modifier.matchParentSize()) {
            drawRect(Brush.linearGradient(listOf(terang, gelap), start = Offset.Zero, end = Offset(size.width, size.height)))
            // Kilap kaca di separuh atas.
            drawRect(
                Brush.verticalGradient(listOf(Color.White.copy(alpha = 0.28f), Color.Transparent), endY = size.height * 0.55f),
            )
        }
        Icon(ikon, null, tint = Color.White, modifier = Modifier.size(ukuran * 0.52f).align(androidx.compose.ui.Alignment.Center))
    }
}

@Composable
fun IkonFitur(rute: String, modifier: Modifier = Modifier, ukuran: Dp = 44.dp, bayangan: Boolean = true, redup: Boolean = false) {
    val f = infoFitur(rute) ?: return
    IkonFitur(f.ikon, f.kategori, modifier, ukuran, bayangan, redup)
}

/** true untuk layar tab utama: bilah tab melayang di atas isinya, jadi isi perlu ruang di bawah. */
val LocalDiTab = compositionLocalOf { false }

@Composable
fun ruangBawah(): Dp {
    if (!LocalDiTab.current) return 0.dp
    val nav = androidx.compose.foundation.layout.WindowInsets.navigationBars.asPaddingValues().calculateBottomPadding()
    return 96.dp + nav
}
