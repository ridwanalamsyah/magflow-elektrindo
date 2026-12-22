package id.magflow.fieldops.ui.komponen

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.runtime.getValue
import androidx.compose.runtime.setValue
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.graphics.vector.PathParser
import androidx.compose.ui.graphics.drawscope.clipRect
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.graphics.drawscope.translate
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import id.magflow.fieldops.R
import id.magflow.fieldops.ui.tema.Gerak
import id.magflow.fieldops.ui.tema.Warna
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

/** Pembuka hanya tampil sekali tiap aplikasi dibuka dari awal, bukan setiap kembali ke layar. */
object Pembuka {
    var sudah = false
    /** Waktu pembuka mulai memudar; Beranda memulai gerak masuknya dari sini agar tidak terlewat di balik pembuka. */
    var selesaiPada by androidx.compose.runtime.mutableLongStateOf(0L)
}

private val GARIS_LOGO = listOf(
        "M53.32 8.80L73.02 8.80L19.66 99.07L0.00 99.07Z",
        "M81.20 4.80L97.33 4.80L42.08 95.61L26.00 95.61Z",
        "M105.40 0.00L122.73 0.00L65.59 91.74L49.91 91.74Z"
)
private val GELOMBANG_LOGO = listOf(
        "M128.47 6.20C130.45 6.21 136.41 6.04 140.39 6.23C144.36 6.42 148.34 6.89 152.31 7.32C156.28 7.75 160.26 8.39 164.23 8.81C168.21 9.24 172.18 9.68 176.16 9.87C180.13 10.06 184.10 10.05 188.08 9.97C192.05 9.89 198.01 9.50 200.00 9.41L194.99 17.99C192.96 18.28 186.86 19.49 182.80 19.75C178.73 20.00 174.67 19.87 170.61 19.51C166.54 19.16 162.48 18.27 158.41 17.61C154.35 16.96 150.29 15.98 146.22 15.57C142.16 15.17 138.09 14.85 134.03 15.18C129.97 15.51 123.87 17.16 121.84 17.56Z",
        "M114.59 24.87C116.57 24.62 122.54 23.56 126.51 23.40C130.49 23.24 134.47 23.57 138.44 23.90C142.42 24.23 146.39 24.94 150.37 25.38C154.35 25.82 158.32 26.32 162.30 26.54C166.27 26.75 170.25 26.67 174.23 26.67C178.20 26.66 184.16 26.54 186.15 26.51L181.47 34.54C179.41 34.76 173.23 35.57 169.11 35.87C164.99 36.17 160.87 36.39 156.75 36.33C152.63 36.26 148.51 35.95 144.40 35.48C140.28 35.02 136.16 34.04 132.04 33.54C127.92 33.04 123.80 31.87 119.68 32.50C115.56 33.13 109.38 36.51 107.32 37.31Z",
        "M102.90 42.35C104.88 42.18 110.82 41.38 114.79 41.30C118.75 41.23 122.72 41.56 126.68 41.91C130.64 42.25 134.61 42.88 138.57 43.35C142.54 43.83 146.50 44.46 150.46 44.76C154.43 45.07 158.39 45.37 162.35 45.18C166.32 44.98 172.26 43.84 174.25 43.57L169.29 52.07C167.27 52.37 161.20 53.46 157.16 53.84C153.12 54.22 149.08 54.49 145.03 54.35C140.99 54.21 136.95 53.54 132.91 52.99C128.86 52.45 124.82 51.49 120.78 51.11C116.74 50.73 112.69 50.35 108.65 50.71C104.61 51.07 98.55 52.84 96.53 53.26Z"
)

/**
 * Pembuka bergaya kepala website: foto proyek navy memperbesar pelan; tiga garis biru logo
 * meluncur naik satu per satu (putih), gelombang merah tersapu dari kiri ke kanan, lalu nama
 * aplikasi naik. Keluar dengan memudar sehingga Beranda di bawahnya tampil. Total sekitar 1,7 detik.
 */
@Composable
fun LayarPembuka(selesai: () -> Unit) {
    val dikurangi = id.magflow.fieldops.ui.tema.LocalGerakDikurangi.current
    val foto = remember { Animatable(0f) }
    val garis = remember { List(3) { Animatable(0f) } }
    val sapu = remember { Animatable(0f) }
    val nama = remember { Animatable(0f) }
    val keluar = remember { Animatable(0f) }
    val jalur = remember {
        GARIS_LOGO.map { PathParser().parsePathString(it).toPath() } to GELOMBANG_LOGO.map { PathParser().parsePathString(it).toPath() }
    }
    LaunchedEffect(Unit) {
        // Mulai setelah frame benar-benar mengalir; di HP lambat frame pertama bisa tertunda.
        repeat(3) { withFrameNanos { } }
        if (dikurangi) {
            foto.snapTo(1f); garis.forEach { it.snapTo(1f) }; sapu.snapTo(1f); nama.snapTo(1f)
            delay(500)
        } else coroutineScope {
            launch { foto.animateTo(1f, tween(1700, easing = Gerak.Keluar)) }
            garis.forEachIndexed { i, a -> launch { delay(120L + i * 90L); a.animateTo(1f, tween(420, easing = Gerak.Keluar)) } }
            launch { delay(480); sapu.animateTo(1f, tween(520, easing = Gerak.Standar)) }
            launch { delay(760); nama.animateTo(1f, tween(Gerak.SEDANG, easing = Gerak.Keluar)) }
        }
        delay(380)
        Pembuka.selesaiPada = android.os.SystemClock.uptimeMillis()
        keluar.animateTo(1f, tween(360, easing = Gerak.Keluar))
        selesai()
    }
    IkonStatusPutih()
    val k = keluar.value
    Box(Modifier.fillMaxSize().graphicsLayer { alpha = 1f - k }.background(Warna.Navy), contentAlignment = Alignment.Center) {
        Image(
            painterResource(R.drawable.foto_kepala), contentDescription = null, contentScale = androidx.compose.ui.layout.ContentScale.Crop,
            modifier = Modifier.fillMaxSize().graphicsLayer { alpha = 0.32f * foto.value; val s = 1.15f - 0.15f * foto.value; scaleX = s; scaleY = s },
        )
        Box(Modifier.fillMaxSize().background(androidx.compose.ui.graphics.Brush.verticalGradient(listOf(Warna.Navy.copy(alpha = 0.5f), Warna.Navy.copy(alpha = 0.85f)))))
        Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.graphicsLayer { translationY = -k * 24.dp.toPx() }) {
            androidx.compose.foundation.Canvas(Modifier.size(132.dp, 66.dp).semantics { contentDescription = "Magflow" }) {
                val skala = size.width / 200f
                scale(skala, skala, pivot = androidx.compose.ui.geometry.Offset.Zero) {
                    jalur.first.forEachIndexed { i, p ->
                        val v = garis[i].value
                        translate(top = (1f - v) * 30f) { drawPath(p, Color.White.copy(alpha = v)) }
                    }
                    clipRect(right = 96f + 104f * sapu.value) {
                        jalur.second.forEach { drawPath(it, Color(0xFFE0453D)) }
                    }
                }
            }
            Text(
                "FieldOps", color = Color.White, fontSize = 26.sp, fontWeight = FontWeight.SemiBold, letterSpacing = (-0.5).sp,
                modifier = Modifier.padding(top = 22.dp).graphicsLayer { alpha = nama.value; translationY = (1f - nama.value) * 14.dp.toPx() },
            )
            Text(
                "PT. Magflow Elektrindo Persada", color = Color.White.copy(alpha = 0.6f), style = MaterialTheme.typography.labelMedium,
                modifier = Modifier.padding(top = 4.dp).graphicsLayer { alpha = nama.value },
            )
        }
    }
}
