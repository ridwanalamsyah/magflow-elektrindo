package id.magflow.fieldops.ui.komponen

import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.ui.text.style.TextAlign
import androidx.activity.compose.BackHandler
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.spring
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.TextButton
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.text.font.FontWeight
import id.magflow.fieldops.ui.tema.Gerak
import id.magflow.fieldops.ui.tema.LocalGerakDikurangi
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathMeasure
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import id.magflow.fieldops.ui.tema.Warna
import id.magflow.fieldops.util.Perangkat
import kotlinx.coroutines.launch

/**
 * Layar berhasil: foto senja gelap, lingkaran putih dengan centang yang tergambar, judul besar,
 * rincian ringkas, lalu tombol putih. Satu getaran saat centang selesai. Gerak dikurangi: tampil diam.
 */
@Composable
fun PitaSukses(
    judul: String,
    keterangan: String,
    tombol: String = "Selesai",
    onSelesai: () -> Unit,
    tautan: Pair<String, () -> Unit>? = null,
    angka: Boolean = false,
    isi: (@Composable ColumnScope.() -> Unit)? = null,
) {
    val ctx = LocalContext.current
    val statis = LocalGerakDikurangi.current
    val lingkar = remember { Animatable(if (statis) 1f else 0f) }
    val centang = remember { Animatable(if (statis) 1f else 0f) }
    val teks = remember { Animatable(if (statis) 1f else 0f) }
    BackHandler(onBack = onSelesai)
    IkonStatusPutih()
    LaunchedEffect(Unit) {
        if (!statis) {
            lingkar.animateTo(1f, spring(dampingRatio = 0.6f, stiffness = 420f))
            launch { teks.animateTo(1f, tween(Gerak.LAMBAT, easing = Gerak.Masuk)) }
            centang.animateTo(1f, tween(280, easing = Gerak.Standar))
        }
        Perangkat.getarKonfirmasi(ctx)
    }
    LatarFoto(Modifier.fillMaxSize(), gelap = true) {
        Column(
            Modifier.fillMaxSize().statusBarsPadding().navigationBarsPadding().padding(horizontal = TEPI, vertical = 16.dp).semantics { liveRegion = LiveRegionMode.Polite },
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Column(Modifier.weight(1f).fillMaxWidth().verticalScroll(rememberScrollState()), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center) {
                Box(Modifier.size(76.dp).graphicsLayer { scaleX = lingkar.value; scaleY = lingkar.value }.background(Color.White, CircleShape), contentAlignment = Alignment.Center) {
                    Canvas(Modifier.size(36.dp)) {
                        val jalur = Path().apply {
                            moveTo(size.width * 0.14f, size.height * 0.52f)
                            lineTo(size.width * 0.40f, size.height * 0.78f)
                            lineTo(size.width * 0.88f, size.height * 0.26f)
                        }
                        val ukur = PathMeasure().apply { setPath(jalur, false) }
                        val potong = Path()
                        ukur.getSegment(0f, ukur.length * centang.value, potong, true)
                        drawPath(potong, Warna.Biru, style = Stroke(width = 4.dp.toPx(), cap = StrokeCap.Round, join = StrokeJoin.Round))
                    }
                }
                Column(
                    Modifier.fillMaxWidth().padding(top = 26.dp).graphicsLayer { alpha = teks.value; translationY = (1f - teks.value) * 16.dp.toPx() },
                    horizontalAlignment = Alignment.CenterHorizontally,
                ) {
                    Text(judul, style = if (angka) MaterialTheme.typography.displayLarge else MaterialTheme.typography.headlineMedium, color = Color.White, textAlign = TextAlign.Center)
                    Text(keterangan, style = MaterialTheme.typography.bodyLarge, color = Color.White.copy(alpha = 0.85f), textAlign = TextAlign.Center, modifier = Modifier.padding(top = 8.dp))
                    if (isi != null) Column(Modifier.padding(top = 22.dp).widthIn(max = 420.dp).fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(10.dp), content = isi)
                }
            }
            Column(Modifier.graphicsLayer { alpha = teks.value }, verticalArrangement = Arrangement.spacedBy(6.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                if (tautan != null) {
                    TombolUtama(tautan.first, warna = Color.White, onClick = tautan.second)
                    TextButton(onClick = onSelesai, modifier = Modifier.heightIn(min = 48.dp)) { Text(tombol, style = MaterialTheme.typography.labelLarge, color = Color.White) }
                } else TombolUtama(tombol, warna = Color.White, onClick = onSelesai)
            }
        }
    }
}

/** Baris rincian di layar berhasil. */
@Composable
fun BarisPita(label: String, nilai: String) {
    Row(Modifier.fillMaxWidth()) {
        Text(label, style = MaterialTheme.typography.bodyMedium, color = Color.White.copy(alpha = 0.75f), modifier = Modifier.weight(1f))
        Text(nilai, style = MaterialTheme.typography.bodyMedium, color = Color.White, fontWeight = FontWeight.Medium)
    }
}
