package id.magflow.fieldops.ui.komponen

import android.graphics.Bitmap
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.gestures.detectDragGestures
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.snapshots.SnapshotStateList
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.dp
import id.magflow.fieldops.ui.tema.Warna

/** Keadaan kanvas tanda tangan: daftar goresan dalam koordinat piksel. */
class KeadaanTtd {
    val goresan: SnapshotStateList<List<Offset>> = mutableStateListOf()
    internal val aktif = mutableStateListOf<Offset>()
    var ukuran: IntSize = IntSize.Zero
    val kosong: Boolean get() = goresan.sumOf { it.size } < 12

    fun bersihkan() { goresan.clear(); aktif.clear() }

    /** Render PNG transparan latar putih, tinta navy. */
    fun keBitmap(): Bitmap? {
        if (kosong || ukuran.width == 0) return null
        val bmp = Bitmap.createBitmap(ukuran.width, ukuran.height, Bitmap.Config.ARGB_8888)
        val c = android.graphics.Canvas(bmp)
        c.drawColor(android.graphics.Color.WHITE)
        val p = android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG).apply {
            color = android.graphics.Color.rgb(14, 26, 51)
            style = android.graphics.Paint.Style.STROKE
            strokeWidth = ukuran.width / 110f
            strokeCap = android.graphics.Paint.Cap.ROUND
            strokeJoin = android.graphics.Paint.Join.ROUND
        }
        goresan.forEach { g ->
            val path = android.graphics.Path()
            g.forEachIndexed { i, o -> if (i == 0) path.moveTo(o.x, o.y) else path.lineTo(o.x, o.y) }
            c.drawPath(path, p)
        }
        return bmp
    }
}

@Composable
fun rememberTtd() = remember { KeadaanTtd() }

@Composable
fun KanvasTtd(keadaan: KeadaanTtd, label: String) {
    Column {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text(label, style = MaterialTheme.typography.titleSmall, color = Warna.TeksRedup, modifier = Modifier.weight(1f))
            TextButton(onClick = { keadaan.bersihkan() }, enabled = keadaan.goresan.isNotEmpty()) { Text("Ulangi") }
        }
        Box(
            Modifier.fillMaxWidth().height(180.dp).clip(SudutKartu).background(Color.White).border(1.dp, Warna.GarisTegas, SudutKartu)
                .semantics { contentDescription = "Area tanda tangan. Gores dengan jari." }
                .onSizeChanged { keadaan.ukuran = it }
                .pointerInput(Unit) {
                    detectDragGestures(
                        onDragStart = { keadaan.aktif.clear(); keadaan.aktif.add(it) },
                        onDrag = { ch, _ -> keadaan.aktif.add(ch.position) },
                        onDragEnd = { keadaan.goresan.add(keadaan.aktif.toList()); keadaan.aktif.clear() },
                    )
                },
        ) {
            if (keadaan.goresan.isEmpty() && keadaan.aktif.isEmpty()) {
                Text("Tanda tangan di sini", color = Warna.TeksSamar, style = MaterialTheme.typography.bodyMedium, modifier = Modifier.align(Alignment.Center))
            }
            Canvas(Modifier.matchParentSize()) {
                val gaya = Stroke(width = 3.dp.toPx(), cap = StrokeCap.Round, join = StrokeJoin.Round)
                (keadaan.goresan + listOf(keadaan.aktif.toList())).forEach { g ->
                    if (g.size > 1) {
                        val p = Path()
                        g.forEachIndexed { i, o -> if (i == 0) p.moveTo(o.x, o.y) else p.lineTo(o.x, o.y) }
                        drawPath(p, Warna.Navy, style = gaya)
                    }
                }
                drawLine(Warna.Garis, Offset(24.dp.toPx(), size.height - 36.dp.toPx()), Offset(size.width - 24.dp.toPx(), size.height - 36.dp.toPx()), 1.dp.toPx())
            }
        }
        Text("Tanda tangan disimpan sebagai gambar dan dilampirkan pada dokumen.", style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar, modifier = Modifier.padding(top = 6.dp))
    }
}
