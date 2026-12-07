package id.magflow.fieldops.util

import android.content.Context
import android.os.Build
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.provider.Settings

object Perangkat {
    /** Pengguna mematikan animasi sistem (aksesibilitas) → animasi dipendekkan/ditiadakan. */
    fun gerakDikurangi(context: Context): Boolean =
        Settings.Global.getFloat(context.contentResolver, Settings.Global.ANIMATOR_DURATION_SCALE, 1f) == 0f

    private fun vibrator(context: Context): Vibrator? =
        if (Build.VERSION.SDK_INT >= 31) context.getSystemService(VibratorManager::class.java)?.defaultVibrator
        else @Suppress("DEPRECATION") context.getSystemService(Vibrator::class.java)

    fun getarKonfirmasi(context: Context) {
        vibrator(context)?.vibrate(VibrationEffect.createOneShot(40, VibrationEffect.DEFAULT_AMPLITUDE))
    }

    fun getarPeringatan(context: Context) {
        vibrator(context)?.vibrate(VibrationEffect.createWaveform(longArrayOf(0, 120, 80, 120), -1))
    }
}

/** Ada jaringan internet aktif saat ini. */
fun adaJaringan(context: Context): Boolean {
    val cm = context.getSystemService(android.net.ConnectivityManager::class.java) ?: return false
    val cap = cm.getNetworkCapabilities(cm.activeNetwork) ?: return false
    return cap.hasCapability(android.net.NetworkCapabilities.NET_CAPABILITY_INTERNET) &&
        cap.hasCapability(android.net.NetworkCapabilities.NET_CAPABILITY_VALIDATED)
}
