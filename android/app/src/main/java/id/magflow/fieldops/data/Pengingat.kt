package id.magflow.fieldops.data

import android.content.Context
import androidx.work.CoroutineWorker
import androidx.work.ExistingWorkPolicy
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import androidx.work.workDataOf
import id.magflow.fieldops.MagflowApp
import id.magflow.fieldops.util.Notifikasi
import id.magflow.fieldops.util.Waktu
import kotlinx.coroutines.withTimeoutOrNull
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import java.time.DayOfWeek
import java.time.Duration
import java.time.LocalDate
import java.time.LocalTime
import java.time.ZonedDateTime
import java.util.concurrent.TimeUnit

/** Pengingat absen yang dihitung di HP, jadi tetap muncul tanpa sinyal. */
object AturanPengingat {
    enum class Jenis { MASUK, PULANG }

    const val SEBELUM_MASUK_MENIT = 15L
    const val SESUDAH_PULANG_MENIT = 10L

    /** Waktu pengingat berikutnya setelah `kini`. Minggu dilewati; shift lewat tengah malam hanya mendapat pengingat masuk. */
    fun berikut(kini: ZonedDateTime, jamMasuk: LocalTime, jamPulang: LocalTime): Pair<Jenis, ZonedDateTime> =
        (0L..8L).asSequence()
            .map { kini.toLocalDate().plusDays(it) }
            .filter { it.dayOfWeek != DayOfWeek.SUNDAY }
            .flatMap { hari ->
                buildList {
                    add(Jenis.MASUK to hari.atTime(jamMasuk).atZone(kini.zone).minusMinutes(SEBELUM_MASUK_MENIT))
                    if (jamPulang.isAfter(jamMasuk)) add(Jenis.PULANG to hari.atTime(jamPulang).atZone(kini.zone).plusMinutes(SESUDAH_PULANG_MENIT))
                }
            }
            .first { it.second.isAfter(kini) }

    /** Judul dan isi pengingat, atau null bila tidak perlu (sudah absen, sedang cuti, atau data hari ini belum ada). */
    fun pesan(jenis: Jenis, b: Beranda, hari: LocalDate, sudahDiAntrean: Set<String>): Pair<String, String>? {
        val site = b.site ?: return null
        val dataHariIni = runCatching { Waktu.tanggalIso(java.time.OffsetDateTime.parse(b.waktuServer).toInstant().toEpochMilli(), site.zonaWaktu) }.getOrNull() == hari.toString()
        val masuk = "masuk" in sudahDiAntrean || (dataHariIni && b.absenHariIni.masuk != null)
        val pulang = "pulang" in sudahDiAntrean || (dataHariIni && b.absenHariIni.pulang != null)
        val cuti = b.pengajuanSaya.any { it.status == "disetujui" && it.jenis != "lembur" && hari.toString() in it.mulai.take(10)..(it.selesai ?: it.mulai).take(10) }
        return when (jenis) {
            Jenis.MASUK -> if (masuk || cuti) null else "Jangan lupa absen masuk" to "Shift Anda di ${site.nama} mulai pukul ${site.jamMasuk.replace(':', '.')}."
            Jenis.PULANG -> when {
                !masuk || pulang -> null
                b.laporanHariIni == null -> "Waktunya absen pulang" to "Laporan harian juga belum dikirim. Keduanya bisa diisi tanpa sinyal."
                else -> "Waktunya absen pulang" to "Absen dari site sebelum Anda berangkat."
            }
        }
    }
}

class Pengingat(context: Context, params: WorkerParameters) : CoroutineWorker(context, params) {
    override suspend fun doWork(): Result {
        val w = (applicationContext as MagflowApp).wadah
        if (w.sesi.status.value != StatusSesi.AKTIF || !w.sesi.pengingatAbsen) return Result.success()
        val jenis = runCatching { AturanPengingat.Jenis.valueOf(inputData.getString(KUNCI_JENIS).orEmpty()) }.getOrNull()
        withTimeoutOrNull(12_000) { w.repo.segarkan() }
        val b = w.repo.beranda.value
        val site = b?.site
        if (jenis != null && site != null) {
            val kini = java.time.Instant.ofEpochMilli(w.sesi.waktuSekarang()).atZone(Waktu.zona(site.zonaWaktu))
            // HP yang lama mati bisa menjalankan pengingat berjam-jam kemudian; yang sudah basi tidak ditampilkan.
            val sasaran = inputData.getLong(KUNCI_SASARAN, 0L)
            val terlambat = Duration.between(java.time.Instant.ofEpochMilli(sasaran), kini.toInstant()).toMinutes()
            if (terlambat < BATAS_BASI_MENIT) {
                val antrean = w.db.kiriman().sejak(kini.toLocalDate().atStartOfDay(kini.zone).toInstant().toEpochMilli(), "absen")
                    .mapNotNull { k -> runCatching { JsonApi.parseToJsonElement(k.dataJson).jsonObject["jenis"]?.jsonPrimitive?.content }.getOrNull() }.toSet()
                AturanPengingat.pesan(jenis, b, kini.toLocalDate(), antrean)?.let { (judul, isi) -> Notifikasi.ingatkanAbsen(applicationContext, judul, isi) }
            }
        }
        jadwalkan(applicationContext, w)
        return Result.success()
    }

    companion object {
        private const val NAMA = "pengingat-absen"
        private const val KUNCI_JENIS = "jenis"
        private const val KUNCI_SASARAN = "sasaran"
        private const val BATAS_BASI_MENIT = 90L

        /** Menjadwalkan satu pengingat berikutnya; dipanggil lagi tiap data beranda berubah dan setiap pengingat selesai. */
        fun jadwalkan(context: Context, w: id.magflow.fieldops.Wadah) {
            val wm = WorkManager.getInstance(context)
            val site = w.repo.beranda.value?.site
            val masuk = runCatching { LocalTime.parse(site?.jamMasuk) }.getOrNull()
            val pulang = runCatching { LocalTime.parse(site?.jamPulang) }.getOrNull()
            if (!w.sesi.pengingatAbsen || site == null || masuk == null || pulang == null) {
                wm.cancelUniqueWork(NAMA)
                return
            }
            val kini = java.time.Instant.ofEpochMilli(w.sesi.waktuSekarang()).atZone(Waktu.zona(site.zonaWaktu))
            val (jenis, waktu) = AturanPengingat.berikut(kini, masuk, pulang)
            val req = OneTimeWorkRequestBuilder<Pengingat>()
                .setInitialDelay(Duration.between(kini, waktu).toMillis(), TimeUnit.MILLISECONDS)
                .setInputData(workDataOf(KUNCI_JENIS to jenis.name, KUNCI_SASARAN to waktu.toInstant().toEpochMilli()))
                .build()
            wm.enqueueUniqueWork(NAMA, ExistingWorkPolicy.REPLACE, req)
        }

        fun hentikan(context: Context) {
            WorkManager.getInstance(context).cancelUniqueWork(NAMA)
        }
    }
}
