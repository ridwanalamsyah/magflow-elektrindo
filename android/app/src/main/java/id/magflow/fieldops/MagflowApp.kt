package id.magflow.fieldops

import android.app.Application
import androidx.work.Configuration
import androidx.work.WorkManager
import id.magflow.fieldops.data.Api
import id.magflow.fieldops.data.DbLapangan
import id.magflow.fieldops.data.Repo
import id.magflow.fieldops.data.Sesi
import id.magflow.fieldops.util.CatatGalat
import id.magflow.fieldops.util.Notifikasi
import kotlinx.coroutines.launch

/** Wadah dependensi satu aplikasi. */
class Wadah(app: Application) {
    val sesi = Sesi(app)
    val api = Api(sesi)
    val db = DbLapangan.dari(app)
    val repo = Repo(app, sesi, api, db)

    /** Cakupan hidup aplikasi: tugas singkat yang harus selesai walau layar ditutup (mis. jeda batal 5 detik). */
    val cakupan = kotlinx.coroutines.CoroutineScope(kotlinx.coroutines.SupervisorJob() + kotlinx.coroutines.Dispatchers.Main)
}

class MagflowApp : Application(), Configuration.Provider {
    lateinit var wadah: Wadah
        private set

    override val workManagerConfiguration: Configuration
        get() = Configuration.Builder().setMinimumLoggingLevel(android.util.Log.WARN).build()

    override fun onCreate() {
        super.onCreate()
        CatatGalat.pasang(this)
        wadah = Wadah(this)
        WorkManager.initialize(this, workManagerConfiguration)
        Notifikasi.siapkanKanal(this)
        // Basis data lama (versi PWA-hybrid) tidak dipakai lagi.
        deleteDatabase("magflow_fieldops_v2.db")
        CatatGalat.baca(this)?.let { (pesan, lokasi, rincian) ->
            wadah.cakupan.launch { if (wadah.api.laporkanGalat(pesan, lokasi, rincian, CatatGalat.versi)) CatatGalat.hapus(this@MagflowApp) }
        }
    }
}
