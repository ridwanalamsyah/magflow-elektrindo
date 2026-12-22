package id.magflow.fieldops.util

import android.content.Context
import android.os.Build
import id.magflow.fieldops.BuildConfig
import java.io.File

/**
 * Bila aplikasi tertutup sendiri, penyebabnya disimpan ke berkas dan dikirim ke kantor saat dibuka lagi.
 * Hanya jenis galat, versi aplikasi, dan versi Android; tanpa nama, akun, atau ID HP.
 */
object CatatGalat {
    private fun berkas(context: Context) = File(context.filesDir, "galat.txt")

    fun pasang(context: Context) {
        val lama = Thread.getDefaultUncaughtExceptionHandler()
        Thread.setDefaultUncaughtExceptionHandler { t, e ->
            runCatching {
                val inti = generateSequence(e) { it.cause }.last()
                val tempat = inti.stackTrace.firstOrNull { it.className.startsWith("id.magflow") } ?: inti.stackTrace.firstOrNull()
                berkas(context).writeText(
                    listOf("${inti.javaClass.name}: ${inti.message.orEmpty()}".lineSequence().first().take(500), tempat?.toString().orEmpty(), e.stackTraceToString().take(6000)).joinToString("\n"),
                )
            }
            lama?.uncaughtException(t, e)
        }
    }

    /** Pesan, lokasi, rincian dari galat terakhir yang belum terkirim. */
    fun baca(context: Context): Triple<String, String, String>? = runCatching {
        val f = berkas(context)
        if (!f.exists()) return null
        val b = f.readText().split("\n", limit = 3)
        Triple(b[0], b.getOrElse(1) { "" }, b.getOrElse(2) { "" })
    }.getOrNull()

    fun hapus(context: Context) { berkas(context).delete() }

    val versi: String get() = "${BuildConfig.VERSION_NAME} Android ${Build.VERSION.RELEASE}"
}
