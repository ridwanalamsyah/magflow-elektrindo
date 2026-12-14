package id.magflow.fieldops.ui.komponen

import androidx.activity.compose.BackHandler
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.spring
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.TextButton
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextDecoration
import id.magflow.fieldops.ui.tema.Gerak
import id.magflow.fieldops.ui.tema.LocalGerakDikurangi
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathMeasure
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.clipRect
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import id.magflow.fieldops.R
import id.magflow.fieldops.ui.tema.Warna
import id.magflow.fieldops.util.Perangkat
import kotlinx.coroutines.launch

/**
 * Layar sukses sesuai desain: kepala navy dengan pita 31° biru-merah yang menyapu masuk,
 * lingkaran putih dengan centang hijau yang memantul sekali, lalu isi naik beruntun.
 * Satu getaran saat centang mendarat. Gerak dikurangi → langsung tampil statis.
 */
@Composable
fun PitaSukses(
    judul: String,
    keterangan: String,
    tombol: String = "Selesai",
    onSelesai: () -> Unit,
    tautan: Pair<String, () -> Unit>? = null,
    isi: (@Composable ColumnScope.() -> Unit)? = null,
) {
    val ctx = LocalContext.current
    val statis = LocalGerakDikurangi.current
    val sapu = remember { Animatable(if (statis) 1f else 0f) }
    val lingkar = remember { Animatable(if (statis) 1f else 0f) }
    val centang = remember { Animatable(if (statis) 1f else 0f) }
    val teks = remember { Animatable(if (statis) 1f else 0f) }
    val ledak = remember { Animatable(if (statis) 1f else 0f) }
    BackHandler(onBack = onSelesai)
    LaunchedEffect(Unit) {
        if (!statis) {
            sapu.animateTo(1f, tween(560, easing = Gerak.Masuk))
            lingkar.animateTo(1f, spring(dampingRatio = 0.5f, stiffness = 420f))
            centang.animateTo(1f, tween(280, easing = Gerak.Standar))
        }
        Perangkat.getarKonfirmasi(ctx)
        if (!statis) {
            kotlinx.coroutines.coroutineScope {
                launch { ledak.animateTo(1f, tween(900, easing = Gerak.Masuk)) }
                launch { teks.animateTo(1f, tween(Gerak.LAMBAT, easing = Gerak.Masuk)) }
            }
        }
    }
    Column(Modifier.fillMaxSize().background(Color.White)) {
        Box(Modifier.fillMaxWidth().weight(0.42f).background(Warna.Navy).clipToBounds(), contentAlignment = Alignment.Center) {
            Canvas(Modifier.fillMaxSize()) {
                val miring = size.height * 0.6f
                val geser = (1f - sapu.value) * size.width
                // Tiga pita biru di kiri, tiga pita merah di kanan, motif logo Magflow.
                for (i in 0 until 3) {
                    val x = -size.width * 0.15f + i * 70.dp.toPx() - geser
                    val p = Path().apply {
                        moveTo(x + miring, 0f); lineTo(x + miring + 44.dp.toPx(), 0f)
                        lineTo(x + 44.dp.toPx(), size.height); lineTo(x, size.height); close()
                    }
                    drawPath(p, Warna.Biru.copy(alpha = 0.28f))
                }
                for (i in 0 until 3) {
                    val y = size.height * (0.18f + i * 0.16f)
                    val x0 = size.width * 0.62f + geser
                    val p = Path().apply {
                        moveTo(x0 + 18.dp.toPx(), y); lineTo(size.width + 40.dp.toPx(), y)
                        lineTo(size.width + 40.dp.toPx() - 12.dp.toPx(), y + 22.dp.toPx()); lineTo(x0, y + 22.dp.toPx()); close()
                    }
                    drawPath(p, Color(0xFFD32F2F).copy(alpha = 0.22f))
                }
            }
            // Serpihan warna kategori yang memancar saat centang mendarat, lalu memudar.
            if (!statis) Canvas(Modifier.size(260.dp)) {
                val t = ledak.value
                if (t <= 0f || t >= 1f) return@Canvas
                val warna = id.magflow.fieldops.ui.tema.Kategori.entries
                for (i in 0 until 22) {
                    val sudut = (i * 360f / 22 + (i % 3) * 7f) * (Math.PI / 180f).toFloat()
                    val jauh = (52.dp.toPx() + (i % 4) * 14.dp.toPx()) * t + 44.dp.toPx()
                    val c = Offset(center.x + kotlin.math.cos(sudut) * jauh, center.y + kotlin.math.sin(sudut) * jauh + 30.dp.toPx() * t * t)
                    val r = (if (i % 2 == 0) 4.dp else 3.dp).toPx() * (1f - t * 0.6f)
                    drawCircle(warna[i % (warna.size - 1)].terang.copy(alpha = 1f - t), r, c)
                }
            }
            Box(
                Modifier.size(84.dp).graphicsLayer { scaleX = lingkar.value; scaleY = lingkar.value }
                    .shadow(12.dp, CircleShape).background(Color.White, CircleShape),
                contentAlignment = Alignment.Center,
            ) {
                Canvas(Modifier.size(44.dp)) {
                    val jalur = Path().apply {
                        moveTo(size.width * 0.16f, size.height * 0.52f)
                        lineTo(size.width * 0.40f, size.height * 0.76f)
                        lineTo(size.width * 0.86f, size.height * 0.26f)
                    }
                    val ukur = PathMeasure().apply { setPath(jalur, false) }
                    val potong = Path()
                    ukur.getSegment(0f, ukur.length * centang.value, potong, true)
                    drawPath(potong, Warna.Aman, style = Stroke(width = 5.dp.toPx(), cap = StrokeCap.Round, join = StrokeJoin.Round))
                }
            }
        }
        Column(
            Modifier.fillMaxWidth().weight(0.58f).navigationBarsPadding().padding(horizontal = 20.dp, vertical = 22.dp)
                .semantics { liveRegion = LiveRegionMode.Polite },
        ) {
            Column(
                Modifier.graphicsLayer { alpha = teks.value; translationY = (1f - teks.value) * 16.dp.toPx() },
                verticalArrangement = Arrangement.spacedBy(6.dp),
            ) {
                Text(judul, style = MaterialTheme.typography.headlineSmall, color = Warna.Teks)
                Text(keterangan, style = MaterialTheme.typography.bodyMedium, color = Warna.TeksRedup)
                if (isi != null) {
                    Column(
                        Modifier.padding(top = 10.dp).fillMaxWidth().clip(RoundedCornerShape(10.dp)).background(Warna.Latar).padding(14.dp),
                        verticalArrangement = Arrangement.spacedBy(4.dp),
                        content = isi,
                    )
                }
            }
            Spacer(Modifier.weight(1f))
            Column(Modifier.graphicsLayer { alpha = teks.value }, horizontalAlignment = Alignment.CenterHorizontally) {
                TombolUtama(tombol, onClick = onSelesai)
                if (tautan != null) {
                    TextButton(onClick = tautan.second, modifier = Modifier.padding(top = 4.dp)) {
                        Text(tautan.first, style = MaterialTheme.typography.labelLarge, color = Warna.Biru, textDecoration = TextDecoration.Underline)
                    }
                }
            }
        }
    }
}

/** Baris ringkas di kotak abu layar sukses. */
@Composable
fun BarisPita(label: String, nilai: String) {
    androidx.compose.foundation.layout.Row(Modifier.fillMaxWidth()) {
        Text(label, style = MaterialTheme.typography.bodySmall, color = Warna.TeksRedup, modifier = Modifier.weight(1f))
        Text(nilai, style = MaterialTheme.typography.bodySmall, color = Warna.Teks, fontWeight = FontWeight.Medium)
    }
}
