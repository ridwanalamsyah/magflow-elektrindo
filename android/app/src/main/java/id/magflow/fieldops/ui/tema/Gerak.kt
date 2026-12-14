package id.magflow.fieldops.ui.tema

import android.os.SystemClock
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.CubicBezierEasing
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.animateIntAsState
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutVertically
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.interaction.InteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Row
import androidx.compose.material3.LocalTextStyle
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Modifier
import androidx.compose.ui.composed
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.delay

/**
 * Token gerak FieldOps. Satu kepribadian: tenang dan cepat.
 * Layar dibuka berkali-kali sehari, jadi transisi pendek (≤ 320 ms) dan bisa disela.
 */
object Gerak {
    const val TEKAN = 90
    const val CEPAT = 160
    const val SEDANG = 240
    const val LAMBAT = 320
    /** Dorong/kembali antar-layar, setara transisi navigasi iOS. */
    const val DORONG = 300
    const val JEDA_BERUNTUN = 45
    const val MAKS_BERUNTUN = 10

    /** Masuk: melambat di akhir (emphasized decelerate). */
    val Masuk = CubicBezierEasing(0.05f, 0.7f, 0.1f, 1f)
    /** Keluar: dipercepat di akhir. */
    val Keluar = CubicBezierEasing(0.3f, 0f, 0.8f, 0.15f)
    /** Kurva navigasi iOS: cepat di awal, mendarat sangat halus. */
    val Ios = CubicBezierEasing(0.32f, 0.72f, 0f, 1f)
    /** Standar untuk perubahan di tempat. */
    val Standar = CubicBezierEasing(0.2f, 0f, 0f, 1f)

    fun <T> pegas() = spring<T>(dampingRatio = 0.82f, stiffness = Spring.StiffnessMediumLow)
    fun <T> pegasLentur() = spring<T>(dampingRatio = 0.55f, stiffness = Spring.StiffnessLow)
}

/** true bila pengguna mematikan animasi sistem; diisi TemaMagflow. */
val LocalGerakDikurangi = staticCompositionLocalOf { false }

/** Waktu (uptime) layar saat ini mulai tampil; isi yang muncul jauh setelahnya tidak dianimasikan lagi. */
val LocalMulaiLayar = compositionLocalOf { 0L }

@Composable
fun rememberMulaiLayar(): Long = remember { SystemClock.uptimeMillis() }

/** Umpan balik tekan: mengecil 3% di bawah 100 ms, kembali dengan pegas. */
fun Modifier.efekTekan(sumber: InteractionSource, skala: Float = 0.97f): Modifier = composed {
    val dikurangi = LocalGerakDikurangi.current
    val ditekan by sumber.collectIsPressedAsState()
    val s by animateFloatAsState(
        if (ditekan && !dikurangi) skala else 1f,
        if (ditekan) tween(Gerak.TEKAN, easing = Gerak.Standar) else Gerak.pegas(),
        label = "tekan",
    )
    graphicsLayer { scaleX = s; scaleY = s }
}

/**
 * Muncul beruntun saat layar dibuka: pudar + naik 10 dp dalam 260 ms, jeda 25 ms per butir (maks 6 butir).
 * Butir yang tergulir masuk belakangan tidak dianimasikan, supaya isi yang sedang dibaca tidak bergerak.
 */
fun Modifier.muncul(urutan: Int = 0): Modifier = composed {
    val mulai = LocalMulaiLayar.current
    val dikurangi = LocalGerakDikurangi.current
    val animasikan = remember {
        !dikurangi && mulai > 0L && SystemClock.uptimeMillis() - mulai < 600L && urutan < Gerak.MAKS_BERUNTUN
    }
    if (!animasikan) return@composed this
    val p = remember { Animatable(0f) }
    LaunchedEffect(Unit) {
        delay((urutan * Gerak.JEDA_BERUNTUN).toLong())
        p.animateTo(1f, spring(dampingRatio = 0.55f, stiffness = 300f))
    }
    val geser = with(LocalDensity.current) { 28.dp.toPx() }
    graphicsLayer {
        alpha = p.value.coerceIn(0f, 1f)
        translationY = (1f - p.value) * geser
        val sk = 0.9f + 0.1f * p.value
        scaleX = sk; scaleY = sk
    }
}

/** Angka yang naik dari nol saat pertama tampil, lalu berpindah halus bila nilainya berubah. */
@Composable
fun angkaBerjalan(target: Int): Int {
    val dikurangi = LocalGerakDikurangi.current
    var mulai by remember { mutableStateOf(if (dikurangi) target else 0) }
    LaunchedEffect(target) { mulai = target }
    val v by animateIntAsState(mulai, tween(if (dikurangi) 0 else 700, easing = Gerak.Standar), label = "angka")
    return v
}

/** Nilai 0..1 yang mengisi dari nol saat pertama tampil (bilah progres). */
@Composable
fun isiBerjalan(target: Float, durasi: Int = 700): Float {
    val dikurangi = LocalGerakDikurangi.current
    var t by remember { mutableStateOf(if (dikurangi) target else 0f) }
    LaunchedEffect(target) { t = target }
    val v by animateFloatAsState(t, tween(if (dikurangi) 0 else durasi, easing = Gerak.Standar), label = "isi")
    return v
}

/**
 * Teks per karakter yang bergulir ke atas saat berubah (jam, hitung mundur).
 * Hanya karakter yang berubah yang bergerak; angka yang sedang dibaca lainnya diam.
 */
@Composable
fun TeksGulir(teks: String, gaya: TextStyle = LocalTextStyle.current, warna: Color = Color.Unspecified) {
    val dikurangi = LocalGerakDikurangi.current
    Row {
        teks.forEachIndexed { i, c ->
            if (dikurangi) {
                Text(c.toString(), style = gaya, color = warna)
            } else {
                AnimatedContent(
                    targetState = c,
                    transitionSpec = {
                        (slideInVertically(tween(Gerak.SEDANG, easing = Gerak.Masuk)) { it / 2 } + fadeIn(tween(Gerak.SEDANG)))
                            .togetherWith(slideOutVertically(tween(Gerak.CEPAT, easing = Gerak.Keluar)) { -it / 2 } + fadeOut(tween(Gerak.CEPAT)))
                    },
                    label = "gulir$i",
                ) { ch -> Text(ch.toString(), style = gaya, color = warna) }
            }
        }
    }
}
