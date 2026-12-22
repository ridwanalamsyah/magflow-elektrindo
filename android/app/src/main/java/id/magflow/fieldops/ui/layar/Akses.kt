package id.magflow.fieldops.ui.layar

import id.magflow.fieldops.ui.komponen.KerangkaAwal
import id.magflow.fieldops.ui.komponen.BarisMenu
import id.magflow.fieldops.ui.komponen.Pemisah
import id.magflow.fieldops.ui.komponen.Kosong
import id.magflow.fieldops.ui.komponen.bayangKartu
import id.magflow.fieldops.ui.komponen.SudutKartu
import id.magflow.fieldops.ui.komponen.TombolTahan
import id.magflow.fieldops.ui.komponen.LatarFoto
import id.magflow.fieldops.ui.komponen.IkonStatusPutih
import androidx.compose.material.icons.outlined.LocationOn
import androidx.compose.material.icons.outlined.Face
import androidx.compose.material.icons.outlined.PhotoCamera
import androidx.compose.material.icons.outlined.Badge
import androidx.compose.material.icons.outlined.CloudOff
import androidx.compose.material.icons.outlined.Sos
import androidx.compose.foundation.layout.width
import androidx.compose.material3.TextButton
import androidx.compose.ui.unit.sp
import androidx.biometric.BiometricManager
import androidx.biometric.BiometricManager.Authenticators.BIOMETRIC_STRONG
import androidx.biometric.BiometricPrompt
import androidx.compose.foundation.background
import id.magflow.fieldops.ui.tema.efekTekan
import id.magflow.fieldops.ui.komponen.kilau
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.Backspace
import androidx.compose.material.icons.outlined.Fingerprint
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.core.content.ContextCompat
import androidx.fragment.app.FragmentActivity
import id.magflow.fieldops.data.GalatApi
import id.magflow.fieldops.ui.LocalWadah
import id.magflow.fieldops.ui.TeksGalat
import id.magflow.fieldops.ui.beranda
import id.magflow.fieldops.ui.komponen.Isian
import id.magflow.fieldops.ui.komponen.LayarGulir
import id.magflow.fieldops.ui.komponen.Nada
import id.magflow.fieldops.ui.komponen.Pesan
import id.magflow.fieldops.ui.komponen.PindaiWajah
import id.magflow.fieldops.ui.komponen.SudutTombol
import id.magflow.fieldops.ui.komponen.TombolKedua
import id.magflow.fieldops.ui.komponen.TombolUtama
import id.magflow.fieldops.ui.tema.Warna
import id.magflow.fieldops.util.DeteksiKedip
import id.magflow.fieldops.util.Perangkat
import id.magflow.fieldops.util.Wajah
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put

// ----------------------------------------------------------------------------- Masuk

@Composable
fun LayarMasuk() {
    val w = LocalWadah.current
    val cakupan = rememberCoroutineScope()
    var akun by remember { mutableStateOf("") }
    var sandi by remember { mutableStateOf("") }
    var memuat by remember { mutableStateOf(false) }
    var galat by remember { mutableStateOf<String?>(null) }
    val bisa = akun.trim().length >= 6 && sandi.length >= 8

    var lihat by remember { mutableStateOf(false) }
    KerangkaAwal("Masuk ke FieldOps", "Pakai nomor HP dan kata sandi dari HR.", langkah = 0) {
        Isian(akun, { akun = it; galat = null }, "Nomor HP atau email", papanKetik = KeyboardType.Email)
        Spacer(Modifier.height(12.dp))
        Isian(sandi, { sandi = it; galat = null }, "Kata sandi", rahasia = !lihat, papanKetik = KeyboardType.Password)
        TextButton(onClick = { lihat = !lihat }, modifier = Modifier.align(Alignment.End)) { Text(if (lihat) "Sembunyikan" else "Tampilkan") }
        TeksGalat(galat)
        Spacer(Modifier.height(8.dp))
        TombolUtama("Masuk", aktif = bisa, memuat = memuat, teksMemuat = "Memeriksa akun…", onClick = {
            memuat = true
            cakupan.launch {
                try {
                    w.api.masuk(akun.trim(), sandi)
                    w.repo.segarkan()
                } catch (e: GalatApi) {
                    galat = e.message
                } finally {
                    memuat = false
                }
            }
        })
        Text(
            "Lupa kata sandi atau ganti HP? Hubungi HR.", style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar,
            textAlign = androidx.compose.ui.text.style.TextAlign.Center, modifier = Modifier.fillMaxWidth().padding(top = 16.dp),
        )
    }
}

// ----------------------------------------------------------------------------- Menunggu HR

@Composable
fun LayarMenungguHr() {
    val w = LocalWadah.current
    val cakupan = rememberCoroutineScope()
    var alasan by remember { mutableStateOf("") }
    var terkirim by remember { mutableStateOf(false) }
    var memuat by remember { mutableStateOf(false) }
    var galat by remember { mutableStateOf<String?>(null) }
    var status by remember { mutableStateOf("menunggu_hr") }

    LaunchedEffect(Unit) {
        while (true) {
            runCatching { w.api.statusPerangkat() }.onSuccess { s ->
                status = s
                if (s == "aktif") {
                    w.sesi.setPerangkatMenunggu(false)
                    w.repo.segarkan()
                }
            }
            delay(20_000)
        }
    }

    LayarGulir("HP baru perlu disetujui", kembali = null, subjudul = if (status == "ditolak") null else "Akun ini terdaftar di HP lain. HR perlu menyetujui HP ini dulu.", bawah = {
        if (!terkirim && status != "ditolak") TombolUtama("Kirim ke HR", aktif = alasan.trim().length >= 5, memuat = memuat, onClick = {
            memuat = true
            cakupan.launch {
                try {
                    w.api.ajukanPindahHp(alasan.trim()); terkirim = true
                } catch (e: GalatApi) {
                    galat = e.message
                } finally {
                    memuat = false
                }
            }
        })
        TombolKedua("Keluar dari akun", onClick = { cakupan.launch { w.repo.keluar() } })
    }) {
        when {
            status == "ditolak" -> Pesan("HR menolak HP ini. Hubungi HR proyek Anda.", Nada.BAHAYA)
            terkirim -> Pesan("Permintaan terkirim. Layar ini terbuka sendiri setelah disetujui HR.", Nada.AMAN)
            else -> {
                Isian(alasan, { alasan = it }, "Alasan ganti HP", petunjuk = "Contoh: HP lama rusak", baris = 3)
                TeksGalat(galat)
                Pesan("Biasanya dijawab HR pada jam kerja. Layar ini terbuka sendiri setelah disetujui.")
            }
        }
    }
}

// ----------------------------------------------------------------------------- PIN

@Composable
fun PapanPin(isi: Int, panjang: Int = 6, onAngka: (Char) -> Unit, onHapus: () -> Unit, kiriBawah: (@Composable () -> Unit)? = null) {
    Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(28.dp)) {
        Row(horizontalArrangement = Arrangement.spacedBy(14.dp), modifier = Modifier.semantics { contentDescription = "$isi dari $panjang angka" }) {
            repeat(panjang) { i ->
                // Titik terisi memantul kecil saat angka diketik.
                val terisi = i < isi
                val skala by androidx.compose.animation.core.animateFloatAsState(
                    if (terisi) 1f else 0f,
                    if (terisi) id.magflow.fieldops.ui.tema.Gerak.pegasLentur() else androidx.compose.animation.core.tween(id.magflow.fieldops.ui.tema.Gerak.CEPAT),
                    label = "pin$i",
                )
                Box(Modifier.size(14.dp).border(1.5.dp, if (terisi) Warna.Biru else Warna.GarisTegas, CircleShape), contentAlignment = Alignment.Center) {
                    Box(Modifier.size(14.dp).graphicsLayer { scaleX = skala; scaleY = skala }.clip(CircleShape).background(Warna.Biru))
                }
            }
        }
        val baris = listOf("123", "456", "789")
        Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
            baris.forEach { b ->
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) { b.forEach { c -> TombolAngka(c.toString()) { onAngka(c) } } }
            }
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                Box(Modifier.size(width = 88.dp, height = 62.dp), contentAlignment = Alignment.Center) { kiriBawah?.invoke() }
                TombolAngka("0") { onAngka('0') }
                Box(
                    Modifier.size(width = 88.dp, height = 62.dp).clip(SudutTombol).clickable(onClick = onHapus),
                    contentAlignment = Alignment.Center,
                ) { Icon(Icons.AutoMirrored.Outlined.Backspace, contentDescription = "Hapus angka", tint = Warna.Navy) }
            }
        }
    }
}

@Composable
private fun TombolAngka(t: String, onClick: () -> Unit) {
    val sumber = remember { androidx.compose.foundation.interaction.MutableInteractionSource() }
    Box(
        Modifier.size(width = 88.dp, height = 62.dp).efekTekan(sumber, 0.94f).clip(SudutTombol)
            .clickable(interactionSource = sumber, indication = id.magflow.fieldops.ui.tema.SorotTekan, onClick = onClick),
        contentAlignment = Alignment.Center,
    ) { Text(t, style = MaterialTheme.typography.headlineSmall.copy(fontSize = 26.sp, fontWeight = androidx.compose.ui.text.font.FontWeight.Medium), color = Warna.Teks) }
}

private val PIN_LEMAH = setOf("123456", "654321", "000000", "111111", "222222", "333333", "444444", "555555", "666666", "777777", "888888", "999999", "121212", "112233")

@Composable
fun LayarBuatPin(onSelesai: () -> Unit) {
    val w = LocalWadah.current
    val ctx = LocalContext.current
    var pertama by remember { mutableStateOf<String?>(null) }
    var pin by remember { mutableStateOf("") }
    var galat by remember { mutableStateOf<String?>(null) }
    var tawarBiometrik by remember { mutableStateOf(false) }
    val bisaBiometrik = remember { BiometricManager.from(ctx).canAuthenticate(BIOMETRIC_STRONG) == BiometricManager.BIOMETRIC_SUCCESS }

    if (tawarBiometrik) {
        KerangkaAwal("Buka dengan sidik jari?", "PIN tetap bisa dipakai kapan saja.", langkah = 2) {
            Icon(Icons.Outlined.Fingerprint, null, tint = Warna.Biru, modifier = Modifier.padding(vertical = 28.dp).size(88.dp).align(Alignment.CenterHorizontally))
            TombolUtama("Aktifkan", onClick = { w.sesi.biometrikAktif = true; onSelesai() })
            TextButton(onClick = onSelesai, modifier = Modifier.align(Alignment.CenterHorizontally).padding(top = 6.dp)) { Text("Nanti saja") }
        }
        return
    }

    KerangkaAwal(
        if (pertama == null) "Buat PIN" else "Ulangi PIN", galat ?: if (pertama == null) "6 angka, untuk aplikasi dan slip gaji." else "Ketik sekali lagi PIN yang sama.",
        langkah = 1, galat = galat != null,
    ) {
        Box(Modifier.align(Alignment.CenterHorizontally)) {
        PapanPin(pin.length, onAngka = { c ->
            if (pin.length >= 6) return@PapanPin
            pin += c
            galat = null
            if (pin.length == 6) {
                val p = pin
                pin = ""
                when {
                    pertama == null && p in PIN_LEMAH -> galat = "PIN terlalu mudah ditebak. Pilih angka lain."
                    pertama == null -> pertama = p
                    pertama == p -> {
                        w.sesi.simpanPin(p)
                        if (bisaBiometrik) tawarBiometrik = true else onSelesai()
                    }
                    else -> { pertama = null; galat = "PIN tidak sama. Ulangi dari awal."; Perangkat.getarPeringatan(ctx) }
                }
            }
        }, onHapus = { pin = pin.dropLast(1) })
        }
    }
}

@Composable
fun LayarKunci(onBuka: () -> Unit) {
    val w = LocalWadah.current
    val ctx = LocalContext.current
    val cakupan = rememberCoroutineScope()
    var pin by remember { mutableStateOf("") }
    var galat by remember { mutableStateOf<String?>(null) }
    val nama = beranda()?.profil?.nama?.substringBefore(' ')
    val bisaBiometrik = remember {
        w.sesi.biometrikAktif && BiometricManager.from(ctx).canAuthenticate(BIOMETRIC_STRONG) == BiometricManager.BIOMETRIC_SUCCESS
    }
    val bukaBiometrik = {
        val akt = ctx as? FragmentActivity
        if (akt != null) {
            BiometricPrompt(akt, ContextCompat.getMainExecutor(ctx), object : BiometricPrompt.AuthenticationCallback() {
                override fun onAuthenticationSucceeded(result: BiometricPrompt.AuthenticationResult) = onBuka()
            }).authenticate(
                BiometricPrompt.PromptInfo.Builder()
                    .setTitle("Buka Magflow FieldOps")
                    .setNegativeButtonText("Pakai PIN")
                    .setAllowedAuthenticators(BIOMETRIC_STRONG)
                    .build(),
            )
        }
    }
    LaunchedEffect(Unit) { if (bisaBiometrik) bukaBiometrik() }

    KerangkaAwal(if (nama != null) "Halo, $nama" else "Masukkan PIN", galat ?: "Masukkan PIN untuk membuka aplikasi.", galat = galat != null) {
        Box(Modifier.align(Alignment.CenterHorizontally)) {
        PapanPin(
            pin.length,
            onAngka = { c ->
                if (pin.length >= 6) return@PapanPin
                pin += c
                if (pin.length == 6) {
                    val p = pin
                    pin = ""
                    if (w.sesi.cekPin(p)) {
                        onBuka()
                    } else {
                        Perangkat.getarPeringatan(ctx)
                        val sisa = w.sesi.maksPinGagal - w.sesi.pinGagal
                        if (sisa <= 0) cakupan.launch { w.repo.keluar() }
                        else galat = "PIN salah. Sisa $sisa kali sebelum harus masuk ulang."
                    }
                }
            },
            onHapus = { pin = pin.dropLast(1) },
            kiriBawah = if (bisaBiometrik) {
                {
                    Box(
                        Modifier.size(width = 88.dp, height = 62.dp).clip(SudutTombol).clickable { bukaBiometrik() },
                        contentAlignment = Alignment.Center,
                    ) { Icon(Icons.Outlined.Fingerprint, contentDescription = "Buka dengan sidik jari", tint = Warna.Biru) }
                }
            } else null,
        )
        }
        TextButton(onClick = { cakupan.launch { w.repo.keluar() } }, modifier = Modifier.align(Alignment.CenterHorizontally).padding(top = 10.dp)) { Text("Lupa PIN? Masuk ulang") }
    }
}

// ----------------------------------------------------------------------------- Persetujuan data pribadi (UU PDP)

@Composable
fun LayarPdp(onSetuju: () -> Unit) {
    val w = LocalWadah.current
    val cakupan = rememberCoroutineScope()
    KerangkaAwal("Data yang dipakai", "Dan kapan aplikasi memakainya.", langkah = 3) {
        listOf(
            Triple(Icons.Outlined.LocationOn, "Lokasi", "Hanya saat absen, SOS, survei, atau foto bukti"),
            Triple(Icons.Outlined.Face, "Ciri wajah", "Disimpan sebagai angka terenkripsi, bukan foto"),
            Triple(Icons.Outlined.PhotoCamera, "Foto pekerjaan", "Bukti progres, diberi cap waktu dan lokasi"),
            Triple(Icons.Outlined.Badge, "Data kepegawaian", "Gaji, cuti, dan sertifikat, dilihat sesuai tugas masing-masing"),
        ).forEach { (ikon, judul, isi) -> BarisMenu(ikon, judul, isi); Pemisah() }
        Text(
            "Sesuai UU Pelindungan Data Pribadi, Anda bisa meminta salinan atau penghapusan data lewat HR. Bila menolak, absen dicatat manual oleh site lead.",
            style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar, modifier = Modifier.padding(vertical = 14.dp),
        )
        TombolTahan("Tahan untuk menyetujui", onSelesai = {
            cakupan.launch {
                w.repo.antre("pdp", "Persetujuan data pribadi", buildJsonObject { put("setuju", true) })
                w.sesi.pdpDisetujuiLokal = true
                onSetuju()
            }
        })
    }
}

// ----------------------------------------------------------------------------- Panduan singkat, sekali per akun

@Composable
fun LayarPanduan(onMulai: () -> Unit) {
    KerangkaAwal("Sehari-hari di site", "Empat hal yang paling sering dipakai.", langkah = null) {
        listOf(
            Triple(Icons.Outlined.Face, "Absen dari Beranda", "Tekan Absen masuk saat tiba dan Absen pulang sebelum berangkat"),
            Triple(Icons.Outlined.PhotoCamera, "Kirim laporan harian", "Buka tab Laporan, isi progres dan foto sebelum pukul 18.00"),
            Triple(Icons.Outlined.CloudOff, "Tanpa sinyal tetap bisa", "Isian disimpan di HP dan terkirim sendiri saat ada sinyal"),
            Triple(Icons.Outlined.Sos, "Keadaan darurat", "Tombol SOS di tab K3 mengirim lokasi Anda ke tim K3"),
        ).forEach { (ikon, judul, isi) -> BarisMenu(ikon, judul, isi); Pemisah() }
        Text(
            "Pengingat absen menyala. Bisa dimatikan di Akun.",
            style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar, modifier = Modifier.padding(vertical = 14.dp),
        )
        TombolUtama("Mulai", onClick = onMulai)
    }
}

// ----------------------------------------------------------------------------- Daftar wajah 3 sudut

private val URUTAN_SUDUT = listOf(
    "depan" to "Lihat lurus ke kamera",
    "kiri" to "Tengok perlahan ke kiri",
    "kanan" to "Tengok perlahan ke kanan",
)

@Composable
fun LayarDaftarWajah(onSelesai: () -> Unit) {
    val w = LocalWadah.current
    val cakupan = rememberCoroutineScope()
    var mulai by remember { mutableStateOf(false) }
    var langkah by remember { mutableIntStateOf(0) }
    val hasil = remember { mutableStateListOf<Pair<String, FloatArray>>() }
    val stabil = remember { intArrayOf(0) }
    val kedip = remember { DeteksiKedip() }

    if (langkah >= URUTAN_SUDUT.size) {
        LaunchedEffect(Unit) {
            hasil.forEach { (sudut, v) ->
                w.sesi.simpanWajah(sudut, v)
                w.repo.antre(
                    "wajah_daftar", "Pendaftaran wajah ($sudut)",
                    buildJsonObject {
                        put("sudut", sudut)
                        put("embedding", JsonArray(v.map { JsonPrimitive((it * 10000).toInt() / 10000f) }))
                    },
                )
            }
            onSelesai()
        }
        Box(Modifier.fillMaxSize().background(Color.White), contentAlignment = Alignment.Center) { CircularProgressIndicator(color = Warna.Biru) }
        return
    }

    if (!mulai) {
        KerangkaAwal("Daftarkan wajah", "Supaya absen hanya bisa dilakukan oleh Anda.", langkah = 4) {
            Icon(Icons.Outlined.Face, null, tint = Warna.Biru, modifier = Modifier.padding(vertical = 20.dp).size(80.dp).align(Alignment.CenterHorizontally))
            URUTAN_SUDUT.forEachIndexed { i, (_, p) -> BarisMenu(null, "${i + 1}. $p"); Pemisah() }
            Text("Lepas helm dan kacamata hitam, lalu cari tempat terang.", style = MaterialTheme.typography.bodyMedium, color = Warna.TeksRedup, modifier = Modifier.padding(vertical = 14.dp))
            TombolUtama("Mulai", onClick = { mulai = true })
        }
        return
    }

    val (target, petunjuk) = URUTAN_SUDUT[langkah]
    PindaiWajah(
        judul = petunjuk,
        petunjukAwal = "Wajah ${langkah + 1} dari 3",
        onBatal = { mulai = false; langkah = 0; hasil.clear(); kedip.ulang() },
    ) { b ->
        if (langkah == 0 && !kedip.selesai) {
            kedip.umpan(b.face)
            return@PindaiWajah if (kedip.selesai) "Bagus. Tahan posisi…" else "Kedipkan mata sekali"
        }
        if (Wajah.sudut(b.face) != target || (target == "depan" && !Wajah.lurus(b.face))) {
            stabil[0] = 0
            return@PindaiWajah "Wajah ${langkah + 1} dari 3"
        }
        stabil[0]++
        if (stabil[0] < 6) return@PindaiWajah "Tahan posisi…"
        stabil[0] = -1_000 // abaikan bingkai berikutnya sampai langkah berganti
        cakupan.launch {
            hasil.add(target to b.vektor)
            langkah++
            stabil[0] = 0
        }
        "Tersimpan"
    }
}

/** Ditampilkan bila beranda belum pernah termuat (pertama kali masuk & tanpa sinyal). */
@Composable
fun LayarMuatAwal(galat: String?, onCoba: () -> Unit) {
    val w = LocalWadah.current
    val cakupan = rememberCoroutineScope()
    if (galat == null) {
        // Kerangka berbentuk beranda supaya tidak ada yang melompat saat data tiba.
        IkonStatusPutih()
        Column(Modifier.fillMaxSize().background(Color.White).semantics { liveRegion = androidx.compose.ui.semantics.LiveRegionMode.Polite; contentDescription = "Menyiapkan data" }) {
            Box {
                LatarFoto(Modifier.fillMaxWidth().height(372.dp)) {}
                Column(Modifier.padding(start = 16.dp, end = 16.dp, top = 316.dp).fillMaxWidth().bayangKartu().clip(SudutKartu).background(Color.White).padding(18.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    val k = Modifier.clip(RoundedCornerShape(8.dp)).then(Modifier.kilau())
                    Box(k.size(width = 90.dp, height = 12.dp)); Box(k.size(width = 130.dp, height = 34.dp)); Box(k.size(width = 200.dp, height = 10.dp))
                }
            }
            val k = Modifier.clip(RoundedCornerShape(8.dp)).then(Modifier.kilau())
            Column(Modifier.padding(20.dp), verticalArrangement = Arrangement.spacedBy(18.dp)) {
                Row(horizontalArrangement = Arrangement.SpaceBetween, modifier = Modifier.fillMaxWidth().padding(horizontal = 12.dp)) { repeat(4) { Box(k.size(44.dp)) } }
                repeat(3) { Row(verticalAlignment = Alignment.CenterVertically) { Box(k.size(26.dp)); Spacer(Modifier.width(14.dp)); Box(k.fillMaxWidth(0.7f).height(14.dp)) } }
            }
        }
        return
    }
    LayarGulir("Magflow FieldOps", kembali = null, bawah = {
        TombolUtama("Coba lagi", onClick = onCoba)
        TombolKedua("Keluar dari akun", onClick = { cakupan.launch { w.repo.keluar() } })
    }) { Kosong("Data belum termuat", galat, Icons.Outlined.CloudOff, Warna.Waspada) }
}
