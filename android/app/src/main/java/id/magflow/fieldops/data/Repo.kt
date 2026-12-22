package id.magflow.fieldops.data

import android.content.Context
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import java.io.File
import java.util.UUID

/** Keadaan pemuatan beranda untuk ditampilkan di layar. */
data class StatusMuat(val memuat: Boolean = false, val galat: String? = null, val terakhir: Long = 0L)

/**
 * Satu sumber data aplikasi: beranda dari server (disimpan ke berkas agar tetap tampil tanpa sinyal)
 * dan antrean kiriman lokal yang dikirim oleh [Sinkron].
 */
class Repo(private val context: Context, private val sesi: Sesi, private val api: Api, private val db: DbLapangan) {
    private val berkasCache = File(context.filesDir, "beranda.json")
    private val kunciMuat = Mutex()
    private val latar = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private val prakiraan = PrakiraanCuaca(context)

    private val _beranda = MutableStateFlow(bacaCache())
    val beranda: StateFlow<Beranda?> = _beranda.asStateFlow()

    private val _status = MutableStateFlow(StatusMuat(terakhir = if (berkasCache.exists()) berkasCache.lastModified() else 0L))
    val status: StateFlow<StatusMuat> = _status.asStateFlow()

    private fun bacaCache(): Beranda? = runCatching {
        if (!berkasCache.exists()) null else JsonApi.decodeFromString(Beranda.serializer(), berkasCache.readText())
    }.getOrNull()

    init {
        // Sesi bisa berakhir tanpa tombol Keluar (token dicabut server). Data pemilik lama tidak boleh tersisa untuk pengguna berikutnya.
        latar.launch { sesi.status.collect { if (it == StatusSesi.KELUAR) bersihkanDataAkun() } }
    }

    /** Ambil ulang beranda. Gagal jaringan tidak menghapus data lama. */
    suspend fun segarkan(): Boolean = kunciMuat.withLock {
        _status.value = _status.value.copy(memuat = true, galat = null)
        return try {
            val teks = api.berandaMentah()
            val mentah = JsonApi.decodeFromString(Beranda.serializer(), teks)
            // Data kerja tampil dulu; cuaca cadangan menyusul bila server tidak mengirimnya.
            if (mentah.cuaca == null) _beranda.value = mentah.copy(cuaca = _beranda.value?.cuaca?.takeIf { _beranda.value?.site?.id == mentah.site?.id })
            val b = prakiraan.lengkapi(mentah)
            if (sesi.status.value == StatusSesi.KELUAR) { bersihkanDataAkun(); return false }
            berkasCache.writeText(if (b === mentah) teks else JsonApi.encodeToString(Beranda.serializer(), b))
            _beranda.value = b
            _status.value = StatusMuat(memuat = false, galat = null, terakhir = System.currentTimeMillis())
            true
        } catch (e: GalatApi) {
            _status.value = _status.value.copy(memuat = false, galat = e.message)
            false
        } catch (e: Exception) {
            _status.value = _status.value.copy(memuat = false, galat = "Data dari server tidak terbaca. Perbarui aplikasi bila berulang.")
            false
        }
    }

    private fun bersihkanDataAkun() {
        berkasCache.delete()
        _beranda.value = null
        _status.value = StatusMuat()
        File(context.cacheDir, "dokumen").deleteRecursively()
    }

    // ------------------------------------------------------------------ antrean kiriman

    val antrean: Flow<List<Kiriman>> = db.kiriman().semua()
    val jumlahMenunggu: Flow<Int> = db.kiriman().jumlahMenunggu()
    val jumlahMengirim: Flow<Int> = db.kiriman().jumlahMengirim()
    val jumlahGagal: Flow<Int> = db.kiriman().jumlahGagal()
    fun pantau(idKlien: String): Flow<Kiriman?> = db.kiriman().pantau(idKlien)

    /**
     * Simpan kiriman ke HP lalu minta dikirim. `foto` memetakan nama field ke berkas lokal:
     * daftar untuk field array (mis. fotoSebelum), satu berkas untuk field tunggal (mis. fotoPath).
     */
    suspend fun antre(
        aksi: String,
        judul: String,
        data: JsonObject,
        fotoDaftar: Map<String, List<File>> = emptyMap(),
        fotoTunggal: Map<String, File> = emptyMap(),
        folder: String = "laporan",
    ): String {
        val id = UUID.randomUUID().toString()
        val foto = buildMap<String, JsonElement> {
            fotoDaftar.forEach { (k, v) -> put(k, JsonArray(v.map { JsonPrimitive(it.absolutePath) })) }
            fotoTunggal.forEach { (k, v) -> put(k, JsonPrimitive(v.absolutePath)) }
        }
        db.kiriman().tambah(
            Kiriman(
                idKlien = id,
                aksi = aksi,
                judul = judul,
                dataJson = data.toString(),
                fotoJson = JsonObject(foto).toString(),
                folderFoto = folder,
            ),
        )
        kirimSekarang()
        return id
    }

    /**
     * Langsung kirim selama aplikasi terbuka. Pengirim latar tetap dijadwalkan sebagai cadangan
     * bila aplikasi ditutup atau sinyal belum ada.
     */
    private fun kirimSekarang() {
        Sinkron.mintaKirim(context)
        latar.launch { runCatching { Sinkron.kirimLangsung(context) } }
    }

    suspend fun cobaLagi(idKlien: String) {
        db.kiriman().cobaLagi(idKlien)
        kirimSekarang()
    }

    /** True bila kiriman berhasil dibatalkan sebelum sempat dikirim. */
    suspend fun batalkanBelumKirim(idKlien: String): Boolean = db.kiriman().batalkan(idKlien) > 0

    suspend fun hapusGagal(idKlien: String) = db.kiriman().hapusGagal(idKlien)

    suspend fun adaBelumTerkirim(): Boolean = db.kiriman().belumTerkirim().isNotEmpty()

    /** Keluar akun: token & cache dihapus. Antrean yang belum terkirim dipertahankan sampai pemiliknya masuk lagi. */
    suspend fun keluar() {
        api.keluar()
        sesi.keluar()
        bersihkanDataAkun()
    }
}
