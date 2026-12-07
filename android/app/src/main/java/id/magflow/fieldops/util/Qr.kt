package id.magflow.fieldops.util

import android.graphics.Bitmap
import android.graphics.Color
import com.google.zxing.BarcodeFormat
import com.google.zxing.EncodeHintType
import com.google.zxing.qrcode.QRCodeWriter
import com.google.zxing.qrcode.decoder.ErrorCorrectionLevel

object Qr {
    fun buat(isi: String, ukuran: Int = 512, warna: Int = Color.rgb(14, 26, 51)): Bitmap {
        val m = QRCodeWriter().encode(
            isi, BarcodeFormat.QR_CODE, ukuran, ukuran,
            mapOf(EncodeHintType.MARGIN to 1, EncodeHintType.ERROR_CORRECTION to ErrorCorrectionLevel.M),
        )
        val px = IntArray(ukuran * ukuran) { i -> if (m[i % ukuran, i / ukuran]) warna else Color.WHITE }
        return Bitmap.createBitmap(px, ukuran, ukuran, Bitmap.Config.ARGB_8888)
    }
}
