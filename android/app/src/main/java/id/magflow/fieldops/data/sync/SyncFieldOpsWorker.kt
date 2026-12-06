package id.magflow.fieldops.data.sync

import android.content.Context
import androidx.work.Constraints
import androidx.work.CoroutineWorker
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import id.magflow.fieldops.data.local.FieldOpsDatabase
import id.magflow.fieldops.data.remote.MagflowApiClient
import org.json.JSONArray
import org.json.JSONObject
import java.io.File

/**
 * WorkManager worker untuk menyinkronkan antrean offline (absen, laporan, K3, hasil uji)
 * secara otomatis ke server PT. Magflow Elektrindo Persada segera setelah sinyal kembali.
 */
class SyncFieldOpsWorker(
    appContext: Context,
    workerParams: WorkerParameters,
) : CoroutineWorker(appContext, workerParams) {

    override suspend fun doWork(): Result {
        val db = FieldOpsDatabase.getInstance(applicationContext)
        val dao = db.dao()
        val api = MagflowApiClient(applicationContext)
        val pending = dao.getPendingQueue()
        if (pending.isEmpty()) return Result.success()

        var anyRetry = false
        for (item in pending) {
            try {
                val payload = JSONObject(item.payloadJson)
                if (item.localPhotoPaths.isNotBlank()) {
                    val paths = item.localPhotoPaths.split("|").filter { it.isNotBlank() }
                    val uploadedUrls = JSONArray()
                    for (p in paths) {
                        val f = File(p)
                        if (f.exists()) {
                            val up = api.uploadPhoto(f, item.photoFolder)
                            up.getOrNull()?.let { uploadedUrls.put(it) }
                        }
                    }
                    if (uploadedUrls.length() > 0) {
                        payload.put("fotoUrls", uploadedUrls)
                    }
                }

                val res = api.sendMutation(item.aksi, payload)
                if (res.isSuccess) {
                    dao.updateQueueStatus(item.id, "SYNCED", null)
                } else {
                    anyRetry = true
                    dao.updateQueueStatus(item.id, "FAILED", res.exceptionOrNull()?.message)
                }
            } catch (e: Exception) {
                anyRetry = true
                dao.updateQueueStatus(item.id, "FAILED", e.message)
            }
        }
        return if (anyRetry) Result.retry() else Result.success()
    }

    companion object {
        fun enqueueNow(context: Context) {
            val constraints = Constraints.Builder()
                .setRequiredNetworkType(NetworkType.CONNECTED)
                .build()
            val req = OneTimeWorkRequestBuilder<SyncFieldOpsWorker>()
                .setConstraints(constraints)
                .build()
            WorkManager.getInstance(context).enqueueUniqueWork(
                "magflow_fieldops_sync",
                ExistingWorkPolicy.APPEND_OR_REPLACE,
                req
            )
        }
    }
}
