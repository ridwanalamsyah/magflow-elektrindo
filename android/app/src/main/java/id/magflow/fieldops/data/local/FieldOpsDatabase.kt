package id.magflow.fieldops.data.local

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

@Entity(tableName = "sync_queue")
data class SyncQueueEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val aksi: String,
    val payloadJson: String,
    val localPhotoPaths: String = "",
    val photoFolder: String = "laporan",
    val createdAtEpoch: Long = System.currentTimeMillis(),
    val status: String = "PENDING", // PENDING, SYNCED, FAILED
    val lastError: String? = null,
)

@Entity(tableName = "attendance_logs")
data class AttendanceEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val jenis: String, // masuk | pulang
    val waktuWib: String,
    val tanggalLabel: String,
    val siteName: String,
    val lat: Double,
    val lng: Double,
    val accuracyMeters: Float,
    val distanceMeters: Int,
    val insideGeofence: Boolean,
    val faceScore: Int,
    val apdComplete: Boolean,
    val outOfAreaReason: String = "",
    val synced: Boolean = false,
)

@Entity(tableName = "daily_reports")
data class DailyReportEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val tanggalLabel: String,
    val progresPersen: Int,
    val uraian: String,
    val fotoSebelumPath: String,
    val fotoProgresPath: String,
    val fotoSesudahPath: String,
    val status: String = "Dikirim",
    val synced: Boolean = false,
)

@Entity(tableName = "test_records")
data class TestRecordEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val kodeVerif: String,
    val judul: String,
    val siteName: String,
    val alatUkur: String,
    val saksiKlien: String,
    val hasilRingkas: String,
    val lulus: Boolean,
    val pdfPath: String = "",
    val createdAtEpoch: Long = System.currentTimeMillis(),
    val synced: Boolean = false,
)

@Dao
interface FieldOpsDao {
    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertQueue(item: SyncQueueEntity): Long

    @Query("SELECT * FROM sync_queue WHERE status != 'SYNCED' ORDER BY createdAtEpoch ASC")
    suspend fun getPendingQueue(): List<SyncQueueEntity>

    @Query("SELECT COUNT(*) FROM sync_queue WHERE status != 'SYNCED'")
    fun observePendingCount(): Flow<Int>

    @Query("UPDATE sync_queue SET status = :status, lastError = :err WHERE id = :id")
    suspend fun updateQueueStatus(id: Long, status: String, err: String? = null)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertAttendance(item: AttendanceEntity): Long

    @Query("SELECT * FROM attendance_logs ORDER BY id DESC LIMIT 20")
    fun observeAttendance(): Flow<List<AttendanceEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertReport(item: DailyReportEntity): Long

    @Query("SELECT * FROM daily_reports ORDER BY id DESC LIMIT 15")
    fun observeReports(): Flow<List<DailyReportEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertTestRecord(item: TestRecordEntity): Long

    @Query("SELECT * FROM test_records ORDER BY id DESC LIMIT 20")
    fun observeTestRecords(): Flow<List<TestRecordEntity>>
}

@Database(
    entities = [
        SyncQueueEntity::class,
        AttendanceEntity::class,
        DailyReportEntity::class,
        TestRecordEntity::class,
    ],
    version = 1,
    exportSchema = false,
)
abstract class FieldOpsDatabase : RoomDatabase() {
    abstract fun dao(): FieldOpsDao

    companion object {
        @Volatile
        private var INSTANCE: FieldOpsDatabase? = null

        fun getInstance(context: Context): FieldOpsDatabase {
            return INSTANCE ?: synchronized(this) {
                INSTANCE ?: Room.databaseBuilder(
                    context.applicationContext,
                    FieldOpsDatabase::class.java,
                    "magflow_fieldops_v2.db"
                ).fallbackToDestructiveMigration().build().also { INSTANCE = it }
            }
        }
    }
}
