package id.magflow.fieldops.ui.komponen

import androidx.activity.compose.BackHandler
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.FastOutSlowInEasing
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

/**
 * Pita sukses navy: gelombang 31° menyapu dari kiri, lalu tanda centang tergambar.
 * Logo dipotong di sudut dengan opasitas 10%. Gerak dikurangi → langsung tampil statis.
 */
@Composable
fun PitaSukses(judul: String, keterangan: String, tombol: String = "Selesai", onSelesai: () -> Unit, isi: (@Composable ColumnScope.() -> Unit)? = null) {
    val ctx = LocalContext.current
    val statis = remember { Perangkat.gerakDikurangi(ctx) }
    val sapu = remember { Animatable(if (statis) 1f else 0f) }
    val centang = remember { Animatable(if (statis) 1f else 0f) }
    val teks = remember { Animatable(if (statis) 1f else 0f) }
    BackHandler(onBack = onSelesai)
    LaunchedEffect(Unit) {
        Perangkat.getarKonfirmasi(ctx)
        if (!statis) {
            sapu.animateTo(1f, tween(520, easing = FastOutSlowInEasing))
            centang.animateTo(1f, tween(360, easing = FastOutSlowInEasing))
            teks.animateTo(1f, tween(220))
        }
    }
    Box(Modifier.fillMaxSize().background(Warna.Latar)) {
        Canvas(Modifier.fillMaxSize()) {
            // Gelombang 31°: tepi depan miring 31° bergerak ke kanan.
            val miring = size.height * 0.6f // tan(31°) ≈ 0.6
            val depan = (size.width + miring) * sapu.value
            val p = Path().apply {
                moveTo(0f, 0f)
                lineTo(depan, 0f)
                lineTo(depan - miring, size.height)
                lineTo(0f, size.height)
                close()
            }
            drawPath(p, Warna.Navy)
            clipRect { garis31(Color.White.copy(alpha = 0.035f), jarak = 22.dp.toPx(), tebal = 10.dp.toPx()) }
        }
        Image(
            painterResource(R.drawable.logo_magflow),
            contentDescription = null,
            modifier = Modifier.align(Alignment.TopEnd).offset(x = 70.dp, y = (-30).dp).size(260.dp).alpha(0.10f * sapu.value),
        )
        Column(
            Modifier.fillMaxSize().statusBarsPadding().navigationBarsPadding().padding(24.dp).semantics { liveRegion = LiveRegionMode.Polite },
            verticalArrangement = Arrangement.Center,
        ) {
            Canvas(Modifier.size(72.dp).clipToBounds()) {
                drawCircle(Color.White.copy(alpha = 0.12f * centang.value))
                val jalur = Path().apply {
                    moveTo(size.width * 0.28f, size.height * 0.52f)
                    lineTo(size.width * 0.44f, size.height * 0.68f)
                    lineTo(size.width * 0.74f, size.height * 0.36f)
                }
                val ukur = PathMeasure().apply { setPath(jalur, false) }
                val potong = Path()
                ukur.getSegment(0f, ukur.length * centang.value, potong, true)
                drawPath(potong, Color.White, style = Stroke(width = 5.dp.toPx(), cap = StrokeCap.Round, join = StrokeJoin.Round))
                if (centang.value == 0f) drawCircle(Color.Transparent, center = Offset.Zero)
            }
            Spacer(Modifier.height(24.dp))
            Column(Modifier.alpha(teks.value), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(judul, style = MaterialTheme.typography.displaySmall, color = Color.White)
                Text(keterangan, style = MaterialTheme.typography.bodyLarge, color = Color.White.copy(alpha = 0.78f))
                if (isi != null) Column(Modifier.padding(top = 12.dp), verticalArrangement = Arrangement.spacedBy(6.dp), content = isi)
            }
            Spacer(Modifier.weight(1f))
            Button(
                onClick = onSelesai,
                modifier = Modifier.fillMaxWidth().height(tinggiTombol()).alpha(teks.value),
                shape = SudutTombol,
                colors = ButtonDefaults.buttonColors(containerColor = Color.White, contentColor = Warna.Navy),
            ) { Text(tombol, style = MaterialTheme.typography.labelLarge) }
        }
    }
}

/** Baris ringkas putih di atas pita sukses. */
@Composable
fun BarisPita(label: String, nilai: String) {
    androidx.compose.foundation.layout.Row(Modifier.fillMaxWidth()) {
        Text(label, style = MaterialTheme.typography.bodyMedium, color = Color.White.copy(alpha = 0.65f), modifier = Modifier.weight(1f))
        Text(nilai, style = MaterialTheme.typography.bodyMedium, color = Color.White)
    }
}
