package id.magflow.fieldops.util

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Typeface
import android.graphics.pdf.PdfDocument
import android.location.Location
import android.os.Build
import com.google.android.gms.location.LocationServices
import com.google.android.gms.location.Priority
import com.google.android.gms.tasks.CancellationTokenSource
import com.google.zxing.BarcodeFormat
import com.google.zxing.qrcode.QRCodeWriter
import kotlinx.coroutines.suspendCancellableCoroutine
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.FileOutputStream
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.TimeZone
import kotlin.coroutines.resume
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.pow
import kotlin.math.sin
import kotlin.math.sqrt

data class GpsReading(
    val lat: Double,
    val lng: Double,
    val accuracyMeters: Float,
    val isMock: Boolean,
    val distanceMeters: Int,
    val insideGeofence: Boolean,
    val valid: Boolean,
    val statusText: String,
)

object FieldHardware {
    fun haversineMeters(lat1: Double, lng1: Double, lat2: Double, lng2: Double): Int {
        val r = 6371000.0
        val dLat = Math.toRadians(lat2 - lat1)
        val dLng = Math.toRadians(lng2 - lng1)
        val a = sin(dLat / 2).pow(2) +
            cos(Math.toRadians(lat1)) * cos(Math.toRadians(lat2)) * sin(dLng / 2).pow(2)
        return (2 * r * atan2(sqrt(a), sqrt(1 - a))).toInt()
    }

    @Suppress("DEPRECATION")
    fun isLocationMocked(loc: Location): Boolean {
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            loc.isMock
        } else {
            loc.isFromMockProvider
        }
    }

    @SuppressLint("MissingPermission")
    suspend fun readLiveGps(
        context: Context,
        siteLat: Double,
        siteLng: Double,
        radiusMeters: Int,
    ): GpsReading? = suspendCancellableCoroutine { cont ->
        val fused = LocationServices.getFusedLocationProviderClient(context)
        val cts = CancellationTokenSource()
        cont.invokeOnCancellation { cts.cancel() }

        fused.getCurrentLocation(Priority.PRIORITY_HIGH_ACCURACY, cts.token)
            .addOnSuccessListener { loc ->
                if (loc == null) {
                    cont.resume(null)
                    return@addOnSuccessListener
                }
                val mock = isLocationMocked(loc)
                val dist = haversineMeters(loc.latitude, loc.longitude, siteLat, siteLng)
                val acc = loc.accuracy
                val inside = dist <= radiusMeters
                val valid = !mock && acc <= 100f
                val msg = when {
                    mock -> "Lokasi palsu (mock GPS) terdeteksi dan ditolak"
                    acc > 100f -> "Akurasi GPS rendah (${acc.toInt()} m), pindah ke area terbuka"
                    inside -> "Di dalam area kerja · $dist m dari titik pusat, GPS asli, akurasi ${acc.toInt()} m"
                    else -> "Di luar area kerja · $dist m (batas $radiusMeters m), wajib isi alasan"
                }
                cont.resume(
                    GpsReading(
                        lat = loc.latitude,
                        lng = loc.longitude,
                        accuracyMeters = acc,
                        isMock = mock,
                        distanceMeters = dist,
                        insideGeofence = inside,
                        valid = valid,
                        statusText = msg,
                    )
                )
            }
            .addOnFailureListener { cont.resume(null) }
    }

    fun formatWibNow(pattern: String = "HH.mm"): String {
        val sdf = SimpleDateFormat(pattern, Locale("id", "ID"))
        sdf.timeZone = TimeZone.getTimeZone("Asia/Jakarta")
        return sdf.format(Date())
    }

    /**
     * Memberi watermark resmi (jam WIB, nama site, koordinat) dan mengompres foto <= 400 KB.
     */
    fun compressAndWatermark(
        context: Context,
        source: Bitmap,
        siteName: String,
        lat: Double,
        lng: Double,
        prefix: String = "lap",
    ): File {
        val maxW = 1280
        val scale = if (source.width > maxW) maxW.toFloat() / source.width else 1f
        val w = (source.width * scale).toInt().coerceAtLeast(320)
        val h = (source.height * scale).toInt().coerceAtLeast(240)
        val out = Bitmap.createScaledBitmap(source, w, h, true).copy(Bitmap.Config.ARGB_8888, true)

        val canvas = Canvas(out)
        val barH = (h * 0.13f).coerceIn(72f, 128f)
        val bgPaint = Paint().apply {
            color = Color.argb(185, 14, 26, 51)
            style = Paint.Style.FILL
        }
        canvas.drawRect(0f, h - barH, w.toFloat(), h.toFloat(), bgPaint)

        val textPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.WHITE
            textSize = (barH * 0.28f).coerceIn(18f, 30f)
            typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD)
        }
        val subPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.rgb(220, 228, 242)
            textSize = (barH * 0.22f).coerceIn(15f, 24f)
            typeface = Typeface.SANS_SERIF
        }

        val ts = formatWibNow("dd MMM yyyy · HH:mm") + " WIB"
        canvas.drawText("PT. Magflow Elektrindo Persada — $siteName", 24f, h - barH * 0.56f, textPaint)
        canvas.drawText(
            "$ts  |  GPS ${"%.5f".format(Locale.US, lat)}, ${"%.5f".format(Locale.US, lng)}",
            24f,
            h - barH * 0.20f,
            subPaint
        )

        var quality = 86
        var bytes: ByteArray
        do {
            val baos = ByteArrayOutputStream()
            out.compress(Bitmap.CompressFormat.JPEG, quality, baos)
            bytes = baos.toByteArray()
            quality -= 8
        } while (bytes.size > 400_000 && quality >= 40)

        val dir = File(context.cacheDir, "photos").apply { mkdirs() }
        val file = File(dir, "${prefix}_${System.currentTimeMillis()}.jpg")
        FileOutputStream(file).use { it.write(bytes) }
        return file
    }

    fun generateQrBitmap(content: String, sizePx: Int = 360): Bitmap {
        val bitMatrix = QRCodeWriter().encode(content, BarcodeFormat.QR_CODE, sizePx, sizePx)
        val bmp = Bitmap.createBitmap(sizePx, sizePx, Bitmap.Config.ARGB_8888)
        for (x in 0 until sizePx) {
            for (y in 0 until sizePx) {
                bmp.setPixel(x, y, if (bitMatrix[x, y]) Color.rgb(24, 24, 27) else Color.WHITE)
            }
        }
        return bmp
    }

    /**
     * Menghasilkan file PDF A4 asli di Android dengan kop PT. Magflow Elektrindo Persada & QR verifikasi.
     */
    fun generateTestReportPdf(
        context: Context,
        kodeVerif: String,
        judul: String,
        siteName: String,
        alatUkur: String,
        saksiKlien: String,
        lulus: Boolean,
        rows: List<Pair<String, String>>,
    ): File {
        val doc = PdfDocument()
        val pageInfo = PdfDocument.PageInfo.Builder(595, 842, 1).create()
        val page = doc.startPage(pageInfo)
        val c = page.canvas

        val navyPaint = Paint().apply { color = Color.rgb(14, 26, 51) }
        c.drawRect(0f, 0f, 595f, 96f, navyPaint)

        val whiteTitle = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.WHITE
            textSize = 15f
            typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD)
        }
        val whiteSub = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.rgb(210, 222, 242)
            textSize = 10.5f
        }
        c.drawText("PT. MAGFLOW ELEKTRINDO PERSADA", 36f, 40f, whiteTitle)
        c.drawText("Laporan Hasil Pengujian Testing & Commissioning", 36f, 62f, whiteSub)
        c.drawText("ISO 9001 · ISO 14001 · ISO 45001 · SBU Transmisi Tenaga Listrik", 36f, 80f, whiteSub)

        val inkPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.rgb(24, 24, 27)
            textSize = 11.5f
        }
        val boldPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.rgb(24, 24, 27)
            textSize = 12f
            typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD)
        }
        val statusPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = if (lulus) Color.rgb(21, 128, 61) else Color.rgb(185, 28, 28)
            textSize = 12f
            typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD)
        }
        val linePaint = Paint().apply {
            color = Color.rgb(228, 228, 231)
            strokeWidth = 1f
        }

        c.drawText("Kode Verifikasi: $kodeVerif", 36f, 130f, boldPaint)
        c.drawText(if (lulus) "STATUS: LULUS STANDAR IEC/SPLN" else "STATUS: PERLU TINDAK LANJUT", 36f, 152f, statusPaint)

        val verifUrl = "https://magflow-elektrindo.vercel.app/verifikasi/$kodeVerif"
        val qrBmp = generateQrBitmap(verifUrl, 110)
        c.drawBitmap(qrBmp, 448f, 112f, null)

        var y = 192f
        val meta = listOf(
            "Judul Pengujian" to judul,
            "Lokasi Gardu / Site" to siteName,
            "Alat Uji Terkalibrasi" to alatUkur,
            "Saksi / Pengawas" to saksiKlien,
            "Waktu Cetak" to formatWibNow("dd MMM yyyy HH:mm") + " WIB",
        )
        for ((k, v) in meta) {
            c.drawText(k, 36f, y, inkPaint)
            c.drawText(v, 185f, y, boldPaint)
            c.drawLine(36f, y + 8f, 430f, y + 8f, linePaint)
            y += 26f
        }

        y += 18f
        c.drawText("Hasil Pengukuran Lapangan", 36f, y, boldPaint)
        y += 22f
        for ((k, v) in rows) {
            c.drawText(k, 36f, y, inkPaint)
            c.drawText(v, 220f, y, inkPaint)
            c.drawLine(36f, y + 7f, 559f, y + 7f, linePaint)
            y += 22f
        }

        c.drawText("Verifikasi keaslian: $verifUrl", 36f, 796f, inkPaint)
        doc.finishPage(page)

        val dir = File(context.filesDir, "reports").apply { mkdirs() }
        val outFile = File(dir, "Sertifikat_${kodeVerif.replace(Regex("[^A-Za-z0-9_-]"), "_")}.pdf")
        FileOutputStream(outFile).use { doc.writeTo(it) }
        doc.close()
        return outFile
    }
}
