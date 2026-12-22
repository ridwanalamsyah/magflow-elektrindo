package id.magflow.fieldops

import android.Manifest
import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.os.SystemClock
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.fragment.app.FragmentActivity
import androidx.lifecycle.DefaultLifecycleObserver
import androidx.lifecycle.LifecycleOwner
import androidx.lifecycle.ProcessLifecycleOwner
import id.magflow.fieldops.data.StatusSesi
import id.magflow.fieldops.ui.Aplikasi
import id.magflow.fieldops.ui.Kunci
import id.magflow.fieldops.ui.tema.TemaMagflow
import id.magflow.fieldops.ui.komponen.punyaIzin
import kotlinx.coroutines.flow.MutableStateFlow

class MainActivity : FragmentActivity() {
    private val bukaDari = MutableStateFlow<String?>(null)
    private val izinNotif = registerForActivityResult(ActivityResultContracts.RequestPermission()) {}

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        // Kepala layar navy berfoto: ikon bilah status putih; bilah navigasi terang di atas tab bar putih.
        enableEdgeToEdge(
            statusBarStyle = androidx.activity.SystemBarStyle.dark(android.graphics.Color.TRANSPARENT),
            navigationBarStyle = androidx.activity.SystemBarStyle.light(android.graphics.Color.TRANSPARENT, android.graphics.Color.TRANSPARENT),
        )
        val w = (application as MagflowApp).wadah
        bukaDari.value = intent?.getStringExtra("buka")

        ProcessLifecycleOwner.get().lifecycle.addObserver(object : DefaultLifecycleObserver {
            override fun onStop(owner: LifecycleOwner) { Kunci.ditinggal = SystemClock.elapsedRealtime() }
            override fun onStart(owner: LifecycleOwner) {
                val lama = SystemClock.elapsedRealtime() - Kunci.ditinggal
                if (Kunci.ditinggal > 0 && lama > Kunci.BATAS_MS && w.sesi.adaPin) Kunci.kunci()
            }
        })

        setContent {
            val lapangan by w.sesi.modeLapangan.collectAsState()
            val status by w.sesi.status.collectAsState()
            TemaMagflow(lapangan) {
                Aplikasi(w, bukaDari) {
                    if (status == StatusSesi.AKTIF && Build.VERSION.SDK_INT >= 33 && !punyaIzin(this, Manifest.permission.POST_NOTIFICATIONS)) {
                        izinNotif.launch(Manifest.permission.POST_NOTIFICATIONS)
                    }
                }
            }
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        intent.getStringExtra("buka")?.let { bukaDari.value = it }
    }
}
