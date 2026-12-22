package id.magflow.fieldops.util

import java.text.NumberFormat
import java.time.Instant
import java.time.LocalDate
import java.time.OffsetDateTime
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.util.Locale

object Waktu {
    val id: Locale = Locale.forLanguageTag("id-ID")
    private val fJam = DateTimeFormatter.ofPattern("HH.mm", id)
    private val fTanggal = DateTimeFormatter.ofPattern("d MMM yyyy", id)
    private val fHari = DateTimeFormatter.ofPattern("EEEE, d MMMM", id)
    private val fBulan = DateTimeFormatter.ofPattern("MMMM yyyy", id)

    fun zona(nama: String?): ZoneId = runCatching { ZoneId.of(nama ?: "Asia/Jakarta") }.getOrDefault(ZoneId.of("Asia/Jakarta"))

    fun singkatZona(nama: String?): String = when (nama) {
        "Asia/Makassar" -> "WITA"
        "Asia/Jayapura" -> "WIT"
        else -> "WIB"
    }

    private fun instan(iso: String): Instant? =
        runCatching { OffsetDateTime.parse(iso).toInstant() }.getOrNull() ?: runCatching { Instant.parse(iso) }.getOrNull()

    fun jam(iso: String?, zonaNama: String? = null): String =
        iso?.let { instan(it) }?.atZone(zona(zonaNama))?.format(fJam) ?: "—"

    fun jamMs(ms: Long, zonaNama: String? = null): String = Instant.ofEpochMilli(ms).atZone(zona(zonaNama)).format(fJam)

    fun tanggal(isoAtauTanggal: String?): String {
        if (isoAtauTanggal.isNullOrBlank()) return "—"
        runCatching { return LocalDate.parse(isoAtauTanggal.take(10)).format(fTanggal) }
        return isoAtauTanggal
    }

    fun hariIni(ms: Long, zonaNama: String?): String = Instant.ofEpochMilli(ms).atZone(zona(zonaNama)).format(fHari)
    fun tanggalIso(ms: Long, zonaNama: String?): String = Instant.ofEpochMilli(ms).atZone(zona(zonaNama)).toLocalDate().toString()
    fun isoMs(ms: Long): String = Instant.ofEpochMilli(ms).atOffset(java.time.ZoneOffset.UTC).toString()
    fun bulan(iso: String?): String = runCatching { LocalDate.parse("${iso!!.take(7)}-01").format(fBulan) }.getOrDefault(iso ?: "—")

    fun relatif(ms: Long, sekarang: Long = System.currentTimeMillis()): String {
        val d = (sekarang - ms) / 1000
        return when {
            d < 60 -> "baru saja"
            d < 3600 -> "${d / 60} menit lalu"
            d < 86_400 -> "${d / 3600} jam lalu"
            else -> "${d / 86_400} hari lalu"
        }
    }

    fun relatifIso(iso: String?, sekarang: Long = System.currentTimeMillis()): String =
        iso?.let { instan(it) }?.let { relatif(it.toEpochMilli(), sekarang) } ?: ""

    fun rupiah(n: Long): String = "Rp" + NumberFormat.getIntegerInstance(id).format(n)
    /** 2.0 tampil "2", 2.5 tampil "2,5". */
    fun angka(n: Double): String = NumberFormat.getNumberInstance(id).apply { maximumFractionDigits = 2 }.format(n)
}
