package id.magflow.fieldops.ui.layar

import android.Manifest
import androidx.activity.compose.BackHandler
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.BackHand
import androidx.compose.material.icons.outlined.Check
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.Checkroom
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.Engineering
import androidx.compose.material.icons.outlined.Hiking
import androidx.compose.material.icons.outlined.Visibility
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.sp
import id.magflow.fieldops.ui.komponen.Lencana
import id.magflow.fieldops.ui.komponen.Alis
import id.magflow.fieldops.ui.komponen.IkonStatusGelap
import id.magflow.fieldops.ui.komponen.TombolTahanBulat
import id.magflow.fieldops.ui.komponen.PetaAbsen
import id.magflow.fieldops.ui.komponen.Pemisah
import id.magflow.fieldops.ui.komponen.SudutTombol
import id.magflow.fieldops.ui.tema.Gerak
import id.magflow.fieldops.ui.tema.LocalMulaiLayar
import id.magflow.fieldops.ui.tema.TeksGulir
import id.magflow.fieldops.ui.tema.muncul
import id.magflow.fieldops.ui.tema.rememberMulaiLayar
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
            judul = if (jenis == "masuk") "Kamu sudah masuk" else "Kamu sudah pulang",
            keterangan = "${Waktu.jamMs(w.sesi.waktuSekarang(), site.zonaWaktu)} ${Waktu.singkatZona(site.zonaWaktu)} menurut jam server, ${site.nama}.",
            onSelesai = { nav.keBeranda(); cakupan.launch { w.repo.segarkan() } },
            tombol = "Kembali ke beranda",
            tautan = if (jenis == "masuk") "Isi laporan harian sekarang" to { nav.keBeranda(); nav.buka("laporan") } else null,
        ) { hasil ->
            if (cocok) BarisHasil("Wajah", "Cocok ${(skor * 100).toInt()}%")
            BarisHasil("APD", "${apd.size} dari ${BUTIR_APD.size}")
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
            judul = "Mencocokkan wajah",
            petunjukAwal = "Kedipkan mata sekali",
            onBatal = { pindai = false; if (percobaan == 0) tahap = Tahap.APD },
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
    val bisaKirim = t != null && (!luarArea || alasanLuar.trim().length >= 5)
    LayarGulir(
        "Absen ${jenis}",
        kembali = nav::kembali,
        subjudul = site.nama,
        gelap = true,
        bawah = {
            Text(
                when {
                    t == null -> "Tunggu lokasi ditemukan dulu."
                    luarArea && alasanLuar.trim().length < 5 -> "Tulis alasan di luar area dulu (minimal 5 huruf)."
                    else -> "Tahan sebentar agar tidak terkirim tanpa sengaja. Setelah ini cek APD dan foto wajah."
                },
                style = MaterialTheme.typography.labelSmall, color = Color.White.copy(alpha = 0.6f), textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth(),
            )
        },
    ) {
        // Judul status besar di atas navy, seperti kepala halaman website.
        Column(Modifier.muncul(0)) {
            Alis("${Waktu.hariIni(sekarang, site.zonaWaktu)} · ${Waktu.jamMs(sekarang, site.zonaWaktu)}")
            Text(
                when {
                    mencari -> "Mencari lokasi…"
                    masalah != null -> "Lokasi belum ditemukan."
                    luarArea -> "Di luar area kerja."
                    t != null -> "Anda di lokasi."
                    else -> "Siap absen."
                },
                color = Color.White,
                style = MaterialTheme.typography.displaySmall.copy(fontSize = 30.sp, lineHeight = 34.sp, letterSpacing = (-0.9).sp),
                modifier = Modifier.padding(top = 8.dp),
            )
            Text(
                if (t != null && jarak != null) "${jarakTeks(jarak)} dari titik site · GPS ${t.akurasi.toInt()} m"
                else "Shift ${site.shift}, ${site.jamMasuk.replace(':', '.')} sampai ${site.jamPulang.replace(':', '.')}",
                style = MaterialTheme.typography.bodyMedium, color = Color.White.copy(alpha = 0.7f), modifier = Modifier.padding(top = 6.dp),
            )
        }
        LangkahMasukPulang(jenis, beranda()?.absenHariIni?.masuk?.let { Waktu.jam(it, site.zonaWaktu) }, Modifier.muncul(1))
        Box(Modifier.fillMaxWidth().padding(vertical = 4.dp).muncul(2), contentAlignment = Alignment.Center) {
            TombolTahanBulat("Tahan untuk\nabsen $jenis", aktif = bisaKirim, onSelesai = { tahap = Tahap.APD })
        }
        if (luarArea) {
            Kartu {
                Pesan("Absen tetap tercatat dan menunggu persetujuan site lead.", Nada.WASPADA)
                Isian(alasanLuar, { alasanLuar = it }, "Alasan di luar area", petunjuk = "Contoh: belanja material di toko", baris = 2)
            }
        }
        Kartu(Modifier.muncul(3), padding = 0.dp) {
            PetaAbsen(site, t?.let { it.lat to it.lng }, t?.akurasi)
            Column(Modifier.padding(start = 14.dp, end = 14.dp, bottom = 14.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                when {
                    mencari -> Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        CircularProgressIndicator(Modifier.size(16.dp), strokeWidth = 2.dp, color = Warna.Biru)
                        Text("Mencari sinyal GPS…", style = MaterialTheme.typography.bodyMedium)
                    }
                    masalah != null -> {
                        Pesan(masalah!!, Nada.BAHAYA)
                        TombolKedua("Ambil ulang lokasi", onClick = { ambilLokasi() })
                    }
                    t != null && jarak != null -> {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text(if (luarArea) "Di luar area kerja" else "Di dalam area kerja", style = MaterialTheme.typography.titleSmall, color = Warna.Teks, modifier = Modifier.weight(1f))
                            Lencana(if (luarArea) "Luar area" else "Siap", if (luarArea) Nada.WASPADA else Nada.AMAN)
                        }
                        Text(
                            "Batas ${site.radiusM} m dari titik pusat. GPS asli, akurasi ${t.akurasi.toInt()} m.",
                            style = MaterialTheme.typography.bodySmall, color = Warna.TeksRedup,
                        )
                        Text(
                            "Ambil ulang lokasi", style = MaterialTheme.typography.labelMedium, color = Warna.Biru,
                            modifier = Modifier.clip(RoundedCornerShape(6.dp)).clickable(role = Role.Button) { ambilLokasi() }.padding(vertical = 6.dp),
                        )
                    }
                }
            }
        }
        if (jenis == "masuk" && !sudahFit) {
            Kartu(onClick = { nav.buka("fit") }) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text("Kamu belum mengisi fit to work hari ini.", style = MaterialTheme.typography.bodyMedium, color = Warna.Waspada, modifier = Modifier.weight(1f))
                    Text("Isi sekarang", style = MaterialTheme.typography.labelMedium, color = Warna.Biru)
                }
            }
        }
        beranda()?.ringkasanBulan?.let { r ->
            Text("${r.hariMasuk} hari masuk bulan ini. Jam absen dicatat dari server saat terkirim.", style = MaterialTheme.typography.labelSmall, color = Color.White.copy(alpha = 0.55f))
        }
    }
}

private fun jarakTeks(m: Double): String = if (m >= 1000) "%.1f km".format(java.util.Locale("id", "ID"), m / 1000) else "${m.toInt()} m"

/** Penanda tahap hari ini: Masuk lalu Pulang. Bukan tombol; mengikuti jam absen yang tercatat. */
@Composable
private fun LangkahMasukPulang(jenis: String, jamMasuk: String?, modifier: Modifier) {
    Row(modifier.fillMaxWidth().clip(SudutTombol).background(Color.White.copy(alpha = 0.08f)).padding(3.dp)) {
        listOf("masuk" to (if (jamMasuk != null) "Masuk $jamMasuk" else "Masuk"), "pulang" to "Pulang").forEach { (k, label) ->
            val aktif = k == jenis
            Box(
                Modifier.weight(1f).heightIn(min = 38.dp).clip(RoundedCornerShape(8.dp)).background(if (aktif) Color.White else Color.Transparent),
                contentAlignment = Alignment.Center,
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    if (k == "masuk" && jamMasuk != null) Icon(Icons.Outlined.CheckCircle, null, tint = if (aktif) Warna.Aman else Color(0xFF4ADE80), modifier = Modifier.size(16.dp).padding(end = 4.dp))
                    Text(label, style = MaterialTheme.typography.labelMedium, color = if (aktif) Warna.Navy else Color.White.copy(alpha = 0.7f))
                }
            }
        }
    }
}

private fun ikonApd(a: String): ImageVector = when {
    a.startsWith("Helm") -> Icons.Outlined.Engineering
    a.startsWith("Rompi") -> Icons.Outlined.Checkroom
    a.startsWith("Sepatu") -> Icons.Outlined.Hiking
    a.startsWith("Sarung") -> Icons.Outlined.BackHand
    else -> Icons.Outlined.Visibility
}

/** Langkah 1: cek APD, layar penuh sesuai desain. Centang memantul saat diketuk; bilah ikut terisi. */
@Composable
private fun LangkahApd(jenis: String, apd: MutableList<String>, onTutup: () -> Unit, onLanjut: () -> Unit) {
    BackHandler(onBack = onTutup)
    val mulai = rememberMulaiLayar()
    CompositionLocalProvider(LocalMulaiLayar provides mulai) {
        IkonStatusGelap()
        Column(Modifier.fillMaxSize().background(Color.White).statusBarsPadding().navigationBarsPadding()) {
            Row(Modifier.fillMaxWidth().padding(start = 4.dp, end = 16.dp), verticalAlignment = Alignment.CenterVertically) {
                IconButton(onClick = onTutup) { Icon(Icons.Outlined.Close, contentDescription = "Tutup", tint = Warna.Navy) }
                Spacer(Modifier.weight(1f))
                Text("Langkah 1 dari 2", style = MaterialTheme.typography.labelSmall, color = Warna.TeksSamar)
            }
            Column(Modifier.weight(1f).padding(horizontal = 20.dp)) {
                Text(if (jenis == "masuk") "APD sudah dipakai?" else "APD masih lengkap?", style = MaterialTheme.typography.headlineSmall, color = Warna.Teks, modifier = Modifier.muncul(0))
                Text("Ketuk yang sudah kamu pakai.", style = MaterialTheme.typography.bodyMedium, color = Warna.TeksSamar, modifier = Modifier.padding(top = 2.dp, bottom = 12.dp).muncul(0))
                BUTIR_APD.forEachIndexed { i, a ->
                    val pakai = a in apd
                    val skala by animateFloatAsState(if (pakai) 1f else 0f, if (pakai) Gerak.pegasLentur() else tween(Gerak.CEPAT), label = "cek$i")
                    val warnaTeks by animateColorAsState(if (pakai) Warna.Biru else Warna.Teks, tween(Gerak.CEPAT), label = "teks$i")
                    if (i > 0) Pemisah()
                    Row(
                        Modifier.fillMaxWidth().muncul(i + 1).heightIn(min = 56.dp)
                            .toggleable(pakai, role = Role.Checkbox) { c -> if (c) apd.add(a) else apd.remove(a) },
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Icon(ikonApd(a), null, tint = warnaTeks, modifier = Modifier.size(22.dp))
                        Text(a, style = MaterialTheme.typography.bodyLarge, color = warnaTeks, fontWeight = if (pakai) FontWeight.SemiBold else FontWeight.Normal, modifier = Modifier.weight(1f).padding(start = 14.dp))
                        Box(Modifier.size(26.dp).clip(CircleShape).border(1.5.dp, if (pakai) Warna.Biru else Warna.GarisTegas, CircleShape), contentAlignment = Alignment.Center) {
                            Box(Modifier.size(26.dp).graphicsLayer { scaleX = skala; scaleY = skala }.clip(CircleShape).background(Warna.Biru), contentAlignment = Alignment.Center) {
                                Icon(Icons.Outlined.Check, null, tint = Color.White, modifier = Modifier.size(16.dp))
                            }
                        }
                    }
                }
            }
            Column(Modifier.padding(20.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Row {
                    Text("Semuanya wajib", style = MaterialTheme.typography.labelSmall, color = Warna.TeksSamar, modifier = Modifier.weight(1f))
                    Text("${apd.size} dari ${BUTIR_APD.size}", style = MaterialTheme.typography.labelSmall, color = Warna.TeksSamar)
                }
                val isi by animateFloatAsState(apd.size / BUTIR_APD.size.toFloat(), Gerak.pegas(), label = "isiApd")
                Box(Modifier.fillMaxWidth().height(4.dp).clip(RoundedCornerShape(2.dp)).background(Warna.Garis)) {
                    Box(Modifier.fillMaxHeight().fillMaxWidth(isi).clip(RoundedCornerShape(2.dp)).background(Warna.Biru))
                }
                TombolUtama("Lanjut ke foto wajah", aktif = apd.size == BUTIR_APD.size, onClick = onLanjut)
            }
        }
    }
}
