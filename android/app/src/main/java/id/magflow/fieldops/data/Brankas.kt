package id.magflow.fieldops.data

import android.content.Context
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import java.security.KeyStore
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec

/**
 * Penyimpanan kecil terenkripsi: nilai dienkripsi AES-256-GCM dengan kunci di Android Keystore
 * (tidak bisa diekstrak dari HP), lalu disimpan di SharedPreferences privat aplikasi.
 * Dipakai untuk token sesi, hash PIN, dan vektor wajah.
 */
class Brankas(context: Context, nama: String = "brankas_magflow") {
    private val prefs = context.getSharedPreferences(nama, Context.MODE_PRIVATE)
    private val alias = "magflow_brankas_v1"

    private fun kunci(): SecretKey {
        val ks = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
        (ks.getEntry(alias, null) as? KeyStore.SecretKeyEntry)?.let { return it.secretKey }
        val gen = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore")
        gen.init(
            KeyGenParameterSpec.Builder(alias, KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setKeySize(256)
                .build(),
        )
        return gen.generateKey()
    }

    fun simpan(kunciNama: String, nilai: String?) {
        if (nilai == null) {
            prefs.edit().remove(kunciNama).apply()
            return
        }
        val c = Cipher.getInstance("AES/GCM/NoPadding")
        c.init(Cipher.ENCRYPT_MODE, kunci())
        val sandi = c.doFinal(nilai.toByteArray(Charsets.UTF_8))
        val gabung = c.iv + sandi
        prefs.edit().putString(kunciNama, Base64.encodeToString(gabung, Base64.NO_WRAP)).apply()
    }

    fun baca(kunciNama: String): String? {
        val raw = prefs.getString(kunciNama, null) ?: return null
        return runCatching {
            val b = Base64.decode(raw, Base64.NO_WRAP)
            val c = Cipher.getInstance("AES/GCM/NoPadding")
            c.init(Cipher.DECRYPT_MODE, kunci(), GCMParameterSpec(128, b, 0, 12))
            String(c.doFinal(b, 12, b.size - 12), Charsets.UTF_8)
        }.getOrNull()
    }

    fun hapusSemua() = prefs.edit().clear().apply()
}
