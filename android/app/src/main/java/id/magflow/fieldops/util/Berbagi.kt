package id.magflow.fieldops.util

import android.content.Context
import android.content.Intent
import androidx.core.content.FileProvider
import java.io.File

object Berbagi {
    /** Bagikan berkas (PDF) lewat aplikasi lain, misalnya WhatsApp atau email. */
    fun berkas(context: Context, f: File, mime: String, judul: String) {
        val uri = FileProvider.getUriForFile(context, "${context.packageName}.berkas", f)
        val kirim = Intent(Intent.ACTION_SEND).apply {
            type = mime
            putExtra(Intent.EXTRA_STREAM, uri)
            putExtra(Intent.EXTRA_SUBJECT, judul)
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        context.startActivity(Intent.createChooser(kirim, judul).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }

    fun teks(context: Context, isi: String, judul: String) {
        val kirim = Intent(Intent.ACTION_SEND).apply { type = "text/plain"; putExtra(Intent.EXTRA_TEXT, isi) }
        context.startActivity(Intent.createChooser(kirim, judul).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }
}
