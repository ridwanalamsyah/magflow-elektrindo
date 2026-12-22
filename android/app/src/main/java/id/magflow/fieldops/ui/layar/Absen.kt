package id.magflow.fieldops.ui.layar

import id.magflow.fieldops.ui.komponen.TombolBulat
import id.magflow.fieldops.ui.komponen.GrupBaris
import id.magflow.fieldops.ui.komponen.BarisCentang
import androidx.compose.material.icons.automirrored.outlined.ArrowBack
import androidx.compose.material.icons.outlined.MyLocation
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.ui.text.font.FontWeight
import android.Manifest
import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material3.Icon
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.sp
import id.magflow.fieldops.ui.komponen.PetaAbsen
import id.magflow.fieldops.ui.komponen.SudutTombol
import id.magflow.fieldops.ui.tema.TeksGulir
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
import id.magflow.fieldops.ui.komponen.DenganIzin
import id.magflow.fieldops.ui.komponen.Isian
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
    var jamKirim by remember { mutableLongStateOf(0L) }

    val idKirim = pengirim.idKlien
    if (idKirim != null) {
        val masukIso = beranda()?.absenHariIni?.masuk
        SuksesKiriman(
            idKirim,
            judul = Waktu.jamMs(jamKirim, site.zonaWaktu),
            keterangan = "Absen $jenis tercatat\n${site.nama}",
            angka = true,
            onSelesai = { nav.keBeranda(); cakupan.launch { w.repo.segarkan() } },
            tombol = "Kembali ke Beranda",
            tautan = when {
                jenis == "masuk" && !sudahFit -> "Isi fit to work" to { nav.keBeranda(); nav.buka("fit") }
                jenis == "masuk" -> "Isi laporan harian" to { nav.keBeranda(); nav.buka("laporan") }
                beranda()?.laporanHariIni == null -> "Isi laporan harian" to { nav.keBeranda(); nav.buka("laporan") }
                else -> null
            },
        ) { hasil ->
            if (jenis == "pulang" && masukIso != null) {
                val durasi = runCatching { Duration.between(OffsetDateTime.parse(masukIso), OffsetDateTime.now()).toMinutes() }.getOrNull()
                if (durasi != null) BarisHasil("Durasi kerja", "${durasi / 60} jam ${durasi % 60} menit")
            }
            hasil?.let { h ->
                h["jarakM"]?.jsonPrimitive?.content?.toDoubleOrNull()?.let { BarisHasil("Jarak dari titik pusat", jarakTeks(it)) }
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
            judul = "Kedipkan mata sekali",
            petunjukAwal = "Langkah 2 dari 2",
            onBatal = { pindai = false; if (percobaan == 0) tahap = Tahap.APD },
        ) { f ->
            if (tuntas[0]) return@PindaiWajah "Memeriksa…"
            if (!kedip.selesai) {
                kedip.umpan(f.face)
                return@PindaiWajah if (kedip.selesai) "Lihat lurus ke kamera" else "Langkah 2 dari 2"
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
                    else { pindai = false; tahap = Tahap.WAJAH }
                }
            }
            "Memeriksa…"
        }
        return
    }

    val t = titik
    val jarak = t?.let { Lokasi.jarakM(it.lat, it.lng, site.lat, site.lng) }
    val luarArea = jarak != null && jarak > site.radiusM

    fun kirim() {
        val tt = titik ?: return
        jamKirim = w.sesi.waktuSekarang()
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
    }
    // Wajah cocok → langsung kirim: niat absen sudah dikonfirmasi dengan menahan tombol di awal.
    LaunchedEffect(tahap) { if (tahap == Tahap.KONFIRMASI) kirim() }

    when (tahap) {
        Tahap.APD -> {
            LangkahApd(jenis, apd, onTutup = { tahap = Tahap.LOKASI }, onLanjut = { tahap = Tahap.WAJAH; pindai = percobaan == 0 })
            return
        }
        Tahap.WAJAH -> {
            LayarGulir("Cocokkan wajah", kembali = { tahap = Tahap.APD }, subjudul = "Langkah 2 dari 2", bawah = {
                if (percobaan < Wajah.MAKS_PERCOBAAN) TombolUtama("Coba lagi", onClick = { pindai = true })
                else TombolUtama("Kirim absen, diperiksa HR", onClick = { tahap = Tahap.KONFIRMASI })
            }) {
                if (percobaan >= Wajah.MAKS_PERCOBAAN) Pesan("Wajah belum cocok setelah 3 kali. Absen tetap bisa dikirim dan HR akan memeriksanya.", Nada.WASPADA)
                else Pesan("Wajah belum cocok (percobaan $percobaan dari ${Wajah.MAKS_PERCOBAAN}). Pastikan cahaya cukup dan wajah tidak tertutup masker atau helm.", Nada.WASPADA)
            }
            return
        }
        Tahap.KONFIRMASI -> {
            LayarGulir("Mengirim absen", kembali = null) {
                TeksGalat(pengirim.galat)
                if (pengirim.galat != null) TombolUtama("Coba simpan lagi", onClick = { kirim() })
                else Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    CircularProgressIndicator(Modifier.size(18.dp), strokeWidth = 2.dp, color = Warna.Biru)
                    Text("Menyimpan absen…", style = MaterialTheme.typography.bodyMedium)
                }
            }
            return
        }
        Tahap.LOKASI -> Unit
    }

    val sekarang = jamServer()
    var tinggiLembar by remember { mutableIntStateOf(0) }
    val siap = t != null && (!luarArea || alasanLuar.trim().length >= 5)
    val kepadatan = LocalDensity.current
    BoxWithConstraints(Modifier.fillMaxSize().background(Color(0xFFEDF1F7)).imePadding()) {
        val sisaPeta = maxHeight - with(kepadatan) { tinggiLembar.toDp() } + 22.dp
        // Peta mengisi bagian atas; lembar putih di bawah selalu dalam jangkauan jempol.
        PetaAbsen(site, t?.let { it.lat to it.lng }, t?.akurasi, Modifier.fillMaxWidth().height(sisaPeta.coerceAtLeast(160.dp)), luar = luarArea)
        Row(Modifier.fillMaxWidth().statusBarsPadding().padding(horizontal = 16.dp, vertical = 8.dp)) {
            TombolBulat(Icons.AutoMirrored.Outlined.ArrowBack, "Kembali", nav::kembali, ukuranIkon = 22.dp, alas = true)
            Spacer(Modifier.weight(1f))
            TombolBulat(Icons.Outlined.MyLocation, "Ambil ulang lokasi", { if (!mencari) ambilLokasi() }, ukuranIkon = 22.dp, alas = true)
        }
        Column(
            Modifier.align(Alignment.BottomCenter).fillMaxWidth().heightIn(max = maxHeight - 120.dp).onSizeChanged { tinggiLembar = it.height }
                .clip(RoundedCornerShape(topStart = 22.dp, topEnd = 22.dp)).background(Color.White),
        ) {
            Column(Modifier.weight(1f, fill = false).verticalScroll(rememberScrollState()).padding(start = 20.dp, end = 20.dp, top = 20.dp, bottom = 14.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
                LangkahMasukPulang(jenis, beranda()?.absenHariIni?.masuk?.let { Waktu.jam(it, site.zonaWaktu) }, Modifier)
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Box(Modifier.weight(1f)) { TeksGulir(Waktu.jamMs(sekarang, site.zonaWaktu), MaterialTheme.typography.displaySmall.copy(fontSize = 46.sp, lineHeight = 52.sp, letterSpacing = (-1.5).sp), Warna.Teks) }
                    Column(horizontalAlignment = Alignment.End) {
                        Text(Waktu.hariIni(sekarang, site.zonaWaktu), style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar)
                        Text("Shift ${site.jamMasuk.replace(':', '.')} sampai ${site.jamPulang.replace(':', '.')}", style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar)
                    }
                }
                when {
                    masalah != null -> {
                        Pesan(masalah!!, Nada.BAHAYA, judul = "Lokasi belum didapat")
                        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                            TombolKedua("Pengaturan GPS", onClick = { runCatching { ctx.startActivity(android.content.Intent(android.provider.Settings.ACTION_LOCATION_SOURCE_SETTINGS)) } }, modifier = Modifier.weight(1f))
                            TombolKedua("Coba lagi", onClick = { ambilLokasi() }, modifier = Modifier.weight(1f))
                        }
                    }
                    t == null || jarak == null -> Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        CircularProgressIndicator(Modifier.size(18.dp), strokeWidth = 2.dp, color = Warna.Biru)
                        Text("Mencari lokasi Anda", style = MaterialTheme.typography.bodyMedium, color = Warna.TeksRedup)
                    }
                    luarArea -> {
                        Pesan("Anda ${jarakTeks(jarak)} dari site. Absen tetap tercatat dan diperiksa site lead.", Nada.WASPADA)
                        Isian(alasanLuar, { alasanLuar = it }, "Alasan di luar area", petunjuk = "Contoh: ambil material di gudang", baris = 2)
                    }
                    else -> Row {
                        Icon(Icons.Filled.CheckCircle, null, tint = Warna.Aman, modifier = Modifier.size(20.dp))
                        Column(Modifier.padding(start = 10.dp)) {
                            Text("Di dalam area ${site.nama}", style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.SemiBold, color = Warna.Aman)
                            Text("${jarakTeks(jarak)} dari titik pusat, akurasi GPS ${t.akurasi.toInt()} m", style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar)
                        }
                    }
                }
            }
            Column(Modifier.fillMaxWidth().padding(horizontal = 20.dp, vertical = 12.dp).navigationBarsPadding()) {
                TombolTahan("Tahan untuk absen $jenis", aktif = siap, onSelesai = { tahap = Tahap.APD })
            }
        }
    }
}

private fun jarakTeks(m: Double): String = if (m >= 1000) "%.1f km".format(java.util.Locale("id", "ID"), m / 1000) else "${m.toInt()} m"

/** Penanda tahap hari ini: Masuk lalu Pulang. Bukan tombol; mengikuti jam absen yang tercatat. */
@Composable
private fun LangkahMasukPulang(jenis: String, jamMasuk: String?, modifier: Modifier) {
    Row(modifier.fillMaxWidth().clip(SudutTombol).background(Warna.Isi).padding(4.dp)) {
        listOf("masuk" to (if (jamMasuk != null) "Masuk $jamMasuk" else "Masuk"), "pulang" to "Pulang").forEach { (k, label) ->
            val aktif = k == jenis
            Box(
                Modifier.weight(1f).heightIn(min = 38.dp).then(if (aktif) Modifier.shadow(1.5.dp, RoundedCornerShape(9.dp)).background(Color.White, RoundedCornerShape(9.dp)) else Modifier),
                contentAlignment = Alignment.Center,
            ) { Text(label, style = MaterialTheme.typography.labelMedium, fontWeight = if (aktif) FontWeight.SemiBold else FontWeight.Medium, color = if (aktif) Warna.Teks else Warna.TeksSamar) }
        }
    }
}

/** Langkah 1: APD. Semua butir wajib dicentang sebelum foto wajah. */
@Composable
private fun LangkahApd(jenis: String, apd: MutableList<String>, onTutup: () -> Unit, onLanjut: () -> Unit) {
    BackHandler(onBack = onTutup)
    val belum = BUTIR_APD.filter { it !in apd }
    LayarGulir(
        if (jenis == "masuk") "APD sudah lengkap?" else "APD masih lengkap?", kembali = onTutup, subjudul = "Centang yang sedang Anda pakai.",
        aksi = { Text("Langkah 1 dari 2", style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar, modifier = Modifier.padding(end = 8.dp)) },
        bawah = {
            if (belum.isNotEmpty()) Text(
                if (belum.size == 1) "${belum[0]} belum dicentang" else "${belum.size} alat belum dicentang",
                style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar, textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth(),
            )
            TombolUtama("Lanjut ke foto wajah", aktif = belum.isEmpty(), onClick = onLanjut)
        },
    ) {
        GrupBaris { BUTIR_APD.forEach { a -> BarisCentang(a, a in apd, { c -> if (c) apd.add(a) else apd.remove(a) }) } }
    }
}
