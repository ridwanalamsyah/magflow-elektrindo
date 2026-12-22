package id.magflow.fieldops.ui.komponen

import androidx.compose.foundation.layout.Column
import androidx.compose.animation.core.Animatable
import androidx.compose.foundation.background
import androidx.compose.foundation.gestures.Orientation
import androidx.compose.foundation.gestures.draggable
import androidx.compose.foundation.gestures.rememberDraggableState
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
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
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.semantics.CustomAccessibilityAction
import androidx.compose.ui.semantics.customActions
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.dp
import id.magflow.fieldops.ui.tema.Warna
import kotlinx.coroutines.launch
import kotlin.math.roundToInt

/**
 * Kartu persetujuan geser: kanan = setujui, kiri = tolak. Pemanggil menahan keputusan 5 detik
 * (bisa dibatalkan) sebelum benar-benar dikirim. TalkBack mendapat aksi khusus Setujui/Tolak.
 */
@Composable
fun KartuGeser(onSetuju: () -> Unit, onTolak: () -> Unit, isi: @Composable ColumnScope.() -> Unit) {
  androidx.compose.foundation.layout.Column(verticalArrangement = androidx.compose.foundation.layout.Arrangement.spacedBy(16.dp)) {
    val setuju by rememberUpdatedState(onSetuju)
    val tolak by rememberUpdatedState(onTolak)
    val geser = remember { Animatable(0f) }
    val cakupan = rememberCoroutineScope()
    val lebar = remember { floatArrayOf(1f) }
    Box(
        Modifier.fillMaxWidth().then(if (geser.value != 0f) Modifier.clip(SudutKartu) else Modifier).onSizeChanged { lebar[0] = it.width.toFloat() }
            .semantics {
                customActions = listOf(
                    CustomAccessibilityAction("Setujui") { setuju(); true },
                    CustomAccessibilityAction("Tolak") { tolak(); true },
                )
            },
    ) {
        val kanan = geser.value > 0
        val kuat = (kotlin.math.abs(geser.value) / (lebar[0] * 0.35f)).coerceIn(0f, 1f)
        Row(
            Modifier.matchParentSize().background(if (geser.value == 0f) Color.Transparent else if (kanan) Warna.Aman else Warna.Bahaya).padding(horizontal = 20.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            val label = Modifier.graphicsLayer { val k = 0.8f + 0.2f * kuat; scaleX = k; scaleY = k; alpha = kuat }
            if (kanan) Text("Setujui", color = Color.White, style = MaterialTheme.typography.labelLarge, modifier = label)
            else {
                Box(Modifier.weight(1f))
                Text("Tolak", color = Color.White, style = MaterialTheme.typography.labelLarge, modifier = label)
            }
        }
        Column(
            Modifier.offset { IntOffset(geser.value.roundToInt(), 0) }
                .draggable(
                    orientation = Orientation.Horizontal,
                    state = rememberDraggableState { d -> cakupan.launch { geser.snapTo(geser.value + d) } },
                    onDragStopped = {
                        val ambang = lebar[0] * 0.35f
                        when {
                            geser.value > ambang -> { geser.animateTo(lebar[0]); setuju(); geser.snapTo(0f) }
                            geser.value < -ambang -> { geser.animateTo(-lebar[0]); tolak(); geser.snapTo(0f) }
                            else -> geser.animateTo(0f, id.magflow.fieldops.ui.tema.Gerak.pegas())
                        }
                    },
                )
                .fillMaxWidth().background(Color.White).padding(vertical = 4.dp),
            verticalArrangement = androidx.compose.foundation.layout.Arrangement.spacedBy(5.dp),
            content = isi,
        )
    }
    Row(horizontalArrangement = androidx.compose.foundation.layout.Arrangement.spacedBy(10.dp)) {
        TombolKedua("Tolak", onClick = { tolak() }, modifier = Modifier.weight(1f), warna = Warna.Bahaya)
        TombolUtama("Setujui", onClick = { setuju() }, modifier = Modifier.weight(1f))
    }
  }
}
