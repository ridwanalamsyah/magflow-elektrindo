package id.magflow.fieldops.ui.komponen

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.clipRect
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.onClick
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.unit.dp
import id.magflow.fieldops.ui.tema.Warna
import id.magflow.fieldops.util.Perangkat
import kotlinx.coroutines.launch

/** Garis miring 31° — motif PRD, dipakai pada tombol tahan & pita sukses. */
fun DrawScope.garis31(warna: Color, jarak: Float = 14.dp.toPx(), tebal: Float = 6.dp.toPx(), geser: Float = 0f) {
    val diag = size.width + size.height
    rotate(-31f, pivot = center) {
        var x = -diag + (geser % jarak)
        while (x < diag * 2) {
            drawRect(warna, topLeft = Offset(x, -diag), size = Size(tebal, diag * 3))
            x += jarak
        }
    }
}

/**
 * Tombol tahan-untuk-konfirmasi. Mengisi dengan motif 31° selama ditahan; dilepas sebelum penuh = batal.
 * TalkBack: ketuk dua kali langsung mengonfirmasi (tanpa menahan).
 */
@Composable
fun TombolTahan(
    teks: String,
    onSelesai: () -> Unit,
    modifier: Modifier = Modifier,
    durasiMs: Int = 1200,
    aktif: Boolean = true,
    warna: Color = Warna.Biru,
    teksTahan: String = "Tahan…",
) {
    val ctx = LocalContext.current
    val selesaiTerbaru by rememberUpdatedState(onSelesai)
    val progres = remember { Animatable(0f) }
    val cakupan = rememberCoroutineScope()
    val latar = if (aktif) warna else Warna.Garis
    Box(
        modifier
            .fillMaxWidth()
            .height(tinggiTombol() + 4.dp)
            .clip(SudutTombol)
            .background(latar)
            .semantics {
                role = Role.Button
                stateDescription = if (aktif) "Tahan untuk konfirmasi" else "Belum bisa dipakai"
                if (aktif) onClick(label = teks) { selesaiTerbaru(); true }
            }
            .pointerInput(aktif) {
                if (!aktif) return@pointerInput
                detectTapGestures(onPress = {
                    val jalan = cakupan.launch {
                        progres.animateTo(1f, tween(((1f - progres.value) * durasiMs).toInt(), easing = LinearEasing))
                        Perangkat.getarKonfirmasi(ctx)
                        selesaiTerbaru()
                        progres.snapTo(0f)
                    }
                    val dilepas = tryAwaitRelease()
                    if (progres.value < 1f) {
                        jalan.cancel()
                        cakupan.launch { progres.animateTo(0f, tween(180)) }
                    }
                    if (!dilepas) jalan.cancel()
                })
            },
        contentAlignment = Alignment.Center,
    ) {
        Canvas(Modifier.fillMaxSize()) {
            val lebar = size.width * progres.value
            if (lebar > 0f) {
                clipRect(right = lebar) {
                    drawRect(Color.Black.copy(alpha = 0.18f))
                    garis31(Color.White.copy(alpha = 0.16f))
                }
            }
        }
        Text(
            if (progres.value > 0f) teksTahan else teks,
            style = MaterialTheme.typography.labelLarge,
            color = if (aktif) Color.White else Warna.TeksSamar,
        )
    }
}

/**
 * Tombol tahan bulat besar untuk absen (layar navy): lingkaran biru Magflow di dalam cincin tipis;
 * cincin terisi biru langit searah jarum jam selama ditahan. Dilepas sebelum penuh = batal.
 */
@Composable
fun TombolTahanBulat(
    teks: String,
    onSelesai: () -> Unit,
    modifier: Modifier = Modifier,
    durasiMs: Int = 1200,
    aktif: Boolean = true,
) {
    val ctx = LocalContext.current
    val selesaiTerbaru by rememberUpdatedState(onSelesai)
    val progres = remember { Animatable(0f) }
    val cakupan = rememberCoroutineScope()
    Box(
        modifier
            .size(212.dp)
            .semantics {
                role = Role.Button
                stateDescription = if (aktif) "Tahan untuk konfirmasi" else "Belum bisa dipakai"
                if (aktif) onClick(label = teks) { selesaiTerbaru(); true }
            }
            .pointerInput(aktif) {
                if (!aktif) return@pointerInput
                detectTapGestures(onPress = {
                    val jalan = cakupan.launch {
                        progres.animateTo(1f, tween(((1f - progres.value) * durasiMs).toInt(), easing = LinearEasing))
                        Perangkat.getarKonfirmasi(ctx)
                        selesaiTerbaru()
                        progres.snapTo(0f)
                    }
                    val dilepas = tryAwaitRelease()
                    if (progres.value < 1f) {
                        jalan.cancel()
                        cakupan.launch { progres.animateTo(0f, tween(180)) }
                    }
                    if (!dilepas) jalan.cancel()
                })
            },
        contentAlignment = Alignment.Center,
    ) {
        Canvas(Modifier.fillMaxSize()) {
            val tebal = 4.dp.toPx()
            val r = size.minDimension / 2 - tebal
            drawCircle(Warna.BiruLangit.copy(alpha = 0.3f), radius = r, style = androidx.compose.ui.graphics.drawscope.Stroke(1.5.dp.toPx()))
            if (progres.value > 0f) {
                drawArc(
                    Warna.BiruLangit, startAngle = -90f, sweepAngle = 360f * progres.value, useCenter = false,
                    topLeft = Offset(center.x - r, center.y - r), size = Size(r * 2, r * 2),
                    style = androidx.compose.ui.graphics.drawscope.Stroke(tebal, cap = androidx.compose.ui.graphics.StrokeCap.Round),
                )
            }
            val skala = 1f - 0.04f * progres.value
            drawCircle(if (aktif) Warna.Biru else Color.White.copy(alpha = 0.1f), radius = (r - 16.dp.toPx()) * skala)
        }
        Text(
            if (progres.value > 0f) "Tahan…" else teks,
            style = MaterialTheme.typography.titleMedium, color = if (aktif) Color.White else Color.White.copy(alpha = 0.5f),
            textAlign = androidx.compose.ui.text.style.TextAlign.Center,
            modifier = Modifier.width(140.dp),
        )
    }
}
