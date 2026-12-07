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
            berlokasi.forEach { a ->
                val (x, y) = keMeter(a.lat!!, a.lng!!)
                val p = Offset(c.x + (x * skala).toFloat(), c.y + (y * skala).toFloat())
                drawCircle(androidx.compose.ui.graphics.Color.White, radius = 7.dp.toPx(), center = p)
                drawCircle(if (a.dalamArea) Warna.Aman else Warna.Waspada, radius = 5.dp.toPx(), center = p)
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
