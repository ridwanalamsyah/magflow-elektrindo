package id.magflow.fieldops.ui.komponen

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.rotate
import id.magflow.fieldops.ui.tema.Gerak
import id.magflow.fieldops.ui.tema.LocalGerakDikurangi
import id.magflow.fieldops.data.AnggotaTim
import id.magflow.fieldops.data.Site
import id.magflow.fieldops.ui.tema.Warna
import kotlin.math.cos
import kotlin.math.max

/**
 * Peta tim skematik: lingkar geofence site di tengah, posisi absen tiap anggota diplot
 * relatif terhadap titik site (proyeksi datar, cukup akurat untuk radius < 5 km).
 */
@Composable
fun PetaTim(site: Site, tim: List<AnggotaTim>, saya: Pair<Double, Double>? = null) {
    val berlokasi = tim.filter { it.lat != null && it.lng != null }
    val mPerDerajatLat = 111_320.0
    val mPerDerajatLng = 111_320.0 * cos(Math.toRadians(site.lat))
    fun keMeter(lat: Double, lng: Double) = Pair((lng - site.lng) * mPerDerajatLng, (site.lat - lat) * mPerDerajatLat)
    val titik = berlokasi.map { keMeter(it.lat!!, it.lng!!) } + listOfNotNull(saya?.let { keMeter(it.first, it.second) })
    val jangkau = max(site.radiusM * 1.6, (titik.maxOfOrNull { max(kotlin.math.abs(it.first), kotlin.math.abs(it.second)) } ?: 0.0) * 1.2)
    val dalam = berlokasi.count { it.dalamArea }
    val dikurangi = LocalGerakDikurangi.current
    val muncul = remember { Animatable(if (dikurangi) 1f else 0f) }
    LaunchedEffect(Unit) { muncul.animateTo(1f, tween(900, delayMillis = 150, easing = Gerak.Standar)) }
    Box(
        Modifier.fillMaxWidth().height(200.dp).clip(SudutKartu).background(Warna.BiruMuda)
            .semantics { contentDescription = "Peta tim: $dalam dari ${tim.size} anggota di dalam area ${site.nama}" },
    ) {
        Canvas(Modifier.fillMaxWidth().height(200.dp)) {
            val skala = (minOf(size.width, size.height) / 2f) / jangkau.toFloat()
            val c = center
            // kisi tipis tiap 100 m
            val langkah = if (jangkau > 2000) 500.0 else 100.0
            var m = langkah
            while (m < jangkau * 1.5) {
                drawCircle(Warna.Biru.copy(alpha = 0.07f), radius = (m * skala).toFloat(), center = c, style = Stroke(1.dp.toPx()))
                m += langkah
            }
            drawCircle(Warna.Biru.copy(alpha = 0.10f), radius = site.radiusM * skala, center = c)
            drawCircle(Warna.Biru, radius = site.radiusM * skala, center = c, style = Stroke(1.5.dp.toPx(), pathEffect = PathEffect.dashPathEffect(floatArrayOf(10f, 8f))))
            drawCircle(Warna.Navy, radius = 4.dp.toPx(), center = c)
            val n = berlokasi.size.coerceAtLeast(1)
            berlokasi.forEachIndexed { i, a ->
                val (x, y) = keMeter(a.lat!!, a.lng!!)
                val p = Offset(c.x + (x * skala).toFloat(), c.y + (y * skala).toFloat())
                // Titik muncul satu per satu dengan sedikit pantulan.
                val t = ((muncul.value * (n + 2) - i) / 2f).coerceIn(0f, 1f)
                val k = if (t < 1f) t * (1.25f - 0.25f * t) else 1f
                if (k > 0f) {
                    drawCircle(androidx.compose.ui.graphics.Color.White, radius = 7.dp.toPx() * k, center = p)
                    drawCircle(if (a.dalamArea) Warna.Biru else Warna.Waspada, radius = 5.dp.toPx() * k, center = p)
                }
            }
            saya?.let {
                val (x, y) = keMeter(it.first, it.second)
                val p = Offset(c.x + (x * skala).toFloat(), c.y + (y * skala).toFloat())
                drawCircle(Warna.Biru.copy(alpha = 0.25f), radius = 12.dp.toPx(), center = p)
                drawCircle(Warna.Biru, radius = 6.dp.toPx(), center = p)
            }
        }
        Text(
            "Radius ${site.radiusM} m",
            style = MaterialTheme.typography.labelSmall,
            color = Warna.Biru,
            modifier = Modifier.align(Alignment.BottomStart).padding(10.dp),
        )
        Text(
            "$dalam/${tim.size} di area",
            style = MaterialTheme.typography.labelSmall,
            color = Warna.Navy,
            modifier = Modifier.align(Alignment.BottomEnd).padding(10.dp),
        )
    }
}


/**
 * Peta absen: lingkar geofence putus-putus tergambar memutar saat dibuka, titik pusat site,
 * dan titik Anda yang meluncur dari pusat ke posisinya lalu berdenyut. Saat GPS dicari,
 * sapuan radar berputar pelan. Skematik, bukan peta jalan.
 */
@Composable
fun PetaAbsen(site: Site, saya: Pair<Double, Double>?, akurasiM: Float?, modifier: Modifier = Modifier) {
    val dikurangi = LocalGerakDikurangi.current
    val lingkar = remember { Animatable(if (dikurangi) 1f else 0f) }
    val luncur = remember { Animatable(if (dikurangi) 1f else 0f) }
    LaunchedEffect(Unit) { lingkar.animateTo(1f, tween(700, easing = Gerak.Masuk)) }
    LaunchedEffect(saya) {
        if (saya != null && !dikurangi) { luncur.snapTo(0f); luncur.animateTo(1f, Gerak.pegas()) }
    }
    val tr = rememberInfiniteTransition(label = "peta")
    val putar by tr.animateFloat(0f, 360f, infiniteRepeatable(tween(2400, easing = androidx.compose.animation.core.LinearEasing)), label = "radar")
    val denyut by tr.animateFloat(0f, 1f, infiniteRepeatable(tween(1600, easing = Gerak.Standar), RepeatMode.Restart), label = "denyut")
    val mPerDerajatLng = 111_320.0 * cos(Math.toRadians(site.lat))
    val posisi = saya?.let { Pair((it.second - site.lng) * mPerDerajatLng, (site.lat - it.first) * 111_320.0) }
    val jarak = posisi?.let { kotlin.math.hypot(it.first, it.second) }
    val jangkau = max(site.radiusM * 1.7, minOf(jarak ?: 0.0, site.radiusM * 4.0) * 1.25)
    Box(
        modifier.fillMaxWidth().height(190.dp).clip(SudutKartu).background(Color(0xFFE9EFF8))
            .semantics { contentDescription = "Peta area ${site.nama}, radius ${site.radiusM} meter" },
    ) {
        Canvas(Modifier.matchParentSize()) {
            // Jalur skematik tipis sebagai latar.
            val jalan = Color.White.copy(alpha = 0.9f)
            drawLine(jalan, Offset(0f, size.height * 0.28f), Offset(size.width, size.height * 0.62f), 10.dp.toPx())
            drawLine(jalan, Offset(size.width * 0.3f, 0f), Offset(size.width * 0.18f, size.height), 7.dp.toPx())
            drawLine(jalan, Offset(size.width * 0.78f, 0f), Offset(size.width * 0.9f, size.height), 5.dp.toPx())
            val skala = (minOf(size.width, size.height) / 2f) / jangkau.toFloat()
            val c = center
            val r = site.radiusM * skala
            drawCircle(Warna.Biru.copy(alpha = 0.08f * lingkar.value), radius = r, center = c)
            drawArc(
                Warna.Biru, startAngle = -90f, sweepAngle = 360f * lingkar.value, useCenter = false,
                topLeft = Offset(c.x - r, c.y - r), size = androidx.compose.ui.geometry.Size(r * 2, r * 2),
                style = Stroke(1.5.dp.toPx(), pathEffect = PathEffect.dashPathEffect(floatArrayOf(10f, 8f))),
            )
            drawCircle(Warna.Navy, radius = 4.dp.toPx(), center = c)
            if (posisi == null) {
                if (!dikurangi) rotate(putar, pivot = c) {
                    drawArc(
                        androidx.compose.ui.graphics.Brush.sweepGradient(listOf(Color.Transparent, Warna.Biru.copy(alpha = 0.25f)), c),
                        startAngle = 270f, sweepAngle = 90f, useCenter = true,
                        topLeft = Offset(c.x - r, c.y - r), size = androidx.compose.ui.geometry.Size(r * 2, r * 2),
                    )
                }
            } else {
                val maks = minOf(size.width, size.height) / 2f - 14.dp.toPx()
                var dx = (posisi.first * skala).toFloat()
                var dy = (posisi.second * skala).toFloat()
                val d = kotlin.math.hypot(dx, dy)
                if (d > maks) { dx *= maks / d; dy *= maks / d }
                val p = Offset(c.x + dx * luncur.value, c.y + dy * luncur.value)
                akurasiM?.let { drawCircle(Warna.Biru.copy(alpha = 0.12f), radius = (it * skala).coerceAtLeast(10.dp.toPx()), center = p) }
                if (!dikurangi) drawCircle(Warna.Biru.copy(alpha = 0.35f * (1f - denyut)), radius = 7.dp.toPx() + 14.dp.toPx() * denyut, center = p)
                drawCircle(Color.White, radius = 9.dp.toPx(), center = p)
                drawCircle(Warna.Biru, radius = 6.dp.toPx(), center = p)
            }
        }
        Text(
            site.nama,
            style = MaterialTheme.typography.labelSmall, color = Warna.Navy,
            modifier = Modifier.align(Alignment.BottomStart).padding(10.dp)
                .clip(androidx.compose.foundation.shape.RoundedCornerShape(8.dp)).background(Color.White.copy(alpha = 0.92f))
                .padding(horizontal = 8.dp, vertical = 3.dp),
        )
    }
}
