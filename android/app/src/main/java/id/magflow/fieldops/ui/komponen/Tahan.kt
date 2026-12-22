package id.magflow.fieldops.ui.komponen

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.TouchApp
import androidx.compose.material3.Icon
import androidx.compose.ui.graphics.lerp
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
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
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

/**
 * Tombol tahan-untuk-konfirmasi. Warna biru tua mengisi dari kiri selama ditahan; dilepas sebelum penuh = batal.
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
    teksTahan: String = "Terus tahan…",
) {
    val ctx = LocalContext.current
    val selesaiTerbaru by rememberUpdatedState(onSelesai)
    val progres = remember { Animatable(0f) }
    val cakupan = rememberCoroutineScope()
    val latar = if (aktif) warna else Warna.Mati
    val depan = if (!aktif) Warna.TeksMati else if (warna == Color.White) Warna.Teks else Color.White
    Box(
        modifier
            .fillMaxWidth()
            .height(tinggiTombol())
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
            if (lebar > 0f) drawRect(if (warna == Color.White) Warna.BiruMuda else lerp(warna, Color.Black, 0.3f), size = Size(lebar, size.height))
        }
        Row(verticalAlignment = Alignment.CenterVertically) {
            Icon(Icons.Outlined.TouchApp, null, tint = depan, modifier = Modifier.padding(end = 8.dp).size(20.dp))
            Text(if (progres.value > 0f) teksTahan else teks, style = MaterialTheme.typography.labelLarge, color = depan, maxLines = 1)
        }
    }
}

