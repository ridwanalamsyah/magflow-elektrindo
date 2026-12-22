package id.magflow.fieldops.ui.tema

import androidx.compose.material3.ColorScheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.remember
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp
import id.magflow.fieldops.R

/** Palet "Selaras situs": biru Magflow, navy kepala layar berfoto, latar abu kebiruan seperti website. */
object Warna {
    val Biru = Color(0xFF15499A)
    val BiruMuda = Color(0xFFEAF0F9)
    val BiruLangit = Color(0xFF8AB8FF)
    val Navy = Color(0xFF0B1A33)
    val NavyTerang = Color(0xFF14284A)
    val Latar = Color(0xFFF4F6F9)
    val Putih = Color.White
    val Garis = Color(0xFFE3E8EF)
    val GarisTegas = Color(0xFFA3AEBE)
    val Teks = Color(0xFF0B192F)
    val TeksRedup = Color(0xFF4A5568)
    val TeksSamar = Color(0xFF6B7789)
    val Bahaya = Color(0xFFB42318)
    val BahayaMuda = Color(0xFFFEF3F2)
    val Waspada = Color(0xFF9A5B00)
    val WaspadaMuda = Color(0xFFFFF7E6)
    val Aman = Color(0xFF0F7A45)
    val AmanMuda = Color(0xFFECFDF3)
    /** Bayangan kartu: lembut, kebiruan, tanpa garis tepi. */
    val Bayang = Color(0xFF0B192F)
}

val Inter = FontFamily(
    Font(R.font.inter_regular, FontWeight.Normal),
    Font(R.font.inter_medium, FontWeight.Medium),
    Font(R.font.inter_semibold, FontWeight.SemiBold),
)

/** Mode lapangan: huruf & target sentuh lebih besar, kontras lebih tinggi (dipakai saat terik/sarung tangan). */
val LocalModeLapangan = staticCompositionLocalOf { false }

private fun tipografi(skala: Float): Typography {
    fun g(ukuran: Int, berat: FontWeight, tinggi: Int, rapat: Double = 0.0) = TextStyle(
        fontFamily = Inter,
        fontWeight = berat,
        fontSize = (ukuran * skala).sp,
        lineHeight = (tinggi * skala).sp,
        letterSpacing = rapat.sp,
    )
    return Typography(
        displayMedium = g(32, FontWeight.SemiBold, 38, -0.8),
        displaySmall = g(30, FontWeight.SemiBold, 36, -0.6),
        headlineSmall = g(22, FontWeight.SemiBold, 28, -0.3),
        titleLarge = g(19, FontWeight.SemiBold, 25, -0.2),
        titleMedium = g(16, FontWeight.SemiBold, 22),
        titleSmall = g(14, FontWeight.Medium, 20),
        bodyLarge = g(16, FontWeight.Normal, 24),
        bodyMedium = g(14, FontWeight.Normal, 21),
        bodySmall = g(13, FontWeight.Normal, 18),
        labelLarge = g(15, FontWeight.Medium, 20),
        labelMedium = g(13, FontWeight.Medium, 16),
        labelSmall = g(12, FontWeight.Medium, 16, 0.1),
    )
}

private fun skema(lapangan: Boolean): ColorScheme = lightColorScheme(
    primary = Warna.Biru,
    onPrimary = Color.White,
    primaryContainer = Warna.BiruMuda,
    onPrimaryContainer = Warna.Navy,
    secondary = Warna.Navy,
    onSecondary = Color.White,
    background = if (lapangan) Color.White else Warna.Latar,
    onBackground = if (lapangan) Color.Black else Warna.Teks,
    surface = Color.White,
    onSurface = if (lapangan) Color.Black else Warna.Teks,
    surfaceVariant = Warna.Latar,
    onSurfaceVariant = if (lapangan) Warna.Teks else Warna.TeksRedup,
    outline = if (lapangan) Warna.GarisTegas else Warna.Garis,
    outlineVariant = Warna.Garis,
    error = Warna.Bahaya,
    onError = Color.White,
    errorContainer = Warna.BahayaMuda,
    surfaceContainer = Color.White,
    surfaceContainerHigh = Color.White,
    surfaceContainerLow = Warna.Latar,
    surfaceContainerHighest = Warna.Latar,
)

@OptIn(androidx.compose.material3.ExperimentalMaterial3Api::class)
@Composable
fun TemaMagflow(modeLapangan: Boolean, isi: @Composable () -> Unit) {
    val ctx = androidx.compose.ui.platform.LocalContext.current
    val dikurangi = remember { id.magflow.fieldops.util.Perangkat.gerakDikurangi(ctx) }
    MaterialTheme(colorScheme = skema(modeLapangan), typography = tipografi(if (modeLapangan) 1.15f else 1f)) {
        // Rasa iOS: tanpa riak Material; komponen bawaan dan klik memakai sorot tekan tipis.
        CompositionLocalProvider(
            LocalModeLapangan provides modeLapangan,
            LocalGerakDikurangi provides dikurangi,
            androidx.compose.material3.LocalRippleConfiguration provides null,
            androidx.compose.foundation.LocalIndication provides SorotTekan,
            content = isi,
        )
    }
}
