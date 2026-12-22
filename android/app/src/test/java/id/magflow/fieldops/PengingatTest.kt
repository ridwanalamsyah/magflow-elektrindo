package id.magflow.fieldops

import id.magflow.fieldops.data.AbsenHariIni
import id.magflow.fieldops.data.AturanPengingat
import id.magflow.fieldops.data.AturanPengingat.Jenis
import id.magflow.fieldops.data.Beranda
import id.magflow.fieldops.data.LaporanStatus
import id.magflow.fieldops.data.Pengajuan
import id.magflow.fieldops.data.Site
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.time.LocalDate
import java.time.LocalTime
import java.time.ZonedDateTime

class PengingatTest {
    private val masuk = LocalTime.of(7, 30)
    private val pulang = LocalTime.of(16, 30)
    private fun jam(s: String) = ZonedDateTime.parse("$s+07:00[Asia/Jakarta]")
    private fun berikut(s: String) = AturanPengingat.berikut(jam(s), masuk, pulang).let { it.first to it.second.toLocalDateTime().toString() }

    // 21 Desember 2026 hari Senin.
    @Test fun urutanPengingatSehari() {
        assertEquals(Jenis.MASUK to "2026-12-21T07:15", berikut("2026-12-21T05:00"))
        assertEquals(Jenis.PULANG to "2026-12-21T16:40", berikut("2026-12-21T07:15"))
        assertEquals(Jenis.MASUK to "2026-12-22T07:15", berikut("2026-12-21T16:40"))
    }

    @Test fun mingguDilewati() = assertEquals(Jenis.MASUK to "2026-12-21T07:15", berikut("2026-12-19T18:00"))

    @Test fun shiftMalamHanyaPengingatMasuk() {
        val (j, w) = AturanPengingat.berikut(jam("2026-12-21T20:00"), LocalTime.of(19, 0), LocalTime.of(4, 0))
        assertEquals(Jenis.MASUK, j)
        assertEquals("2026-12-22T18:45", w.toLocalDateTime().toString())
    }

    private val site = Site(id = "s", nama = "Cikarang", lat = 0.0, lng = 0.0, radiusM = 100)
    private val hari = LocalDate.of(2026, 12, 21)
    private fun data(absen: AbsenHariIni = AbsenHariIni(), waktu: String = "2026-12-21T01:00:00Z") = Beranda(waktuServer = waktu, site = site, absenHariIni = absen)

    @Test fun masukHanyaBilaBelumAbsen() {
        assertNotNull(AturanPengingat.pesan(Jenis.MASUK, data(), hari, emptySet()))
        assertNull(AturanPengingat.pesan(Jenis.MASUK, data(AbsenHariIni(masuk = "2026-12-21T00:20:00Z")), hari, emptySet()))
        assertNull(AturanPengingat.pesan(Jenis.MASUK, data(), hari, setOf("masuk")))
        // Data kemarin tidak dianggap sudah absen hari ini.
        assertNotNull(AturanPengingat.pesan(Jenis.MASUK, data(AbsenHariIni(masuk = "2026-12-20T00:20:00Z"), "2026-12-20T09:00:00Z"), hari, emptySet()))
    }

    @Test fun cutiTidakDiingatkan() {
        val cuti = Pengajuan(id = "1", jenis = "cuti", mulai = "2026-12-20", selesai = "2026-12-22", status = "disetujui")
        assertNull(AturanPengingat.pesan(Jenis.MASUK, data().copy(pengajuanSaya = listOf(cuti)), hari, emptySet()))
        assertNotNull(AturanPengingat.pesan(Jenis.MASUK, data().copy(pengajuanSaya = listOf(cuti.copy(status = "menunggu"))), hari, emptySet()))
    }

    @Test fun pulangMenyebutLaporanYangBelum() {
        assertNull(AturanPengingat.pesan(Jenis.PULANG, data(), hari, emptySet()))
        val sudah = data(AbsenHariIni(masuk = "2026-12-21T00:20:00Z"))
        assertTrue(AturanPengingat.pesan(Jenis.PULANG, sudah, hari, emptySet())!!.second.contains("Laporan harian"))
        assertTrue(!AturanPengingat.pesan(Jenis.PULANG, sudah.copy(laporanHariIni = LaporanStatus("l", "dikirim")), hari, emptySet())!!.second.contains("Laporan"))
        assertNull(AturanPengingat.pesan(Jenis.PULANG, sudah, hari, setOf("pulang")))
    }
}
