package id.magflow.fieldops.util

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.Typeface
import androidx.core.content.res.ResourcesCompat
import androidx.exifinterface.media.ExifInterface
import id.magflow.fieldops.R
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.ByteArrayOutputStream
import java.io.File
import java.util.UUID
import kotlin.math.max

/**
 * Pengolah foto lapangan: putar sesuai EXIF, perkecil, beri watermark
 * (waktu server, site, koordinat, nama), lalu kompres hingga ≤ 400 KB.
 */
object Foto {
    const val MAKS_BYTE = 400 * 1024
    private const val SISI_MAKS = 1600

    fun folder(context: Context): File = File(context.filesDir, "foto").apply { mkdirs() }
    fun berkasBaru(context: Context, ext: String = "jpg"): File = File(folder(context), "${UUID.randomUUID()}.$ext")

    suspend fun olah(context: Context, mentah: File, baris: List<String>, cerminkan: Boolean = false): File =
        withContext(Dispatchers.Default) {
            val opsi = BitmapFactory.Options().apply { inJustDecodeBounds = true }
            BitmapFactory.decodeFile(mentah.absolutePath, opsi)
            var sampel = 1
            while (max(opsi.outWidth, opsi.outHeight) / (sampel * 2) >= SISI_MAKS) sampel *= 2
            val asli = BitmapFactory.decodeFile(mentah.absolutePath, BitmapFactory.Options().apply { inSampleSize = sampel })
                ?: error("Foto tidak terbaca")

            val putar = when (ExifInterface(mentah.absolutePath).getAttributeInt(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL)) {
                ExifInterface.ORIENTATION_ROTATE_90 -> 90f
                ExifInterface.ORIENTATION_ROTATE_180 -> 180f
                ExifInterface.ORIENTATION_ROTATE_270 -> 270f
                else -> 0f
            }
            val skala = SISI_MAKS.toFloat() / max(asli.width, asli.height)
            val m = Matrix().apply {
                if (skala < 1f) postScale(skala, skala)
                postRotate(putar)
                if (cerminkan) postScale(-1f, 1f)
            }
            val bmp = Bitmap.createBitmap(asli, 0, 0, asli.width, asli.height, m, true).copy(Bitmap.Config.ARGB_8888, true)
            if (bmp != asli) asli.recycle()

            if (baris.isNotEmpty()) cap(context, bmp, baris)

            val tujuan = berkasBaru(context)
            tujuan.writeBytes(kompres(bmp))
            bmp.recycle()
            mentah.delete()
            tujuan
        }

    private fun cap(context: Context, bmp: Bitmap, baris: List<String>) {
        val c = Canvas(bmp)
        val ukuran = bmp.width / 38f
        val huruf = runCatching { ResourcesCompat.getFont(context, R.font.inter_medium) }.getOrNull() ?: Typeface.DEFAULT_BOLD
        val p = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.WHITE; textSize = ukuran; typeface = huruf }
        val jarak = ukuran * 1.35f
        val tinggi = jarak * baris.size + ukuran
        val latar = Paint().apply { color = Color.argb(170, 14, 26, 51) }
        c.drawRect(0f, bmp.height - tinggi, bmp.width.toFloat(), bmp.height.toFloat(), latar)
        // Garis aksen biru di atas pita watermark.
        c.drawRect(0f, bmp.height - tinggi, bmp.width.toFloat(), bmp.height - tinggi + ukuran / 5, Paint().apply { color = Color.rgb(21, 73, 154) })
        baris.forEachIndexed { i, t ->
            c.drawText(t, ukuran * 0.8f, bmp.height - tinggi + ukuran * 0.6f + jarak * (i + 1) - ukuran * 0.25f, p)
        }
    }

    fun kompres(bmp: Bitmap, maks: Int = MAKS_BYTE): ByteArray {
        var kualitas = 86
        var kerja = bmp
        while (true) {
            val out = ByteArrayOutputStream()
            kerja.compress(Bitmap.CompressFormat.JPEG, kualitas, out)
            if (out.size() <= maks) return out.toByteArray()
            if (kualitas > 50) {
                kualitas -= 8
            } else {
                val kecil = Bitmap.createScaledBitmap(kerja, (kerja.width * 0.8f).toInt(), (kerja.height * 0.8f).toInt(), true)
                if (kerja != bmp) kerja.recycle()
                kerja = kecil
                kualitas = 78
            }
        }
    }

    /** Simpan PNG (tanda tangan) ke berkas foto lokal. */
    fun simpanPng(context: Context, bmp: Bitmap): File {
        val f = berkasBaru(context, "png")
        f.outputStream().use { bmp.compress(Bitmap.CompressFormat.PNG, 100, it) }
        return f
    }

    fun koordinat(lat: Double?, lng: Double?): String =
        if (lat == null || lng == null) "Koordinat tidak tersedia" else "%.6f, %.6f".format(Waktu.id, lat, lng)
}
