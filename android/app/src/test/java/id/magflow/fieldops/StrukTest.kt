package id.magflow.fieldops

import id.magflow.fieldops.util.AturanStruk
import id.magflow.fieldops.util.AturanStruk.Potongan
import id.magflow.fieldops.util.Struk
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.time.LocalDate

class StrukTest {
    private val hariIni = LocalDate.of(2026, 12, 23)
    private fun baca(teks: String) = AturanStruk.urai(teks.trimIndent().lines(), hariIni)
    private fun tgl(t: Int, b: Int, h: Int) = LocalDate.of(t, b, h)

    @Test fun minimarketDenganKembalian() {
        val s = baca("""
            INDOMARET CIKARANG
            JL. RAYA INDUSTRI NO 12
            NPWP 01.337.994.6-092.000
            21.12.26-14:33 2.1.30 55021 RINA
            AQUA 600ML 2 4,500 9,000
            ROTI SOBEK 1 17,500 17,500
            HARGA JUAL : 26,500
            TOTAL : 26,500
            TUNAI : 50,000
            KEMBALI : 23,500
            PPN : 2,626
        """)
        assertEquals(26_500L, s.nominal)
        assertEquals(tgl(2026, 12, 21), s.tanggal)
        assertEquals("Indomaret Cikarang", s.toko)
    }

    @Test fun spbu() {
        val s = baca("""
            PERTAMINA
            SPBU 34.17510
            Jl. Raya Cikarang KM 38
            Shift: 1 No. Trans: 1829331
            Waktu: 20/12/2026 08:12:45
            Nama Produk: PERTALITE
            Harga/Liter: Rp. 10,000
            Volume: (L) 20.000
            Total Harga: Rp. 200,000
            Operator: ANDI
            CASH 200,000
        """)
        assertEquals(Struk(200_000, tgl(2026, 12, 20), "transport", "Pertamina"), s)
    }

    @Test fun tolHanyaSatuHarga() {
        val s = baca("""
            JASA MARGA
            GERBANG CIKAMPEK UTAMA
            22-12-2026 06:41:09
            GOL-1 Rp 27.500
            KARTU 6032981234567890
            SALDO Rp 172.500
        """)
        assertEquals(27_500L, s.nominal)
        assertEquals("transport", s.kategori)
        assertEquals(tgl(2026, 12, 22), s.tanggal)
    }

    @Test fun rumahMakanPajakDanSubtotal() {
        val s = baca("""
            RM Padang Sederhana
            19 Des 2026 12:40
            Nasi Rendang 3 x 28.000 84.000
            Es Teh 3 x 5.000 15.000
            Subtotal 99.000
            Total Diskon 9.000
            PB1 10% 9.000
            Grand Total Rp 99.000,00
            Total Item 6
        """)
        assertEquals(Struk(99_000, tgl(2026, 12, 19), "makan", "RM Padang Sederhana"), s)
    }

    @Test fun hotel() {
        val s = baca("""
            HOTEL GRAND CIKARANG
            Check-in Dec 17, 2026
            Room 302 Rp 450.000
            Room 302 Rp 450.000
            Total Pembayaran
            Rp 900.000,-
        """)
        assertEquals(Struk(900_000, tgl(2026, 12, 17), "penginapan", "Hotel Grand Cikarang"), s)
    }

    @Test fun materialListrik() {
        val s = baca("""
            TOKO SINAR ELEKTRIK
            Tanggal : 2026-12-18
            Kabel NYM 3x2.5 50 m 1.250.000
            MCB 16A 4 280.000
            Jumlah Rp 1.530.000
        """)
        assertEquals(1_530_000L, s.nominal)
        assertEquals("material", s.kategori)
        assertEquals(tgl(2026, 12, 18), s.tanggal)
    }

    @Test fun totalTercetakDuaKaliAmbilYangSudahDiskon() {
        assertEquals(80_000L, baca("Total 100.000\nDiskon 20.000\nTotal Bayar 80.000").nominal)
        // Tunai dikurangi kembalian menentukan total yang benar.
        assertEquals(80_000L, baca("Total 100.000\nTotal 80.000\nTunai 100.000\nKembali 20.000").nominal)
    }

    @Test fun tidakYakinDibiarkanKosong() {
        val s = baca("Kopi 15.000\nRoti 12.000\nTelp 021 8901234")
        assertNull(s.nominal)
        assertNull(s.tanggal)
        assertNull(baca("Barang Rp 15.000\nBarang Rp 12.000").nominal)
        assertTrue(baca("").kosong)
    }

    @Test fun tanggalTidakMasukAkalDitolak() {
        assertNull(baca("Tgl 24/12/2026").tanggal)
        assertNull(baca("Berlaku s/d 01/01/2024").tanggal)
        assertNull(baca("31/02/2026").tanggal)
        assertEquals(tgl(2026, 12, 21), baca("12/21/2026 10:00").tanggal)
        assertEquals(tgl(2026, 3, 4), baca("04/03/26").tanggal)
    }

    @Test fun nomorTeleponDanNpwpBukanUang() {
        assertNull(baca("Total\nTelp 0812-3456-7890").nominal)
        assertNull(baca("NPWP Rp 01.337.994.6-092.000").nominal)
    }

    @Test fun kolomLabelDanHargaDisatukan() {
        val b = AturanStruk.susun(
            listOf(
                Potongan("TOTAL", 90f, 515f, 30f), Potongan("TUNAI", 90f, 560f, 30f), Potongan("KOPI SUSU", 120f, 415f, 30f),
                Potongan("50.000", 640f, 563f, 30f), Potongan("25.000", 640f, 417f, 30f), Potongan("25.000", 640f, 518f, 30f),
            ),
        )
        assertEquals(listOf("KOPI SUSU 25.000", "TOTAL 25.000", "TUNAI 50.000"), b)
    }

    @Test fun fotoMiringTidakMenukarBaris() {
        // Miring naik ke kanan: harga TOTAL berada tepat setinggi label baris di atasnya.
        val m = -0.08f
        fun p(t: String, x: Float, dasar: Float) = Potongan(t, x, dasar + m * x, 28f, m)
        val b = AturanStruk.susun(
            listOf(
                p("Subtotal", 100f, 400f), p("99.000", 650f, 400f), p("Diskon", 100f, 444f), p("9.000", 650f, 444f),
                p("Total", 80f, 488f), p("90.000", 650f, 488f),
            ),
        )
        assertEquals(listOf("Subtotal 99.000", "Diskon 9.000", "Total 90.000"), b)
        assertEquals(90_000L, AturanStruk.urai(b, hariIni).nominal)
    }
}
