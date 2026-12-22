package id.magflow.fieldops.ui.komponen

import android.app.Activity
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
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
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.view.WindowCompat
import id.magflow.fieldops.R
import id.magflow.fieldops.ui.tema.Warna
import id.magflow.fieldops.ui.tema.muncul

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
 * Latar navy berfoto proyek: foto redup dengan gradien navy ke bawah, persis kepala halaman website.
 * Gerak: foto memperbesar pelan saat layar dibuka; saat digulir ([geser] px) foto bergeser lebih lambat
 * dari isi (paralaks) dan isi memudar.
 */
@Composable
fun LatarFoto(
    modifier: Modifier = Modifier,
    foto: Int = R.drawable.foto_kepala,
    kuat: Float = 0.38f,
    geser: () -> Float = { 0f },
    isi: @Composable BoxScope.() -> Unit,
) {
    val dikurangi = id.magflow.fieldops.ui.tema.LocalGerakDikurangi.current
    val perbesar = remember { Animatable(if (dikurangi) 1f else 1.12f) }
    LaunchedEffect(Unit) { perbesar.animateTo(1f, tween(1400, easing = id.magflow.fieldops.ui.tema.Gerak.Keluar)) }
    Box(modifier.clipToBounds().background(Warna.Navy)) {
        Image(
            painterResource(foto), contentDescription = null, contentScale = ContentScale.Crop,
            modifier = Modifier.matchParentSize().graphicsLayer {
                alpha = kuat
                translationY = geser() * 0.45f
                scaleX = perbesar.value; scaleY = perbesar.value
            },
        )
        Box(
            Modifier.matchParentSize().background(
                Brush.verticalGradient(0f to Warna.Navy.copy(alpha = 0.55f), 0.55f to Warna.Navy.copy(alpha = 0.7f), 1f to Warna.Navy),
            ),
        )
        CompositionLocalProvider(LocalAtasGelap provides true) {
            Box(Modifier.graphicsLayer {
                val g = geser()
                alpha = (1f - g / (size.height * 0.55f)).coerceIn(0f, 1f)
                translationY = g * 0.2f
            }) { isi() }
        }
    }
}

/** Label kecil berhuruf kapital biru langit di atas judul, dengan garis pendek seperti website. */
@Composable
fun Alis(teks: String, modifier: Modifier = Modifier, warna: Color = Warna.BiruLangit) {
    Row(modifier, verticalAlignment = Alignment.CenterVertically) {
        Box(Modifier.width(14.dp).height(1.dp).background(warna))
        Text(
            teks.uppercase(), color = warna, maxLines = 1, overflow = TextOverflow.Ellipsis,
            style = MaterialTheme.typography.labelSmall.copy(fontSize = 11.sp, letterSpacing = 1.1.sp),
            modifier = Modifier.padding(start = 8.dp),
        )
    }
}

/**
 * Kepala besar berfoto untuk layar utama tab: baris atas (aksi), alis, judul besar, keterangan.
 * [bawahTambahan] memberi ruang agar kartu pertama bisa menumpang di tepi bawah kepala.
 */
@Composable
fun KepalaFoto(
    judul: String,
    modifier: Modifier = Modifier,
    alis: String? = null,
    keterangan: String? = null,
    bawahTambahan: Dp = 34.dp,
    ukuranJudul: Int = 30,
    geser: () -> Float = { 0f },
    atas: @Composable RowScope.() -> Unit = {},
    isi: @Composable ColumnScope.() -> Unit = {},
) {
    LatarFoto(modifier.fillMaxWidth(), geser = geser) {
        Column(Modifier.fillMaxWidth().statusBarsPadding().padding(start = 20.dp, end = 12.dp, top = 6.dp, bottom = 22.dp + bawahTambahan)) {
            Row(Modifier.fillMaxWidth().heightIn(min = 44.dp), verticalAlignment = Alignment.CenterVertically) { atas() }
            Spacer(Modifier.height(6.dp))
            Column(Modifier.padding(end = 8.dp)) {
                if (alis != null) Alis(alis, Modifier.muncul(0))
                Text(
                    judul, color = Color.White,
                    style = MaterialTheme.typography.displaySmall.copy(fontSize = ukuranJudul.sp, lineHeight = (ukuranJudul * 1.1f).sp, letterSpacing = (-0.9).sp),
                    modifier = Modifier.padding(top = 8.dp).muncul(1).semantics { heading() },
                )
                if (keterangan != null) {
                    Text(
                        keterangan, color = Color.White.copy(alpha = 0.75f), style = MaterialTheme.typography.bodyMedium,
                        maxLines = 2, overflow = TextOverflow.Ellipsis, modifier = Modifier.padding(top = 6.dp).muncul(2),
                    )
                }
                isi()
            }
        }
    }
}
