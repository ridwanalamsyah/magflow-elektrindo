package id.magflow.fieldops.data

import android.content.Context
import androidx.work.BackoffPolicy
import androidx.work.Constraints
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.OutOfQuotaPolicy
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import androidx.work.workDataOf
import id.magflow.fieldops.MagflowApp
import id.magflow.fieldops.util.Notifikasi
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import java.io.File
import java.util.concurrent.TimeUnit

/**
 * Pengirim antrean. Urutan per kiriman: unggah foto yang belum terunggah → ganti path lokal
 * dengan path server → POST /api/hp/kirim dengan idKlien yang sama (aman bila terulang).
 */
class Sinkron(context: Context, params: WorkerParameters) : CoroutineWorker(context, params) {

    override suspend fun doWork(): Result {
        val w = (applicationContext as MagflowApp).wadah
        if (w.sesi.status.value != StatusSesi.AKTIF) return Result.success()
        val berkala = inputData.getBoolean(KUNCI_BERKALA, false)

        val hasil = kunci.withLock { kirimSemua(w.db, w.api) }

        if (berkala || hasil == HasilKirim.SELESAI) {
            if (w.repo.segarkan()) w.repo.beranda.value?.let { Notifikasi.tampilkanBaru(applicationContext, w.sesi, it) }
        }
        return when (hasil) {
            HasilKirim.COBA_LAGI -> if (berkala) Result.success() else Result.retry()
            else -> Result.success()
        }
    }

    companion object {
        private const val KUNCI_BERKALA = "berkala"
        private const val NAMA_SEKALI = "kirim-antrean"
        private const val NAMA_BERKALA = "pantau-berkala"
        private val kunci = Mutex()

        private val butuhJaringan = Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build()

        /**
         * Kirim antrean sekarang juga, tanpa menunggu WorkManager. Syarat jaringan WorkManager
         * butuh jaringan "tervalidasi"; di site dengan APN/portal terbatas server tetap terjangkau
         * walau Android menganggap tidak ada internet. Bila gagal, antrean latar tetap berjalan.
         */
        suspend fun kirimLangsung(context: Context): Boolean {
            val w = (context.applicationContext as MagflowApp).wadah
            if (w.sesi.status.value != StatusSesi.AKTIF) return false
            val hasil = kunci.withLock { kirimSemua(w.db, w.api) }
            if (hasil == HasilKirim.SELESAI) w.repo.segarkan()
            if (hasil == HasilKirim.COBA_LAGI) mintaKirim(context)
            return hasil != HasilKirim.COBA_LAGI
        }

        /** Kirim secepatnya begitu ada jaringan. */
        fun mintaKirim(context: Context) {
            val req = OneTimeWorkRequestBuilder<Sinkron>()
                .setConstraints(butuhJaringan)
                .setExpedited(OutOfQuotaPolicy.RUN_AS_NON_EXPEDITED_WORK_REQUEST)
                .setBackoffCriteria(BackoffPolicy.EXPONENTIAL, 20, TimeUnit.SECONDS)
                .build()
            WorkManager.getInstance(context).enqueueUniqueWork(NAMA_SEKALI, ExistingWorkPolicy.APPEND_OR_REPLACE, req)
        }

        /** Pantau setiap 15 menit: kirim sisa antrean dan ambil notifikasi baru. */
        fun jadwalkanBerkala(context: Context) {
            val req = PeriodicWorkRequestBuilder<Sinkron>(15, TimeUnit.MINUTES)
                .setConstraints(butuhJaringan)
                .setInputData(workDataOf(KUNCI_BERKALA to true))
                .build()
            WorkManager.getInstance(context).enqueueUniquePeriodicWork(NAMA_BERKALA, ExistingPeriodicWorkPolicy.UPDATE, req)
        }

        fun hentikanSemua(context: Context) {
            WorkManager.getInstance(context).cancelUniqueWork(NAMA_BERKALA)
            Pengingat.hentikan(context)
        }
    }
}

private enum class HasilKirim { SELESAI, COBA_LAGI, KOSONG }

private suspend fun kirimSemua(db: DbLapangan, api: Api): HasilKirim {
    val dao = db.kiriman()
    dao.pulihkanMacet()
    val daftar = dao.belumTerkirim()
    if (daftar.isEmpty()) return HasilKirim.KOSONG
    for (k in daftar) {
        dao.ubahStatus(k.idKlien, StatusKirim.MENGIRIM, null)
        try {
            val data = siapkanData(k, api, dao)
            val hasil = api.kirim(k.aksi, k.idKlien, data)
            dao.tandaiTerkirim(k.idKlien, hasil.toString(), System.currentTimeMillis())
            hapusFotoLokal(k)
        } catch (e: GalatApi) {
            when {
                e.permanen -> dao.ubahStatus(k.idKlien, StatusKirim.GAGAL, e.message, tambah = 1)
                else -> {
                    dao.ubahStatus(k.idKlien, StatusKirim.TERSIMPAN, if (e.jaringan) null else e.message, tambah = 1)
                    return HasilKirim.COBA_LAGI
                }
            }
        } catch (e: Exception) {
            dao.ubahStatus(k.idKlien, StatusKirim.GAGAL, "Data di HP rusak dan tidak bisa dikirim.", tambah = 1)
        }
    }
    dao.bersihkanLama(System.currentTimeMillis() - TimeUnit.DAYS.toMillis(30))
    return HasilKirim.SELESAI
}

private suspend fun siapkanData(k: Kiriman, api: Api, dao: KirimanDao): JsonObject {
    val data = JsonApi.parseToJsonElement(k.dataJson).jsonObject.toMutableMap()
    val foto = JsonApi.parseToJsonElement(k.fotoJson).jsonObject
    if (foto.isEmpty()) return JsonObject(data)
    val unggahan = JsonApi.parseToJsonElement(k.unggahanJson).jsonObject
        .mapValues { it.value.jsonPrimitive.content }.toMutableMap()

    suspend fun pathServer(lokal: String): String {
        unggahan[lokal]?.let { return it }
        val f = File(lokal)
        if (!f.exists()) throw GalatApi(422, "foto_hilang", "Foto untuk kiriman ini sudah terhapus dari HP. Ulangi pengisian.")
        val p = api.unggahFoto(f, k.folderFoto)
        unggahan[lokal] = p
        dao.simpanUnggahan(k.idKlien, JsonObject(unggahan.mapValues { JsonPrimitive(it.value) }).toString())
        return p
    }

    for ((field, nilai) in foto) {
        data[field] = when (nilai) {
            is JsonArray -> JsonArray(nilai.map { JsonPrimitive(pathServer(it.jsonPrimitive.content)) })
            else -> JsonPrimitive(pathServer(nilai.jsonPrimitive.content))
        } as JsonElement
    }
    return JsonObject(data)
}

private fun hapusFotoLokal(k: Kiriman) {
    runCatching {
        JsonApi.parseToJsonElement(k.fotoJson).jsonObject.values.forEach { v ->
            val paths = if (v is JsonArray) v.map { it.jsonPrimitive.content } else listOf(v.jsonPrimitive.content)
            paths.forEach { File(it).delete() }
        }
    }
}
