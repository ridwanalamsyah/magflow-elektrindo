package id.magflow.fieldops.util

import android.Manifest
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import id.magflow.fieldops.MainActivity
import id.magflow.fieldops.R
import id.magflow.fieldops.data.Beranda
import id.magflow.fieldops.data.Sesi

object Notifikasi {
    private const val KANAL_UMUM = "umum"
    private const val KANAL_K3 = "k3"
    private const val KANAL_PENGINGAT = "pengingat"
    private const val ID_PENGINGAT = 7001

    fun siapkanKanal(context: Context) {
        val nm = context.getSystemService(NotificationManager::class.java)
        nm.createNotificationChannel(NotificationChannel(KANAL_UMUM, "Tugas & persetujuan", NotificationManager.IMPORTANCE_DEFAULT))
        nm.createNotificationChannel(NotificationChannel(KANAL_PENGINGAT, "Pengingat absen", NotificationManager.IMPORTANCE_DEFAULT))
        nm.createNotificationChannel(
            NotificationChannel(KANAL_K3, "Darurat & K3", NotificationManager.IMPORTANCE_HIGH).apply {
                description = "SOS, insiden, dan peringatan petir"
            },
        )
    }

    fun ingatkanAbsen(context: Context, judul: String, isi: String) {
        val buka = PendingIntent.getActivity(
            context, ID_PENGINGAT,
            Intent(context, MainActivity::class.java).putExtra("buka", "absen").addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
        )
        val n = NotificationCompat.Builder(context, KANAL_PENGINGAT)
            .setSmallIcon(R.drawable.ic_notif).setColor(0xFF15499A.toInt())
            .setContentTitle(judul).setContentText(isi).setStyle(NotificationCompat.BigTextStyle().bigText(isi))
            .setContentIntent(buka).setAutoCancel(true)
            // Pengingat yang tidak dibuka hilang sendiri supaya tidak menumpuk.
            .setTimeoutAfter(3 * 3600_000L)
            .build()
        if (android.os.Build.VERSION.SDK_INT >= 33 && ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return
        runCatching { NotificationManagerCompat.from(context).notify(ID_PENGINGAT, n) }
    }

    /** Tampilkan notifikasi server yang belum pernah ditampilkan di HP ini. */
    fun tampilkanBaru(context: Context, sesi: Sesi, b: Beranda) {
        if (ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED &&
            android.os.Build.VERSION.SDK_INT >= 33
        ) return
        val sudah = sesi.notifTerlihat
        val baru = b.notifikasi.filter { !it.dibaca && it.id !in sudah }
        if (baru.isEmpty()) return
        val buka = PendingIntent.getActivity(
            context, 0,
            Intent(context, MainActivity::class.java).putExtra("buka", "notifikasi").addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
        )
        val nm = NotificationManagerCompat.from(context)
        baru.take(5).forEach { n ->
            val kanal = if (n.kategori == "k3") KANAL_K3 else KANAL_UMUM
            val notif = NotificationCompat.Builder(context, kanal)
                .setSmallIcon(R.drawable.ic_notif)
                .setColor(0xFF15499A.toInt())
                .setContentTitle(n.judul)
                .setContentText(n.isi)
                .setStyle(NotificationCompat.BigTextStyle().bigText(n.isi))
                .setContentIntent(buka)
                .setAutoCancel(true)
                .setPriority(if (kanal == KANAL_K3) NotificationCompat.PRIORITY_HIGH else NotificationCompat.PRIORITY_DEFAULT)
                .build()
            runCatching { nm.notify(n.id.hashCode(), notif) }
        }
        sesi.notifTerlihat = sudah + baru.map { it.id }
    }
}
