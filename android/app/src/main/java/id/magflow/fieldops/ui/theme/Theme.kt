package id.magflow.fieldops.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp

/**
 * Palet warna & tipografi resmi sesuai PRD PT. Magflow Elektrindo Persada:
 * - Aksen tunggal: #15499A
 * - Biru gelap pita sukses: #0E1A33
 * - Ketebalan huruf 400 sampai 600, tidak pernah lebih tebal.
 */
object MagflowColors {
    val Accent = Color(0xFF15499A)
    val AccentDark = Color(0xFF0F3A7D)
    val Navy = Color(0xFF0E1A33)
    val TextPrimary = Color(0xFF18181B)
    val TextSecondary = Color(0xFF52525B)
    val TextMuted = Color(0xFF71717A)
    val Border = Color(0xFFE4E4E7)
    val SurfaceBg = Color(0xFFF4F4F5)
    val CardWhite = Color(0xFFFFFFFF)
    val StatusGood = Color(0xFF15803D)
    val StatusGoodBg = Color(0xFFE8F5EC)
    val StatusWarn = Color(0xFF9A5800)
    val StatusWarnBg = Color(0xFFFEF3C7)
    val StatusDanger = Color(0xFFB91C1C)
    val StatusDangerBg = Color(0xFFFEE2E2)
}

private val MagflowColorScheme = lightColorScheme(
    primary = MagflowColors.Accent,
    onPrimary = Color.White,
    secondary = MagflowColors.Navy,
    onSecondary = Color.White,
    background = MagflowColors.SurfaceBg,
    onBackground = MagflowColors.TextPrimary,
    surface = MagflowColors.CardWhite,
    onSurface = MagflowColors.TextPrimary,
    surfaceVariant = MagflowColors.SurfaceBg,
    onSurfaceVariant = MagflowColors.TextSecondary,
    outline = MagflowColors.Border,
    error = MagflowColors.StatusDanger,
    onError = Color.White,
)

private val MagflowTypography = Typography(
    headlineLarge = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.SemiBold,
        fontSize = 28.sp,
        lineHeight = 34.sp,
        letterSpacing = (-0.4).sp,
    ),
    headlineMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.SemiBold,
        fontSize = 22.sp,
        lineHeight = 28.sp,
        letterSpacing = (-0.25).sp,
    ),
    titleMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.SemiBold,
        fontSize = 16.sp,
        lineHeight = 22.sp,
    ),
    bodyLarge = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Normal,
        fontSize = 15.sp,
        lineHeight = 22.sp,
    ),
    bodyMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Normal,
        fontSize = 14.sp,
        lineHeight = 20.sp,
    ),
    labelMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Medium,
        fontSize = 13.sp,
        lineHeight = 18.sp,
    ),
    labelSmall = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Normal,
        fontSize = 12.sp,
        lineHeight = 16.sp,
    ),
)

@Composable
fun MagflowTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = MagflowColorScheme,
        typography = MagflowTypography,
        content = content,
    )
}
