package id.magflow.fieldops.ui.tema

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.tween
import androidx.compose.foundation.IndicationNodeFactory
import androidx.compose.foundation.interaction.InteractionSource
import androidx.compose.foundation.interaction.PressInteraction
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.ContentDrawScope
import androidx.compose.ui.node.DelegatableNode
import androidx.compose.ui.node.DrawModifierNode
import androidx.compose.ui.node.invalidateDraw
import kotlinx.coroutines.Job
import kotlinx.coroutines.launch

/**
 * Sorot tekan gaya iOS sebagai pengganti riak Material: area yang ditekan menggelap tipis seketika,
 * lalu memudar pelan saat dilepas. Tidak ada gelombang yang menyebar dari titik sentuh.
 */
object SorotTekan : IndicationNodeFactory {
    override fun create(interactionSource: InteractionSource): DelegatableNode = NodeSorot(interactionSource)
    override fun equals(other: Any?) = other === this
    override fun hashCode() = 7
}

private class NodeSorot(private val sumber: InteractionSource) : Modifier.Node(), DrawModifierNode {
    private val nilai = Animatable(0f)
    private var jalan: Job? = null

    override fun onAttach() {
        coroutineScope.launch {
            var ditekan = 0
            sumber.interactions.collect { i ->
                when (i) {
                    is PressInteraction.Press -> ditekan++
                    is PressInteraction.Release, is PressInteraction.Cancel -> ditekan = (ditekan - 1).coerceAtLeast(0)
                    else -> return@collect
                }
                val tujuan = if (ditekan > 0) 1f else 0f
                jalan?.cancel()
                jalan = coroutineScope.launch {
                    nilai.animateTo(tujuan, tween(if (tujuan == 1f) 60 else 260)) { invalidateDraw() }
                }
            }
        }
    }

    override fun ContentDrawScope.draw() {
        drawContent()
        val v = nilai.value
        if (v > 0f) drawRect(Color.Black.copy(alpha = 0.07f * v))
    }
}
