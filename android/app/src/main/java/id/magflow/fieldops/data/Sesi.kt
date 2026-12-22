package id.magflow.fieldops.data

import android.annotation.SuppressLint
import android.content.Context
import android.os.Build
import android.provider.Settings
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import java.security.SecureRandom
import javax.crypto.SecretKeyFactory
import javax.crypto.spec.PBEKeySpec

/** Status akses aplikasi di HP ini. */
enum class StatusSesi { KELUAR, PERANGKAT_MENUNGGU, AKTIF }

/**
 * Sesi pengguna di HP: token (terenkripsi), status perangkat, PIN, dan preferensi.
 */
class Sesi(private val context: Context) {
    private val brankas = Brankas(context)
    private val prefs = context.getSharedPreferences("sesi_magflow", Context.MODE_PRIVATE)

    private val _status = MutableStateFlow(hitungStatus())
    val status: StateFlow<StatusSesi> = _status

    private val _modeLapangan = MutableStateFlow(prefs.getBoolean("mode_lapangan", false))
    val modeLapangan: StateFlow<Boolean> = _modeLapangan

    /** ANDROID_ID stabil per HP + aplikasi, tetap sama setelah pasang ulang → satu HP per akun. */
    @SuppressLint("HardwareIds")
    val perangkatId: String =
        Settings.Secure.getString(context.contentResolver, Settings.Secure.ANDROID_ID) ?: "tanpa-id"

    val namaPerangkat: String = "${Build.MANUFACTURER.replaceFirstChar { it.uppercase() }} ${Build.MODEL}"

    private fun hitungStatus(): StatusSesi = when {
        brankas.baca("refresh") == null -> StatusSesi.KELUAR
        prefs.getBoolean("perangkat_menunggu", false) -> StatusSesi.PERANGKAT_MENUNGGU
        else -> StatusSesi.AKTIF
    }

    val accessToken: String? get() = brankas.baca("access")
    val refreshToken: String? get() = brankas.baca("refresh")
    val kedaluwarsa: Long get() = prefs.getLong("kedaluwarsa", 0L)

    fun simpanToken(access: String, refresh: String, kedaluwarsaDetik: Long) {
        brankas.simpan("access", access)
        brankas.simpan("refresh", refresh)
        prefs.edit().putLong("kedaluwarsa", kedaluwarsaDetik).apply()
    }

    fun setPerangkatMenunggu(menunggu: Boolean) {
        prefs.edit().putBoolean("perangkat_menunggu", menunggu).apply()
        _status.value = hitungStatus()
    }

    fun segarkanStatus() {
        _status.value = hitungStatus()
    }

    /** Keluar: hapus token, PIN, wajah, dan cache. Antrean yang belum terkirim tetap dijaga oleh pemanggil. */
    fun keluar() {
        brankas.hapusSemua()
        prefs.edit().clear().apply()
        _modeLapangan.value = false
        _status.value = StatusSesi.KELUAR
    }

    // ---------------------------------------------------------------- PIN 6 angka
    val adaPin: Boolean get() = brankas.baca("pin_hash") != null

    fun simpanPin(pin: String) {
        val salt = ByteArray(16).also { SecureRandom().nextBytes(it) }
        brankas.simpan("pin_salt", salt.joinToString("") { "%02x".format(it) })
        brankas.simpan("pin_hash", hashPin(pin, salt))
        prefs.edit().putInt("pin_gagal", 0).apply()
    }

    /** Cocokkan PIN; setelah `maksPinGagal` kali gagal pengguna wajib masuk ulang dengan kata sandi. */
    fun cekPin(pin: String): Boolean {
        val saltHex = brankas.baca("pin_salt") ?: return false
        val salt = saltHex.chunked(2).map { it.toInt(16).toByte() }.toByteArray()
        val cocok = hashPin(pin, salt) == brankas.baca("pin_hash")
        prefs.edit().putInt("pin_gagal", if (cocok) 0 else pinGagal + 1).apply()
        return cocok
    }

    val pinGagal: Int get() = prefs.getInt("pin_gagal", 0)
    val maksPinGagal = 5

    private fun hashPin(pin: String, salt: ByteArray): String {
        val spec = PBEKeySpec(pin.toCharArray(), salt, 120_000, 256)
        val hash = SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).encoded
        return hash.joinToString("") { "%02x".format(it) }
    }

    // ---------------------------------------------------------------- preferensi
    var biometrikAktif: Boolean
        get() = prefs.getBoolean("biometrik", false)
        set(v) = prefs.edit().putBoolean("biometrik", v).apply()

    fun setModeLapangan(aktif: Boolean) {
        prefs.edit().putBoolean("mode_lapangan", aktif).apply()
        _modeLapangan.value = aktif
    }

    var pdpDisetujuiLokal: Boolean
        get() = prefs.getBoolean("pdp", false)
        set(v) = prefs.edit().putBoolean("pdp", v).apply()

    /** Pengingat absen masuk dan pulang; bisa dimatikan di Akun. */
    var pengingatAbsen: Boolean
        get() = prefs.getBoolean("pengingat_absen", true)
        set(v) = prefs.edit().putBoolean("pengingat_absen", v).apply()

    /** Panduan singkat sudah pernah dibaca di akun ini. */
    var panduanDibaca: Boolean
        get() = prefs.getBoolean("panduan_dibaca", false)
        set(v) = prefs.edit().putBoolean("panduan_dibaca", v).apply()

    /** Selisih jam server − jam HP (ms) dari respons terakhir. */
    var selisihJamServer: Long
        get() = prefs.getLong("selisih_jam", 0L)
        set(v) = prefs.edit().putLong("selisih_jam", v).apply()

    var adaSelisihJam: Boolean
        get() = prefs.getBoolean("ada_selisih_jam", false)
        set(v) = prefs.edit().putBoolean("ada_selisih_jam", v).apply()

    fun waktuSekarang(): Long = System.currentTimeMillis() + selisihJamServer

    /** Lokasi terakhir yang sah, untuk deteksi loncatan lokasi. */
    fun simpanLokasiTerakhir(lat: Double, lng: Double, waktuMs: Long) {
        prefs.edit().putString("lokasi_terakhir", "$lat,$lng,$waktuMs").apply()
    }

    fun lokasiTerakhir(): Triple<Double, Double, Long>? {
        val p = prefs.getString("lokasi_terakhir", null)?.split(",") ?: return null
        if (p.size != 3) return null
        return Triple(p[0].toDoubleOrNull() ?: return null, p[1].toDoubleOrNull() ?: return null, p[2].toLongOrNull() ?: return null)
    }

    /** Vektor wajah (ciri kontur) per sudut, terenkripsi. */
    fun simpanWajah(sudut: String, vektor: FloatArray) {
        brankas.simpan("wajah_$sudut", vektor.joinToString(","))
    }

    fun wajahTersimpan(): Map<String, FloatArray> =
        listOf("depan", "kiri", "kanan").mapNotNull { s ->
            brankas.baca("wajah_$s")?.split(",")?.mapNotNull { it.toFloatOrNull() }?.toFloatArray()?.let { s to it }
        }.toMap()

    fun hapusWajah() = listOf("depan", "kiri", "kanan").forEach { brankas.simpan("wajah_$it", null) }

    var notifTerlihat: Set<String>
        get() = prefs.getStringSet("notif_terlihat", emptySet()) ?: emptySet()
        set(v) = prefs.edit().putStringSet("notif_terlihat", v.toList().takeLast(300).toSet()).apply()
}
