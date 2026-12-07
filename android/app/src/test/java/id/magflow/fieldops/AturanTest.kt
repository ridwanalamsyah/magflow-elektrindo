package id.magflow.fieldops

import id.magflow.fieldops.data.KolomUji
import id.magflow.fieldops.ui.layar.BUTIR_APD
import id.magflow.fieldops.ui.layar.BUTIR_PADAM
import id.magflow.fieldops.ui.layar.kodeDariQr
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
}
