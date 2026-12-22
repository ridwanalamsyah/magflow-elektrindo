package id.magflow.fieldops

import id.magflow.fieldops.data.CuacaJam
import id.magflow.fieldops.data.KolomUji
import id.magflow.fieldops.data.MasukanUji
import id.magflow.fieldops.data.PrakiraanCuaca
import id.magflow.fieldops.ui.layar.BUTIR_APD
import id.magflow.fieldops.ui.layar.BUTIR_PADAM
import id.magflow.fieldops.ui.layar.kodeDariQr
import id.magflow.fieldops.ui.layar.nilaiHitung
import id.magflow.fieldops.ui.layar.nilaiKolom
import id.magflow.fieldops.util.Lokasi
import id.magflow.fieldops.util.Wajah
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.File

/** Aturan di HP harus sama dengan server (folder lib/kontrak). */
class AturanTest {
    @Test fun ujiRasioMengikutiBatasGalat() {
        val k = KolomUji(kode = "r", label = "Rasio", jenis = "rasio", nominal = 100.0, galatMaksPersen = 0.5)
        assertTrue(nilaiKolom(k, "100,4").lulus)
        assertFalse(nilaiKolom(k, "100.6").lulus)
        assertFalse(nilaiKolom(k, null).terisi)
    }

    @Test fun ujiMinMaksDanPilihan() {
        assertTrue(nilaiKolom(KolomUji("i", "IR", jenis = "min", batas = 1000.0), "1500").lulus)
        assertFalse(nilaiKolom(KolomUji("t", "Waktu", jenis = "maks", batas = 60.0), "61").lulus)
        val p = KolomUji("p", "Polaritas", jenis = "pilihan", pilihan = listOf("Benar", "Terbalik"))
        assertTrue(nilaiKolom(p, "Benar").lulus)
        assertFalse(nilaiKolom(p, "Terbalik").lulus)
    }

    @Test fun jarakHaversine() {
        // Monas → Bundaran HI ± 2,2 km
        val m = Lokasi.jarakM(-6.175392, 106.827153, -6.195089, 106.822974)
        assertTrue(m in 2100.0..2400.0)
    }

    @Test fun kemiripanWajahIdentikSatu() {
        val v = FloatArray(40) { it / 10f }
        assertEquals(1f, Wajah.kemiripan(v, v), 1e-6f)
        val jauh = FloatArray(40) { it / 10f + 1f }
        assertTrue(Wajah.kemiripan(v, jauh) < Wajah.AMBANG_COCOK)
    }

    @Test fun kodeAlatDariQr() {
        assertEquals("MEG-001", kodeDariQr("https://magflow.co.id/alat/meg-001"))
        assertEquals("CT-07", kodeDariQr(" ct-07 "))
    }

    @Test fun butirSamaDenganKontrakServer() {
        val ts = File("../../lib/kontrak/hp.ts").readText()
        BUTIR_APD.forEach { assertTrue("APD $it", ts.contains("\"$it\"")) }
        BUTIR_PADAM.forEach { assertTrue("Padam $it", ts.contains("\"$it\"")) }
    }

    private fun butir(jenis: String, batas: Double, vararg kode: String, pilihan: Map<String, List<String>> = emptyMap()) =
        KolomUji("k", "Butir", jenis = jenis, batas = batas, masukan = kode.map { MasukanUji(it, it, pilihan = pilihan[it]) })

    @Test fun rumusUjiSamaDenganServer() {
        val ip = butir("ip", 1.5, "r1", "r10")
        assertTrue(nilaiHitung(ip, mapOf("k.r1" to "1000", "k.r10" to "1600")).lulus)
        assertFalse(nilaiHitung(ip, mapOf("k.r1" to "1000", "k.r10" to "1400")).lulus)
        assertFalse(nilaiHitung(ip, mapOf("k.r1" to "1000")).terisi)

        // 500 MΩ pada 40 °C setara 2.000 MΩ pada 20 °C.
        val suhu = butir("isolasi_suhu", 2000.0, "r", "suhu")
        assertTrue(nilaiHitung(suhu, mapOf("k.r" to "500", "k.suhu" to "40")).lulus)
        assertFalse(nilaiHitung(suhu, mapOf("k.r" to "499", "k.suhu" to "40")).lulus)

        // Dyn 150/20 kV: 150 x akar 3 / 20 = 12,990.
        val tap = butir("rasio_tap", 0.5, "tap", "hv", "lv", "hubungan", "ukur", pilihan = mapOf("hubungan" to listOf("Dyn", "Yd")))
        val isiTap = mapOf("k.tap" to "9", "k.hv" to "150", "k.lv" to "20", "k.hubungan" to "Dyn")
        assertTrue(nilaiHitung(tap, isiTap + ("k.ukur" to "13,02")).lulus)
        assertFalse(nilaiHitung(tap, isiTap + ("k.ukur" to "13,10")).lulus)

        // Standard inverse, TMS 0,1, arus 10 kali setelan: 0,297 detik.
        val rele = butir("waktu_rele", 5.0, "kurva", "is", "tms", "i", "ukur", pilihan = mapOf("kurva" to listOf("Standard inverse", "Waktu tetap")))
        val isiRele = mapOf("k.kurva" to "Standard inverse", "k.is" to "1", "k.tms" to "0,1", "k.i" to "10")
        assertTrue(nilaiHitung(rele, isiRele + ("k.ukur" to "0,30")).lulus)
        assertFalse(nilaiHitung(rele, isiRele + ("k.ukur" to "0,35")).lulus)
        assertFalse(nilaiHitung(rele, isiRele + mapOf("k.i" to "1", "k.ukur" to "0,3")).terisi)
    }

    @Test fun peringatanPetirMerangkumJam() {
        assertEquals(null, PrakiraanCuaca.ringkasPetir(listOf(CuacaJam("13.00", 3))))
        assertTrue(PrakiraanCuaca.ringkasPetir(listOf(CuacaJam("14.00", 95), CuacaJam("15.00", 95)))!!.contains("14.00–16.00"))
    }
}
