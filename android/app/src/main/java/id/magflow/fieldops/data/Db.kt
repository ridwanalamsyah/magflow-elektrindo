package id.magflow.fieldops.data

import android.content.Context
import androidx.room.Dao
import androidx.room.Database
import androidx.room.Entity
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.PrimaryKey
import androidx.room.Query
import androidx.room.Room
import androidx.room.RoomDatabase
import kotlinx.coroutines.flow.Flow

/** Status kiriman sesuai PRD: tersimpan di HP → sedang dikirim → terkirim (atau gagal dengan alasan). */
object StatusKirim {
    const val TERSIMPAN = "tersimpan"
    const val MENGIRIM = "mengirim"
    const val TERKIRIM = "terkirim"
    const val GAGAL = "gagal"
}

/**
 * Satu kiriman di antrean HP. Data tidak pernah dihapus sebelum terkirim.
 * - `dataJson`: isi `data` untuk POST /api/hp/kirim (path foto masih kosong).
 * - `fotoJson`: {"namaField": ["/path/lokal.jpg", ...]} untuk diunggah lebih dulu.
 * - `unggahanJson`: {"/path/lokal.jpg": "folder/emp/uuid.jpg"} foto yang sudah terunggah.
 */
@Entity(tableName = "antrean")
data class Kiriman(
    @PrimaryKey val idKlien: String,
    val aksi: String,
    val judul: String,
    val dataJson: String,
    val fotoJson: String = "{}",
    val folderFoto: String = "laporan",
    val unggahanJson: String = "{}",
    val status: String = StatusKirim.TERSIMPAN,
    val percobaan: Int = 0,
    val galat: String? = null,
    val hasilJson: String? = null,
    val dibuat: Long = System.currentTimeMillis(),
    val terkirim: Long? = null,
)

@Dao
interface KirimanDao {
    @Insert(onConflict = OnConflictStrategy.ABORT)
    suspend fun tambah(k: Kiriman)

    @Query("SELECT * FROM antrean WHERE status IN ('tersimpan','mengirim') ORDER BY dibuat ASC")
    suspend fun belumTerkirim(): List<Kiriman>

    @Query("SELECT * FROM antrean ORDER BY dibuat DESC LIMIT 100")
    fun semua(): Flow<List<Kiriman>>

    @Query("SELECT * FROM antrean WHERE idKlien = :id")
    fun pantau(id: String): Flow<Kiriman?>

    @Query("SELECT COUNT(*) FROM antrean WHERE status IN ('tersimpan','mengirim')")
    fun jumlahMenunggu(): Flow<Int>

    @Query("SELECT * FROM antrean WHERE dibuat >= :sejak AND aksi = :aksi AND status <> 'gagal'")
    suspend fun sejak(sejak: Long, aksi: String): List<Kiriman>

    @Query("SELECT COUNT(*) FROM antrean WHERE status = 'mengirim'")
    fun jumlahMengirim(): Flow<Int>

    @Query("SELECT COUNT(*) FROM antrean WHERE status = 'gagal'")
    fun jumlahGagal(): Flow<Int>

    @Query("UPDATE antrean SET status = :status, galat = :galat, percobaan = percobaan + :tambah WHERE idKlien = :id")
    suspend fun ubahStatus(id: String, status: String, galat: String?, tambah: Int = 0)

    @Query("UPDATE antrean SET unggahanJson = :json WHERE idKlien = :id")
    suspend fun simpanUnggahan(id: String, json: String)

    @Query("UPDATE antrean SET status = 'terkirim', galat = NULL, hasilJson = :hasil, terkirim = :waktu WHERE idKlien = :id")
    suspend fun tandaiTerkirim(id: String, hasil: String, waktu: Long)

    @Query("UPDATE antrean SET status = 'tersimpan', galat = NULL WHERE idKlien = :id AND status = 'gagal'")
    suspend fun cobaLagi(id: String)

    @Query("UPDATE antrean SET status = 'tersimpan' WHERE status = 'mengirim'")
    suspend fun pulihkanMacet()

    /** Batalkan kiriman yang belum mulai dikirim. Mengembalikan jumlah baris terhapus. */
    @Query("DELETE FROM antrean WHERE idKlien = :id AND status = 'tersimpan'")
    suspend fun batalkan(id: String): Int

    @Query("DELETE FROM antrean WHERE idKlien = :id AND status = 'gagal'")
    suspend fun hapusGagal(id: String)

    @Query("DELETE FROM antrean WHERE status = 'terkirim' AND terkirim < :batas")
    suspend fun bersihkanLama(batas: Long)
}

@Database(entities = [Kiriman::class], version = 1, exportSchema = true)
abstract class DbLapangan : RoomDatabase() {
    abstract fun kiriman(): KirimanDao

    companion object {
        @Volatile private var instans: DbLapangan? = null

        fun dari(context: Context): DbLapangan = instans ?: synchronized(this) {
            instans ?: Room.databaseBuilder(context.applicationContext, DbLapangan::class.java, "lapangan.db")
                // Migrasi skema berikutnya wajib eksplisit (addMigrations) agar antrean tidak pernah hilang.
                .build()
                .also { instans = it }
        }
    }
}
