package id.magflow.fieldops.util

import android.graphics.PointF
import com.google.mlkit.vision.face.Face
import com.google.mlkit.vision.face.FaceContour
import com.google.mlkit.vision.face.FaceDetection
import com.google.mlkit.vision.face.FaceDetector
import com.google.mlkit.vision.face.FaceDetectorOptions
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.sin
import kotlin.math.sqrt

/**
 * Ciri wajah dari kontur ML Kit (versi "kontur-v1"): titik kontur dinormalkan terhadap
 * pusat & jarak kedua mata lalu diluruskan menurut kemiringan kepala. Foto wajah tidak disimpan;
 * yang disimpan hanya vektor angka (terenkripsi di HP, dan di server untuk HR).
 */
object Wajah {
    const val AMBANG_COCOK = 0.82f
    const val MAKS_PERCOBAAN = 3

    fun detektor(): FaceDetector = FaceDetection.getClient(
        FaceDetectorOptions.Builder()
            .setPerformanceMode(FaceDetectorOptions.PERFORMANCE_MODE_ACCURATE)
            .setContourMode(FaceDetectorOptions.CONTOUR_MODE_ALL)
            .setClassificationMode(FaceDetectorOptions.CLASSIFICATION_MODE_ALL)
            .setMinFaceSize(0.35f)
            .build(),
    )

    private val KONTUR = intArrayOf(
        FaceContour.FACE, FaceContour.LEFT_EYEBROW_TOP, FaceContour.RIGHT_EYEBROW_TOP,
        FaceContour.LEFT_EYE, FaceContour.RIGHT_EYE, FaceContour.NOSE_BRIDGE, FaceContour.NOSE_BOTTOM,
        FaceContour.UPPER_LIP_TOP, FaceContour.LOWER_LIP_BOTTOM,
    )

    /** Sudut kepala sesuai urutan pendaftaran: depan, kiri, kanan (yaw dalam derajat). */
    fun sudut(face: Face): String = when {
        face.headEulerAngleY > 18 -> "kiri"
        face.headEulerAngleY < -18 -> "kanan"
        else -> "depan"
    }

    fun lurus(face: Face): Boolean = kotlin.math.abs(face.headEulerAngleY) < 12 && kotlin.math.abs(face.headEulerAngleZ) < 12

    fun vektor(face: Face): FloatArray? {
        val mataKiri = face.getContour(FaceContour.LEFT_EYE)?.points ?: return null
        val mataKanan = face.getContour(FaceContour.RIGHT_EYE)?.points ?: return null
        if (mataKiri.isEmpty() || mataKanan.isEmpty()) return null
        val a = pusat(mataKiri)
        val b = pusat(mataKanan)
        val io = jarak(a, b).takeIf { it > 1f } ?: return null
        val tengah = PointF((a.x + b.x) / 2, (a.y + b.y) / 2)
        val rot = -atan2(b.y - a.y, b.x - a.x)
        val hasil = ArrayList<Float>(260)
        for (k in KONTUR) {
            val titik = face.getContour(k)?.points ?: return null
            for (p in titik) {
                val dx = (p.x - tengah.x) / io
                val dy = (p.y - tengah.y) / io
                hasil.add((dx * cos(rot) - dy * sin(rot)).toFloat())
                hasil.add((dx * sin(rot) + dy * cos(rot)).toFloat())
            }
        }
        return if (hasil.size in 16..512) hasil.toFloatArray() else null
    }

    /** Kemiripan 0..1 (1 = identik) dari jarak rata-rata antar titik. */
    fun kemiripan(x: FloatArray, y: FloatArray): Float {
        if (x.size != y.size || x.isEmpty()) return 0f
        var jumlah = 0.0
        for (i in x.indices step 2) {
            val dx = x[i] - y[i]
            val dy = x[i + 1] - y[i + 1]
            jumlah += sqrt((dx * dx + dy * dy).toDouble())
        }
        val rata = jumlah / (x.size / 2)
        return (1.0 / (1.0 + rata * 4.0)).toFloat()
    }

    /** Skor terbaik terhadap semua sudut terdaftar. */
    fun skor(v: FloatArray, terdaftar: Collection<FloatArray>): Float = terdaftar.maxOfOrNull { kemiripan(v, it) } ?: 0f

    private fun pusat(p: List<PointF>) = PointF(p.map { it.x }.average().toFloat(), p.map { it.y }.average().toFloat())
    private fun jarak(a: PointF, b: PointF) = sqrt((a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y))
}

/** Deteksi kedip: mata terbuka → tertutup → terbuka. Mencegah pemakaian foto cetak. */
class DeteksiKedip {
    private var tahap = 0
    val selesai get() = tahap >= 2

    fun umpan(face: Face) {
        val ki = face.leftEyeOpenProbability ?: return
        val ka = face.rightEyeOpenProbability ?: return
        val buka = ki > 0.7f && ka > 0.7f
        val tutup = ki < 0.25f && ka < 0.25f
        tahap = when {
            tahap == 0 && buka -> 1
            tahap == 1 && tutup -> 2
            else -> tahap
        }
    }

    fun ulang() { tahap = 0 }
}
