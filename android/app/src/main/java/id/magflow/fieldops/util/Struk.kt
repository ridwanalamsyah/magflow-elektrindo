package id.magflow.fieldops.util

import android.content.Context
import android.net.Uri
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.withContext
import kotlinx.coroutines.withTimeoutOrNull
import java.io.File
import java.time.LocalDate
import kotlin.coroutines.resume
import kotlin.math.abs
import kotlin.math.hypot

/** Isi struk yang berhasil dibaca. Yang tidak yakin dibiarkan null agar diisi sendiri oleh karyawan. */
data class Struk(val nominal: Long? = null, val tanggal: LocalDate? = null, val kategori: String? = null, val toko: String? = null) {
    val kosong get() = nominal == null && tanggal == null && kategori == null && toko == null
}

/** Membaca teks struk di HP (model ML Kit dibundel): jalan tanpa sinyal dan foto tidak dikirim ke pihak lain. */
object BacaStruk {
    private const val BATAS_MS = 15_000L

    suspend fun baca(context: Context, foto: File, hariIni: LocalDate): Struk = withContext(Dispatchers.Default) {
        runCatching { withTimeoutOrNull(BATAS_MS) { AturanStruk.urai(baris(context, foto), hariIni) } }.getOrNull() ?: Struk()
    }

    private suspend fun baris(context: Context, foto: File): List<String> {
        val gambar = InputImage.fromFilePath(context, Uri.fromFile(foto))
        val pembaca = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)
        try {
            return suspendCancellableCoroutine { lanjut ->
                pembaca.process(gambar)
                    .addOnSuccessListener { teks ->
                        lanjut.resume(
                            AturanStruk.susun(
                                teks.textBlocks.flatMap { it.lines }.mapNotNull { l ->
                                    // Urutan sudut: kiri atas, kanan atas, kanan bawah, kiri bawah.
                                    l.cornerPoints?.takeIf { it.size == 4 }?.let { s ->
                                        AturanStruk.Potongan(
                                            l.text, s.map { it.x }.average().toFloat(), s.map { it.y }.average().toFloat(),
                                            hypot((s[3].x - s[0].x).toFloat(), (s[3].y - s[0].y).toFloat()),
                                            (s[1].y - s[0].y).toFloat() / (s[1].x - s[0].x).coerceAtLeast(1),
                                        )
                                    }
                                },
                            ),
                        )
                    }
                    .addOnFailureListener { lanjut.resume(emptyList()) }
            }
        } finally {
            pembaca.close()
        }
    }
}

/** Aturan memahami struk belanja, SPBU, tol, parkir, dan hotel. Murni Kotlin agar bisa diuji tanpa HP. */
object AturanStruk {
    /** Satu potongan teks: titik tengah, tinggi huruf, dan kemiringan tulisan (turun per piksel ke kanan). */
    class Potongan(val teks: String, val x: Float, val y: Float, val tinggi: Float, val miring: Float = 0f)

    /**
     * ML Kit memisahkan kolom label dan harga; satukan lagi menjadi satu baris. Foto yang miring membuat harga
     * di kanan setinggi label baris lain, jadi letaknya dihitung mengikuti kemiringan tulisan itu sendiri.
     */
    fun susun(potongan: List<Potongan>): List<String> {
        val baris = mutableListOf<MutableList<Potongan>>()
        for (p in potongan.sortedBy { it.x }) {
            val dekat = baris.map { b ->
                val a = b.last()
                b to abs(a.y + (a.miring + p.miring) / 2 * (p.x - a.x) - p.y) / minOf(a.tinggi, p.tinggi).coerceAtLeast(1f)
            }.minByOrNull { it.second }
            if (dekat != null && dekat.second < 0.6f) dekat.first.add(p) else baris.add(mutableListOf(p))
        }
        return baris.sortedBy { b -> b.first().let { it.y - it.miring * it.x } }.map { b -> b.joinToString(" ") { it.teks.trim() } }
    }

    fun urai(baris: List<String>, hariIni: LocalDate): Struk {
        val rapi = baris.map { it.replace(Regex("\\s+"), " ").trim() }.filter { it.isNotEmpty() }
        return Struk(nominal(rapi), tanggal(rapi, hariIni), kategori(rapi), toko(rapi))
    }

    // ------------------------------------------------------------------ nominal

    private const val MAKS = 100_000_000L
    private val ANGKA = Regex("(?<![\\d.,/:\\-])(\\d{1,3}(?:[.,]\\d{3})+|\\d{4,9})(?:[.,]\\d{2})?(?![\\d/:\\-]|[.,]\\d)")

    /** Semua nilai uang pada satu baris: 45.000 / 45,000.00 / 45000 / Rp45.000,- */
    internal fun uang(b: String): List<Long> {
        val s = b.replace(Regex("(?<=\\d)([.,]) (?=\\d{3}(?!\\d))"), "$1").replace(Regex("(?<=\\d) ([.,])(?=\\d{3}(?!\\d))"), "$1")
            .replace(Regex("[.,]?-(?=\\s|$)"), "")
            .replace(Regex("(?i)rp[.:]?"), " ")
        return ANGKA.findAll(s).mapNotNull { it.groupValues[1].filter(Char::isDigit).toLongOrNull() }.filter { it in 1000..MAKS }.toList()
    }

    private val BUKAN_TOTAL = Regex("(?i)\\b(sub ?-?total|total ?(item|qty|quantity|barang|disc\\w*|diskon|hemat|potongan|ppn|pajak|tax|liter|volume|poin|point)|anda hemat)\\b")
    private val TOTAL_KUAT = Regex("(?i)\\b(grand ?total|total ?(bayar|belanja|pembayaran|harga|tagihan|biaya|transaksi|akhir|due|amount)|(jumlah|jml) ?(bayar|total|pembayaran|harga|uang)|net ?total|amount due)\\b")
    private val TOTAL = Regex("(?i)\\b(t[o0]ta[l1i])\\b")
    private val LEMAH = Regex("(?i)\\b(jumlah|tarif|nominal|harga jual|biaya)\\b")
    private val TUNAI = Regex("(?i)\\b(tunai|cash|uang tunai|dibayar)\\b")
    private val KEMBALI = Regex("(?i)\\b(kembali|kembalian|change)\\b")
    private val BUKAN_UANG = Regex("(?i)\\b(npwp|telp?|tlp|hp|wa|phone|fax|no|nomor|ref|reff|trace|batch|approval|appr|terminal|tid|mid|struk|nota|invoice|trx|kode|jl|jalan|saldo|poin|point|odometer|nopol)\\b")

    internal fun nominal(baris: List<String>): Long? {
        fun cari(pola: Regex): List<Long> = baris.indices.filter { pola.containsMatchIn(baris[it]) && !BUKAN_TOTAL.containsMatchIn(baris[it]) }.mapNotNull { i ->
            // Harga di sebelah label, atau sendirian di baris berikutnya.
            uang(baris[i]).lastOrNull() ?: baris.getOrNull(i + 1)?.takeIf { b -> b.none { it.isLetter() && it.lowercaseChar() !in "rpid" } }?.let { uang(it).lastOrNull() }
        }
        val kuat = cari(TOTAL_KUAT)
        val biasa = cari(TOTAL)
        val calon = kuat + biasa
        // Tunai dikurangi kembalian adalah bukti terkuat bila cocok dengan salah satu total.
        val tunai = cari(TUNAI).lastOrNull()
        val kembali = cari(KEMBALI).lastOrNull()
        if (tunai != null && kembali != null && tunai > kembali) {
            val dibayar = tunai - kembali
            if (calon.isEmpty() || dibayar in calon) return dibayar
        }
        kuat.lastOrNull()?.let { return it }
        biasa.maxOrNull()?.let { return it }
        cari(LEMAH).distinct().singleOrNull()?.let { return it }
        // Tiket tol dan parkir sering hanya memuat satu harga berlabel Rp.
        return baris.filter { Regex("(?i)\\brp|idr").containsMatchIn(it) && !BUKAN_UANG.containsMatchIn(it) && !BUKAN_TOTAL.containsMatchIn(it) && !TUNAI.containsMatchIn(it) && !KEMBALI.containsMatchIn(it) }
            .flatMap(::uang).distinct().singleOrNull()
    }

    // ------------------------------------------------------------------ tanggal

    private const val UMUR_MAKS_HARI = 365L
    private val BULAN = listOf("jan", "feb", "mar", "apr", "mei|may", "jun", "jul", "agu|ags|aug", "sep", "okt|oct", "nov", "des|dec")
    private const val NAMA_BULAN = "(jan|feb|mar|apr|mei|may|jun|jul|agu|ags|aug|sep|okt|oct|nov|des|dec)[a-z]*"
    private val HBT = Regex("(?<!\\d)(\\d{1,2}) ?([/.\\-]) ?(\\d{1,2}) ?\\2 ?(\\d{4}|\\d{2})(?!\\d)")
    private val TBH = Regex("(?<!\\d)(20\\d{2}) ?([/.\\-]) ?(\\d{1,2}) ?\\2 ?(\\d{1,2})(?!\\d)")
    private val H_NAMA_T = Regex("(?i)(?<!\\d)(\\d{1,2})[ \\-./]*$NAMA_BULAN[ \\-./,']*(\\d{4}|\\d{2})(?!\\d)")
    private val NAMA_H_T = Regex("(?i)\\b$NAMA_BULAN[ .]*(\\d{1,2}),? *(\\d{4})(?!\\d)")

    private fun bulan(nama: String) = BULAN.indexOfFirst { nama.lowercase().matches(Regex(it)) } + 1
    private fun tahun(t: String) = t.toInt().let { if (it < 100) 2000 + it else it }
    private fun buat(t: Int, b: Int, h: Int): LocalDate? = runCatching { LocalDate.of(t, b, h) }.getOrNull()

    internal fun tanggal(baris: List<String>, hariIni: LocalDate): LocalDate? {
        fun wajar(d: LocalDate?) = d?.takeIf { !it.isAfter(hariIni) && it.isAfter(hariIni.minusDays(UMUR_MAKS_HARI)) }
        fun pada(b: String): LocalDate? {
            val (hbt, tbh) = HBT.find(b)?.groupValues to TBH.find(b)?.groupValues
            return tbh?.let { wajar(buat(it[1].toInt(), it[3].toInt(), it[4].toInt())) }
                ?: hbt?.let { g ->
                    wajar(buat(tahun(g[4]), g[3].toInt(), g[1].toInt()))
                        // 12/21/2026: bulan di depan, hanya bila angka kedua tidak mungkin bulan.
                        ?: wajar(buat(tahun(g[4]), g[1].toInt(), g[3].toInt())).takeIf { g[3].toInt() > 12 }
                        // 26/12/21: tahun dua angka di depan, hanya bila bacaan biasa tidak masuk akal.
                        ?: wajar(buat(tahun(g[1]), g[3].toInt(), g[4].toInt())).takeIf { g[4].length == 2 }
                }
                ?: H_NAMA_T.find(b)?.groupValues?.let { wajar(buat(tahun(it[3]), bulan(it[2]), it[1].toInt())) }
                ?: NAMA_H_T.find(b)?.groupValues?.let { wajar(buat(it[3].toInt(), bulan(it[1]), it[2].toInt())) }
        }
        val berlabel = baris.filter { Regex("(?i)\\b(tgl|tanggal|date|waktu)\\b").containsMatchIn(it) }
        return (berlabel + baris).firstNotNullOfOrNull(::pada)
    }

    // ------------------------------------------------------------------ kategori dan toko

    private val KATA = mapOf(
        "transport" to "tol|toll|e-?toll|gerbang|gardu|jasa ?marga|spbu|pertamina|shell|vivo|pertalite|pertamax|biosolar|dexlite|bbm|parkir|parking|grab|gojek|gocar|goride|bluebird|taksi|taxi|kereta|damri|travel|penumpang|nopol",
        "penginapan" to "hotel|homestay|penginapan|wisma|guest ?house|losmen|kost|kamar|room|check ?-?(in|out)|menginap|malam",
        "makan" to "resto|restoran|restaurant|rumah makan|rm|warung|warteg|cafe|kafe|coffee|kopi|bakso|nasi|ayam|padang|mie|soto|sate|es teh|teh|catering|katering|kfc|mcdonald'?s|dine ?-?in|take ?away",
        "material" to "bangunan|elektrik|electric|listrik|kabel|mcb|mccb|baut|mur|semen|pipa|cat|material|teknik|hardware|isolasi|skun|terminal block|klem|paku|besi",
    ).mapValues { Regex("(?i)\\b(${it.value})\\b") }

    internal fun kategori(baris: List<String>): String? {
        // Kepala struk (nama usaha) dihitung lebih berat daripada nama barang.
        val nilai = KATA.mapValues { (_, pola) -> baris.withIndex().sumOf { (i, b) -> pola.findAll(b).count() * (if (i < 3) 3 else 1) } }
        val urut = nilai.entries.sortedByDescending { it.value }
        return urut[0].takeIf { it.value > 0 && it.value > urut[1].value }?.key
    }

    private val BUKAN_TOKO = Regex("(?i)\\b(jl|jln|jalan|npwp|telp?|tlp|phone|fax|kasir|cashier|tgl|tanggal|date|struk|nota|invoice|receipt|bon|faktur|selamat datang|welcome|terima kasih|total|rp|rt|rw|kec|kab|kota|kel|copy|salinan|bukti)\\b")

    internal fun toko(baris: List<String>): String? = baris.take(4).firstOrNull { b ->
        b.count(Char::isLetter) >= 4 && b.count(Char::isLetter) >= b.length / 2 && !BUKAN_TOKO.containsMatchIn(b) && b.length <= 48
    }?.trim(' ', '-', '*', '=', '.', ',', ':')?.let { b ->
        // HURUF BESAR SEMUA dirapikan; singkatan pendek (PT, CV, SPBU) dipertahankan.
        if (b.any(Char::isLowerCase)) b
        else b.split(' ').joinToString(" ") { k -> if (k.length <= 2 || k in SINGKATAN) k else k.lowercase().replaceFirstChar(Char::uppercase) }
    }

    private val SINGKATAN = setOf("SPBU", "KFC", "KAI", "TOL", "BCA", "BRI", "BNI")
}
