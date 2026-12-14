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
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import id.magflow.fieldops.R
import id.magflow.fieldops.ui.tema.Gerak
import id.magflow.fieldops.ui.tema.Warna
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

/** Pembuka hanya tampil sekali tiap aplikasi dibuka dari awal, bukan setiap kembali ke layar. */
object Pembuka { var sudah = false }

/**
 * Animasi pembuka ala aplikasi belajar: logo jatuh dan memantul (penyet lalu memanjang),
 * huruf nama melompat masuk satu per satu, lalu layar pembuka mengecil dan memudar
 * sehingga isi aplikasi di bawahnya tampil. Total sekitar 1,6 detik.
 */
@Composable
fun LayarPembuka(selesai: () -> Unit) {
    val jatuh = remember { Animatable(0f) }
    val penyet = remember { Animatable(0f) }
    val huruf = remember { List(8) { Animatable(0f) } }
    val sub = remember { Animatable(0f) }
    val keluar = remember { Animatable(0f) }
    LaunchedEffect(Unit) {
        // Mulai setelah frame benar-benar mengalir; di HP lambat, frame pertama bisa tertunda
        // dan animasi berbasis waktu akan langsung lompat ke akhir.
        repeat(3) { withFrameNanos { } }
        // Logo jatuh dari atas dengan pegas lentur.
        jatuh.animateTo(1f, spring(dampingRatio = 0.42f, stiffness = 260f))
        coroutineScope {
            // Penyet sesaat saat mendarat.
            launch { penyet.animateTo(1f, tween(90)); penyet.animateTo(0f, spring(dampingRatio = 0.35f, stiffness = 500f)) }
            huruf.forEachIndexed { i, a -> launch { delay(i * 45L); a.animateTo(1f, spring(dampingRatio = 0.45f, stiffness = 420f)) } }
            launch { delay(380); sub.animateTo(1f, tween(Gerak.SEDANG, easing = Gerak.Masuk)) }
        }
        delay(420)
        keluar.animateTo(1f, tween(320, easing = Gerak.Keluar))
        selesai()
    }
    val k = keluar.value
    Box(
        Modifier.fillMaxSize().graphicsLayer { alpha = 1f - k }.background(Color.White),
        contentAlignment = Alignment.Center,
    ) {
        Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            modifier = Modifier.graphicsLayer { val s = 1f + 0.25f * k; scaleX = s; scaleY = s },
        ) {
            Image(
                painterResource(R.drawable.logo_magflow), contentDescription = "Magflow",
                modifier = Modifier.size(96.dp).graphicsLayer {
                    translationY = (1f - jatuh.value) * -420.dp.toPx()
                    transformOrigin = androidx.compose.ui.graphics.TransformOrigin(0.5f, 1f)
                    scaleY = 1f - 0.22f * penyet.value
                    scaleX = 1f + 0.18f * penyet.value
                    alpha = jatuh.value.coerceIn(0f, 1f)
                },
            )
            Row(Modifier.padding(top = 18.dp), horizontalArrangement = Arrangement.Center) {
                "MAGFLOW".forEachIndexed { i, c ->
                    val v = huruf[i].value
                    Text(
                        c.toString(), color = Warna.Navy, fontSize = 30.sp, fontWeight = FontWeight.ExtraBold, letterSpacing = 2.sp,
                        modifier = Modifier.graphicsLayer {
                            alpha = v.coerceIn(0f, 1f)
                            translationY = (1f - v) * 28.dp.toPx()
                            val s = 0.4f + 0.6f * v; scaleX = s; scaleY = s
                        },
                    )
                }
            }
            Text(
                "FieldOps", style = MaterialTheme.typography.titleMedium, color = Warna.Biru,
                modifier = Modifier.padding(top = 4.dp).graphicsLayer { alpha = sub.value; translationY = (1f - sub.value) * 12.dp.toPx() },
            )
        }
    }
}
