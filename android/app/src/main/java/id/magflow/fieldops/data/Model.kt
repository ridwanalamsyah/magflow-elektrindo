package id.magflow.fieldops.data

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonElement

/**
 * Model respons GET /api/hp/beranda. Nama field wajib sama dengan
 * app/api/hp/beranda/route.ts di server (lihat juga lib/kontrak/hp.ts).
 */
val JsonApi = Json {
    ignoreUnknownKeys = true
    explicitNulls = false
    coerceInputValues = true
    encodeDefaults = true
}

@Serializable
data class Beranda(
    val waktuServer: String = "",
    val profil: Profil = Profil(),
    val site: Site? = null,
    val cuaca: Cuaca? = null,
    val salat: Salat? = null,
    val tim: List<AnggotaTim> = emptyList(),
    val absenHariIni: AbsenHariIni = AbsenHariIni(),
    val fitToWorkHariIni: Boolean = false,
    val tbmHariIni: TbmRingkas? = null,
    val laporanHariIni: LaporanStatus? = null,
    val laporanDikembalikan: List<LaporanKembali> = emptyList(),
    val laporanSaya: List<LaporanRingkas> = emptyList(),
    val laporanTim: List<LaporanTim> = emptyList(),
    val persetujuan: List<Persetujuan> = emptyList(),
    val pengajuanSaya: List<Pengajuan> = emptyList(),
    val reimburseSaya: List<Reimburse> = emptyList(),
    val notifikasi: List<Notif> = emptyList(),
    val alat: List<Alat> = emptyList(),
    val templateUji: List<TemplateUji> = emptyList(),
    val ujiSaya: List<UjiRingkas> = emptyList(),
    val padam: List<Padam> = emptyList(),
    val temuan: List<Temuan> = emptyList(),
    val izinKerjaAktif: List<IzinKerja> = emptyList(),
    val jadwal: List<Jadwal> = emptyList(),
    val ringkasanBulan: RingkasanBulan = RingkasanBulan(),
    val sertifikat: List<Sertifikat> = emptyList(),
    val slip: List<Slip> = emptyList(),
    val kasbonSaya: List<Kasbon> = emptyList(),
    val danaSite: List<DanaSite> = emptyList(),
    val bisaAjukanDana: Boolean = false,
    val aplikasi: VersiAplikasi? = null,
    val pengumuman: List<Pengumuman> = emptyList(),
    val permintaanBarang: List<PermintaanBarang> = emptyList(),
)

/** Versi terbaru di server; dibandingkan dengan versi terpasang. */
@Serializable
data class VersiAplikasi(val kode: Int = 0, val nama: String = "", val catatan: String = "", val unduh: String = "", val kodeMinimal: Int = 0)

@Serializable
data class Pengumuman(val id: String, val judul: String, val isi: String, val penting: Boolean = false, val tanggal: String = "")

@Serializable
data class PermintaanBarang(
    val id: String,
    val nomor: String,
    val tanggal: String,
    val dibutuhkan: String? = null,
    val status: String,
    val alasan: String? = null,
    val barang: List<BarangDiminta> = emptyList(),
)

@Serializable
data class BarangDiminta(val nama: String, val qty: Double = 1.0, val satuan: String = "")

@Serializable
data class Kasbon(
    val id: String,
    val tanggal: String,
    val nominal: Long,
    val tenor: Int = 1,
    val cicilan: Long = 0,
    val alasan: String = "",
    val status: String,
    val catatan: String? = null,
    val sisa: Long? = null,
)

@Serializable
data class DanaSite(
    val id: String,
    val tanggal: String,
    val keperluan: String,
    val nominal: Long,
    val status: String,
    val catatan: String? = null,
    val realisasi: Long? = null,
    val milikSaya: Boolean = false,
    val jumlahRincian: Int = 0,
)

@Serializable
data class Profil(
    val id: String = "",
    val nama: String = "",
    val nik: String? = null,
    val jabatan: String? = null,
    val noHp: String = "",
    val email: String? = null,
    val sisaCuti: Int = 0,
    val pdpDisetujui: Boolean = false,
    val peran: List<String> = emptyList(),
    val siteLead: Boolean = false,
    val hse: Boolean = false,
    val wajahTerdaftar: List<String> = emptyList(),
    val wajah: List<VektorWajah> = emptyList(),
)

@Serializable
data class VektorWajah(val sudut: String, val embedding: List<Float> = emptyList())

@Serializable
data class Site(
    val id: String,
    val nama: String,
    val projectId: String? = null,
    val projectKode: String? = null,
    val projectNama: String? = null,
    val klien: String? = null,
    val lat: Double,
    val lng: Double,
    val radiusM: Int,
    val zonaWaktu: String = "Asia/Jakarta",
    val jamMasuk: String = "07:30",
    val jamPulang: String = "16:30",
    val shift: String = "pagi",
)

@Serializable
data class Cuaca(
    val suhuC: Int,
    val kondisi: String,
    val kode: Int,
    val peringatanPetir: String? = null,
    val perJam: List<CuacaJam> = emptyList(),
)

@Serializable
data class CuacaJam(val jam: String, val kode: Int, val peluangHujan: Int = 0)

@Serializable
data class Salat(
    val subuh: String,
    val terbit: String,
    val dzuhur: String,
    val ashar: String,
    val maghrib: String,
    val isya: String,
)

@Serializable
data class AnggotaTim(
    val employeeId: String,
    val nama: String,
    val jabatan: String? = null,
    val jamMasuk: String? = null,
    val sudahPulang: Boolean = false,
    val lat: Double? = null,
    val lng: Double? = null,
    val dalamArea: Boolean = false,
)

@Serializable
data class AbsenHariIni(val masuk: String? = null, val statusMasuk: String? = null, val pulang: String? = null)

@Serializable
data class TbmRingkas(val id: String, val topik: String)

@Serializable
data class LaporanStatus(val id: String, val status: String, val alasan: String? = null)

@Serializable
data class LaporanKembali(
    val id: String,
    val tanggal: String,
    val alasan: String? = null,
    val progresPersen: Int = 0,
    val uraian: String = "",
)

@Serializable
data class LaporanRingkas(
    val id: String,
    val tanggal: String,
    val status: String,
    val alasan: String? = null,
    val progresPersen: Int = 0,
)

@Serializable
data class LaporanTim(
    val id: String,
    val pemohon: String,
    val tanggal: String,
    val progresPersen: Int = 0,
    val uraian: String = "",
    val fotoSebelum: List<String> = emptyList(),
    val fotoProgres: List<String> = emptyList(),
    val fotoSesudah: List<String> = emptyList(),
)

@Serializable
data class Persetujuan(
    val objek: String,
    val id: String,
    val jenis: String,
    val pemohon: String,
    val ringkasan: String,
    val detail: String = "",
    val mulai: String? = null,
    val selesai: String? = null,
    val waktu: String? = null,
    val berkas: String? = null,
)

@Serializable
data class Pengajuan(
    val id: String,
    val jenis: String,
    val mulai: String,
    val selesai: String? = null,
    val jam: Double? = null,
    val alasan: String? = null,
    val status: String,
    @SerialName("created_at") val dibuat: String? = null,
)

@Serializable
data class Reimburse(
    val id: String,
    val kategori: String,
    val tanggal: String,
    val nominal: Long,
    val keterangan: String = "",
    val status: String,
)

@Serializable
data class Notif(
    val id: String,
    val kategori: String,
    val judul: String,
    val isi: String,
    val tautan: String? = null,
    val dibaca: Boolean = false,
    @SerialName("created_at") val dibuat: String = "",
)

@Serializable
data class Alat(
    val id: String,
    val kode: String,
    val nama: String,
    val kalibrasiSampai: String,
    val kalibrasiLewat: Boolean,
    val status: String,
    val lokasi: String? = null,
    val dipegangSaya: Boolean = false,
)

@Serializable
data class KolomUji(
    val kode: String,
    val label: String,
    val satuan: String? = null,
    val jenis: String,
    val nominal: Double? = null,
    val batas: Double? = null,
    val galatMaksPersen: Double? = null,
    val pilihan: List<String>? = null,
    val lulusJika: String? = null,
    /** Terisi untuk butir yang dihitung dari beberapa isian. */
    val masukan: List<MasukanUji>? = null,
)

@Serializable
data class MasukanUji(val kode: String, val label: String, val satuan: String? = null, val pilihan: List<String>? = null)

@Serializable
data class TemplateUji(val id: String, val nama: String, val deskripsi: String? = null, val kolom: List<KolomUji> = emptyList())

@Serializable
data class UjiRingkas(
    @SerialName("kode_verif") val kode: String,
    val judul: String,
    val lulus: Boolean,
    val tanggal: String,
)

@Serializable
data class Padam(
    val id: String,
    val nomorIzin: String,
    val batasPadam: String,
    val cek1: JsonElement? = null,
    val cek2: JsonElement? = null,
)

@Serializable
data class CekPadam(val employeeId: String, val nama: String, val butir: List<String> = emptyList(), val waktu: String = "")

@Serializable
data class Temuan(
    val id: String,
    val nomor: String,
    val kategori: String,
    val judul: String,
    val lokasiBay: String? = null,
    val penanggungJawab: String,
    val batasWaktu: String,
    val status: String,
)

@Serializable
data class IzinKerja(
    val id: String,
    val nomor: String? = null,
    val jenis: String,
    val pemasangId: String,
    val pemasangNama: String,
    val mulai: String,
)

@Serializable
data class Jadwal(
    val siteNama: String,
    val mulai: String,
    val selesai: String? = null,
    val shift: String,
    val jamMasuk: String,
    val jamPulang: String,
)

@Serializable
data class RingkasanBulan(val hariMasuk: Int = 0, val lemburJam: Double = 0.0, val sisaCuti: Int = 0, val laporanTerkirim: Int = 0)

@Serializable
data class Sertifikat(val jenis: String, val nomor: String? = null, val berlakuSampai: String? = null, val berlaku: Boolean = true)

@Serializable
data class Slip(
    val bulan: String? = null,
    val hariMasuk: Int = 0,
    val hariDiSite: Int = 0,
    val lemburJam: Double = 0.0,
    val hariSppd: Int = 0,
    val gajiPokok: Long = 0,
    val tunjangan: Long = 0,
    val lembur: Long = 0,
    val sppd: Long = 0,
    val potonganBpjs: Long = 0,
    val pph21: Long = 0,
    val potonganLain: Long = 0,
    val bersih: Long = 0,
    val uangMakan: Long = 0,
    val transport: Long = 0,
    val bonus: Long = 0,
    val potonganKasbon: Long = 0,
    val catatan: String? = null,
)
