package id.magflow.fieldops.ui.layar

import android.Manifest
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import id.magflow.fieldops.data.Site
import id.magflow.fieldops.ui.BarisHasil
import id.magflow.fieldops.ui.LocalNav
import id.magflow.fieldops.ui.LocalWadah
import id.magflow.fieldops.ui.SuksesKiriman
import id.magflow.fieldops.ui.TeksGalat
import id.magflow.fieldops.ui.beranda
import id.magflow.fieldops.ui.komponen.BarisCentang
import id.magflow.fieldops.ui.komponen.BarisInfo
import id.magflow.fieldops.ui.komponen.DenganIzin
import id.magflow.fieldops.ui.komponen.Isian
import id.magflow.fieldops.ui.komponen.Kartu
import id.magflow.fieldops.ui.komponen.LayarGulir
import id.magflow.fieldops.ui.komponen.Nada
import id.magflow.fieldops.ui.komponen.Pesan
import id.magflow.fieldops.ui.komponen.PindaiWajah
import id.magflow.fieldops.ui.komponen.TombolKedua
import id.magflow.fieldops.ui.komponen.TombolTahan
import id.magflow.fieldops.ui.komponen.TombolUtama
import id.magflow.fieldops.ui.rememberPengirim
import id.magflow.fieldops.ui.tema.Warna
import id.magflow.fieldops.util.DeteksiKedip
import id.magflow.fieldops.util.Lokasi
import id.magflow.fieldops.util.MasalahLokasi
import id.magflow.fieldops.util.Titik
import id.magflow.fieldops.util.Wajah
import id.magflow.fieldops.util.Waktu
import id.magflow.fieldops.util.adaJaringan
import kotlinx.coroutines.launch
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.put
import java.time.Duration
import java.time.OffsetDateTime

/** Butir APD wajib, sama dengan BUTIR_APD di lib/kontrak/hp.ts. */
val BUTIR_APD = listOf("Helm", "Rompi", "Sepatu safety", "Sarung tangan", "Kacamata")

private enum class Tahap { LOKASI, APD, WAJAH, KONFIRMASI }

@Composable
fun LayarAbsen() {
    val nav = LocalNav.current
    val b = beranda() ?: return
    val site = b.site
    if (site == null) {
        LayarGulir("Absen", kembali = nav::kembali) { Pesan("Anda belum ditugaskan ke site mana pun. Hubungi site lead atau HR.", Nada.WASPADA) }
        return
    }
    val jenis = when {
        b.absenHariIni.masuk == null -> "masuk"
        b.absenHariIni.pulang == null -> "pulang"
        else -> null
    }
    if (jenis == null) {
        LayarGulir("Absen", kembali = nav::kembali) {
            Pesan("Absen hari ini sudah lengkap: masuk ${Waktu.jam(b.absenHariIni.masuk, site.zonaWaktu)}, pulang ${Waktu.jam(b.absenHariIni.pulang, site.zonaWaktu)}.", Nada.AMAN)
        }
        return
    }
    DenganIzin(
        listOf(Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION),
        "Absen $jenis",
        "Lokasi diambil sekali saat absen untuk memastikan Anda berada di area ${site.nama}.",
        onBatal = nav::kembali,
    ) { AlurAbsen(site, jenis, b.fitToWorkHariIni) }
}

@Composable
private fun AlurAbsen(site: Site, jenis: String, sudahFit: Boolean) {
    val w = LocalWadah.current
    val nav = LocalNav.current
    val ctx = LocalContext.current
    val cakupan = rememberCoroutineScope()
    val pengirim = rememberPengirim()

    var tahap by remember { mutableStateOf(Tahap.LOKASI) }
    var titik by remember { mutableStateOf<Titik?>(null) }
    var masalah by remember { mutableStateOf<String?>(null) }
    var mencari by remember { mutableStateOf(false) }
    var alasanLuar by remember { mutableStateOf("") }
    val apd = remember { mutableStateListOf<String>() }
    var percobaan by remember { mutableIntStateOf(0) }
    var skor by remember { mutableFloatStateOf(0f) }
    var cocok by remember { mutableStateOf(false) }
    var pindai by remember { mutableStateOf(false) }

    val idKirim = pengirim.idKlien
    if (idKirim != null) {
        val masukIso = beranda()?.absenHariIni?.masuk
        SuksesKiriman(
            idKirim,
            judul = if (jenis == "masuk") "Absen masuk tercatat" else "Absen pulang tercatat",
            keterangan = "${site.nama} · ${Waktu.jamMs(w.sesi.waktuSekarang(), site.zonaWaktu)} ${Waktu.singkatZona(site.zonaWaktu)}",
            onSelesai = { nav.keBeranda(); cakupan.launch { w.repo.segarkan() } },
        ) { hasil ->
            if (jenis == "pulang" && masukIso != null) {
                val durasi = runCatching { Duration.between(OffsetDateTime.parse(masukIso), OffsetDateTime.now()).toMinutes() }.getOrNull()
                if (durasi != null) BarisHasil("Durasi kerja", "${durasi / 60} jam ${durasi % 60} menit")
            }
            hasil?.let { h ->
                h["jarakM"]?.jsonPrimitive?.content?.let { BarisHasil("Jarak dari titik site", "$it m") }
                h["status"]?.jsonPrimitive?.content?.let { if (it == "menunggu") BarisHasil("Status", "Menunggu persetujuan site lead") }
                h["lemburJam"]?.jsonPrimitive?.content?.toDoubleOrNull()?.let { if (it > 0) BarisHasil("Lembur diajukan otomatis", "$it jam") }
            }
            if (!cocok) BarisHasil("Wajah", "Diteruskan ke HR untuk diperiksa")
        }
        return
    }

    fun ambilLokasi() {
        mencari = true
        masalah = null
        cakupan.launch {
            val t = Lokasi.ambil(ctx)
            mencari = false
            if (t == null) {
                masalah = "Lokasi tidak didapat. Pastikan GPS menyala lalu coba lagi."
                return@launch
            }
            val m: MasalahLokasi? = Lokasi.periksa(t, w.sesi)
            if (m != null) {
                masalah = m.pesan
                w.repo.antre(
                    "anomali_lokasi", "Catatan lokasi tidak wajar",
                    buildJsonObject {
                        put("siteId", site.id); put("alasan", m.kode); put("lat", t.lat); put("lng", t.lng); put("akurasi", t.akurasi.toDouble())
                        put("detail", "Saat absen $jenis")
                    },
                )
                return@launch
            }
            w.sesi.simpanLokasiTerakhir(t.lat, t.lng, t.waktuMs)
            titik = t
        }
    }

    LaunchedEffect(Unit) { ambilLokasi() }

    if (pindai) {
        val terdaftar = remember { w.sesi.wajahTersimpan().values }
        val kedip = remember { DeteksiKedip() }
        val bingkai = remember { intArrayOf(0) }
        val terbaik = remember { floatArrayOf(0f) }
        val tuntas = remember { booleanArrayOf(false) }
        PindaiWajah(
            judul = "Cocokkan wajah · percobaan ${percobaan + 1} dari ${Wajah.MAKS_PERCOBAAN}",
            petunjukAwal = "Kedipkan mata sekali",
            onBatal = { pindai = false },
        ) { f ->
            if (tuntas[0]) return@PindaiWajah "Memeriksa…"
            if (!kedip.selesai) {
                kedip.umpan(f.face)
                return@PindaiWajah if (kedip.selesai) "Lihat lurus ke kamera" else "Kedipkan mata sekali"
            }
            if (!Wajah.lurus(f.face)) return@PindaiWajah "Lihat lurus ke kamera"
            terbaik[0] = maxOf(terbaik[0], Wajah.skor(f.vektor, terdaftar))
            bingkai[0]++
            if (terbaik[0] >= Wajah.AMBANG_COCOK || bingkai[0] >= 12) {
                tuntas[0] = true
                val s = terbaik[0]
                cakupan.launch {
                    percobaan++
                    skor = maxOf(skor, s)
                    if (s >= Wajah.AMBANG_COCOK) { cocok = true; pindai = false; tahap = Tahap.KONFIRMASI }
                    else pindai = false
                }
            }
            "Memeriksa…"
        }
        return
    }

    val t = titik
    val jarak = t?.let { Lokasi.jarakM(it.lat, it.lng, site.lat, site.lng) }
    val luarArea = jarak != null && jarak > site.radiusM

    LayarGulir(
        "Absen $jenis",
        kembali = nav::kembali,
        subjudul = site.nama,
        bawah = {
            when (tahap) {
                Tahap.LOKASI -> TombolUtama(
                    "Lanjut",
                    aktif = t != null && (!luarArea || alasanLuar.trim().length >= 5),
                    onClick = { tahap = Tahap.APD },
                )
                Tahap.APD -> TombolUtama("Lanjut ke pindai wajah", aktif = apd.size == BUTIR_APD.size, onClick = { tahap = Tahap.WAJAH })
                Tahap.WAJAH -> {
                    if (percobaan < Wajah.MAKS_PERCOBAAN) TombolUtama(if (percobaan == 0) "Pindai wajah" else "Coba lagi", onClick = { pindai = true })
                    else TombolUtama("Lanjutkan, diperiksa HR", onClick = { tahap = Tahap.KONFIRMASI })
                }
                Tahap.KONFIRMASI -> {
                    TeksGalat(pengirim.galat)
                    TombolTahan("Tahan untuk absen $jenis", onSelesai = {
                        val tt = titik ?: return@TombolTahan
                        pengirim.kirim(
                            "absen", "Absen $jenis ${site.nama}",
                            buildJsonObject {
                                put("jenis", jenis)
                                put("siteId", site.id)
                                put("lat", tt.lat)
                                put("lng", tt.lng)
                                put("akurasi", tt.akurasi.toDouble())
                                put("waktuHp", Waktu.isoMs(System.currentTimeMillis()))
                                put("offline", !adaJaringan(ctx))
                                put("apd", JsonArray(BUTIR_APD.map { a -> buildJsonObject { put("item", a); put("ok", a in apd) } }))
                                put("wajahCocok", cocok)
                                put("skorWajah", (skor * 1000).toInt() / 1000.0)
                                put("percobaanWajah", percobaan.coerceIn(1, 10))
                                if (luarArea) put("alasanLuarArea", alasanLuar.trim())
                            },
                        )
                    })
                }
            }
        },
    ) {
        if (jenis == "masuk" && !sudahFit) {
            Pesan("Anda belum mengisi fit to work hari ini.", Nada.WASPADA)
            TombolKedua("Isi fit to work", onClick = { nav.buka("fit") })
        }
        // 1. Lokasi
        Kartu {
            Text("Lokasi", style = MaterialTheme.typography.titleSmall, color = Warna.TeksRedup)
            when {
                mencari -> Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    CircularProgressIndicator(Modifier.padding(2.dp), strokeWidth = 2.dp, color = Warna.Biru)
                    Text("Mencari sinyal GPS…", style = MaterialTheme.typography.bodyMedium)
                }
                masalah != null -> {
                    Pesan(masalah!!, Nada.BAHAYA)
                    TombolKedua("Ambil ulang lokasi", onClick = { ambilLokasi() })
                }
                t != null && jarak != null -> {
                    BarisInfo("Jarak ke titik site", "${jarak.toInt()} m (batas ${site.radiusM} m)", tebal = true)
                    BarisInfo("Akurasi GPS", "± ${t.akurasi.toInt()} m")
                    if (luarArea) {
                        Pesan("Anda di luar area site. Absen tetap tercatat dan menunggu persetujuan site lead.", Nada.WASPADA)
                        if (tahap == Tahap.LOKASI) Isian(alasanLuar, { alasanLuar = it }, "Alasan di luar area", petunjuk = "Contoh: belanja material di toko", baris = 2)
                    } else {
                        Pesan("Anda di dalam area ${site.nama}.", Nada.AMAN)
                    }
                    if (tahap == Tahap.LOKASI) TombolKedua("Ambil ulang lokasi", onClick = { ambilLokasi() })
                }
            }
        }
        // 2. APD
        if (tahap.ordinal >= Tahap.APD.ordinal) {
            Kartu {
                Text(if (jenis == "masuk") "APD yang Anda pakai" else "APD dalam kondisi baik", style = MaterialTheme.typography.titleSmall, color = Warna.TeksRedup)
                BUTIR_APD.forEach { a ->
                    BarisCentang(a, a in apd, { c -> if (c) apd.add(a) else apd.remove(a) })
                }
                if (apd.size < BUTIR_APD.size) Text("Semua APD wajib lengkap sebelum absen.", style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar)
            }
        }
        // 3. Wajah
        if (tahap.ordinal >= Tahap.WAJAH.ordinal) {
            Kartu {
                Text("Wajah", style = MaterialTheme.typography.titleSmall, color = Warna.TeksRedup)
                when {
                    cocok -> Pesan("Wajah cocok.", Nada.AMAN)
                    percobaan >= Wajah.MAKS_PERCOBAAN -> Pesan("Wajah belum cocok setelah 3 kali. Absen tetap bisa disimpan dan HR akan memeriksa.", Nada.WASPADA)
                    percobaan > 0 -> Pesan("Wajah belum cocok. Pastikan cahaya cukup dan wajah tidak tertutup.", Nada.WASPADA)
                    else -> Text("Kedipkan mata sekali lalu lihat lurus ke kamera.", style = MaterialTheme.typography.bodyMedium, color = Warna.Teks)
                }
            }
        }
        if (tahap == Tahap.KONFIRMASI) {
            Column(Modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Text("Jam absen dicatat dari server saat terkirim. Tanpa sinyal, jam HP dipakai dan ditandai.", style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar)
            }
        }
    }
}
