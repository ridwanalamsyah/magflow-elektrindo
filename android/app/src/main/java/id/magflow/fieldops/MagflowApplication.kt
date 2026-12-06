package id.magflow.fieldops

import android.app.Application
import id.magflow.fieldops.data.local.FieldOpsDatabase
import id.magflow.fieldops.data.remote.MagflowApiClient
import id.magflow.fieldops.data.sync.SyncFieldOpsWorker

class MagflowApplication : Application() {
    lateinit var db: FieldOpsDatabase
        private set
    lateinit var api: MagflowApiClient
        private set

    override fun onCreate() {
        super.onCreate()
        db = FieldOpsDatabase.getInstance(this)
        api = MagflowApiClient(this)
        SyncFieldOpsWorker.enqueueNow(this)
    }
}
