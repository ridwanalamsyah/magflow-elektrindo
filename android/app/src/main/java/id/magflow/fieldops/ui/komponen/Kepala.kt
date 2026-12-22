package id.magflow.fieldops.ui.komponen

import android.app.Activity
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.text.font.FontWeight
import id.magflow.fieldops.ui.tema.isiBerjalan
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.tween
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.core.view.WindowCompat
import id.magflow.fieldops.R
import id.magflow.fieldops.ui.tema.Warna

/** true di dalam kepala navy: tombol bulat dan chip memakai versi terang di atas gelap. */
val LocalAtasGelap = staticCompositionLocalOf { false }

/**
 * Ikon bilah status putih selama layar ini tampil (layar berkepala foto navy);
 * warna semula dikembalikan saat layar ditinggal.
 */
@Composable
fun IkonStatusPutih() {
    val view = LocalView.current
    if (view.isInEditMode) return
    DisposableEffect(Unit) {
        val jendela = (view.context as? Activity)?.window
        val c = jendela?.let { WindowCompat.getInsetsController(it, view) }
        val semula = c?.isAppearanceLightStatusBars
        c?.isAppearanceLightStatusBars = false
        onDispose { if (semula != null) c.isAppearanceLightStatusBars = semula }
    }
}

/**
 * Foto transmisi saat matahari terbenam, terlihat jelas; hanya bagian atas digelapkan agar tulisan terbaca.
 * Saat digulir ([geser] px) foto bergerak lebih lambat dari isi dan tulisannya memudar.
 */
@Composable
fun LatarFoto(
    modifier: Modifier = Modifier,
    foto: Int = R.drawable.foto_kepala,
    gelap: Boolean = false,
    geser: () -> Float = { 0f },
    isi: @Composable BoxScope.() -> Unit,
) {
    val dikurangi = id.magflow.fieldops.ui.tema.LocalGerakDikurangi.current
    val perbesar = remember { Animatable(if (dikurangi) 1f else 1.08f) }
    LaunchedEffect(Unit) { perbesar.animateTo(1f, tween(1200, easing = id.magflow.fieldops.ui.tema.Gerak.Masuk)) }
    Box(modifier.clipToBounds().background(Warna.Navy)) {
        Image(
            painterResource(foto), contentDescription = null, contentScale = ContentScale.Crop, alignment = Alignment.BottomCenter,
            modifier = Modifier.matchParentSize().graphicsLayer {
                translationY = geser() * 0.45f
                scaleX = perbesar.value; scaleY = perbesar.value
            },
        )
        Box(
            Modifier.matchParentSize().background(
                if (gelap) Brush.verticalGradient(listOf(KELAM.copy(alpha = 0.78f), KELAM.copy(alpha = 0.62f), KELAM.copy(alpha = 0.8f)))
                else Brush.verticalGradient(0f to KELAM.copy(alpha = 0.66f), 0.5f to KELAM.copy(alpha = 0.46f), 0.85f to Color.Transparent),
            ),
        )
        CompositionLocalProvider(LocalAtasGelap provides true) {
            Box(Modifier.graphicsLayer {
                val g = geser()
                alpha = (1f - g / (size.height * 0.45f)).coerceIn(0f, 1f)
                translationY = g * 0.2f
            }) { isi() }
        }
    }
}

private val KELAM = Color(0xFF08142A)

/** Latar terang bercahaya lembut biru dan merah logo, sama dengan halaman login web. */
@Composable
fun LatarLembut(modifier: Modifier = Modifier, isi: @Composable BoxScope.() -> Unit) {
    Box(
        modifier.background(Color(0xFFF7F9FE)).drawBehind {
            fun cahaya(x: Float, y: Float, r: Float, w: Color) {
                val c = Offset(size.width * x, size.height * y)
                drawRect(Brush.radialGradient(listOf(w, w.copy(alpha = 0f)), c, size.width * r))
            }
            cahaya(0.02f, 0.02f, 0.85f, Color(0xFFB9CDFB))
            cahaya(0.78f, 0.64f, 0.55f, Color(0x70F7C6C3))
            cahaya(1.0f, 0.96f, 0.62f, Color(0xFFBFE6F6))
        },
        content = isi,
    )
}

/** Logo asli dan nama perusahaan di atas kartu masuk. */
@Composable
fun TandaPerusahaan(modifier: Modifier = Modifier) {
    Row(modifier, verticalAlignment = Alignment.CenterVertically) {
        Image(painterResource(R.drawable.logo_magflow), contentDescription = "Magflow", modifier = Modifier.width(48.dp).height(24.dp))
        Text("PT. Magflow Elektrindo Persada", style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.SemiBold, color = Warna.Teks, modifier = Modifier.padding(start = 10.dp))
    }
}

/**
 * Kerangka layar pertama kali buka dan kunci: latar lembut, logo, lalu satu kartu putih.
 * [langkah] menampilkan bilah kemajuan lima langkah; kosong untuk layar sehari-hari.
 */
@Composable
fun KerangkaAwal(judul: String, keterangan: String, langkah: Int? = null, galat: Boolean = false, isi: @Composable ColumnScope.() -> Unit) {
    LatarLembut(Modifier.fillMaxSize()) {
        Column(
            Modifier.fillMaxSize().statusBarsPadding().navigationBarsPadding().imePadding().verticalScroll(rememberScrollState()).padding(horizontal = 18.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            TandaPerusahaan(Modifier.padding(top = 44.dp, bottom = 22.dp))
            Column(
                Modifier.widthIn(max = 460.dp).fillMaxWidth().bayangKartu(RoundedCornerShape(22.dp)).clip(RoundedCornerShape(22.dp)).background(Color.White).padding(22.dp),
            ) {
                if (langkah != null) { LangkahAwal(langkah); Spacer(Modifier.height(18.dp)) }
                Text(judul, style = MaterialTheme.typography.headlineMedium, color = Warna.Teks, modifier = Modifier.semantics { heading() })
                Text(keterangan, style = MaterialTheme.typography.bodyMedium, color = if (galat) Warna.Bahaya else Warna.TeksRedup, modifier = Modifier.padding(top = 4.dp, bottom = 18.dp))
                isi()
            }
            Spacer(Modifier.height(32.dp))
        }
    }
}

/** Bilah kemajuan buka pertama: masuk, PIN, sidik jari, data pribadi, wajah. Bilah aktif mengisi dari kiri. */
@Composable
fun LangkahAwal(aktif: Int, total: Int = 5) {
    Row(Modifier.fillMaxWidth().semantics { contentDescription = "Langkah ${aktif + 1} dari $total" }, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
        repeat(total) { i ->
            val isi = when {
                i < aktif -> 1f
                i == aktif -> isiBerjalan(1f, 600)
                else -> 0f
            }
            Box(Modifier.weight(1f).height(3.dp).clip(RoundedCornerShape(2.dp)).background(Warna.Mati)) {
                Box(Modifier.fillMaxHeight().fillMaxWidth(isi).clip(RoundedCornerShape(2.dp)).background(Warna.Biru))
            }
        }
    }
}
