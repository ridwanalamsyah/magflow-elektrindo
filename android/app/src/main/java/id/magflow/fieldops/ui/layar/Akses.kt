package id.magflow.fieldops.ui.layar

import androidx.compose.ui.unit.sp
import androidx.biometric.BiometricManager
import androidx.biometric.BiometricManager.Authenticators.BIOMETRIC_STRONG
import androidx.biometric.BiometricPrompt
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import id.magflow.fieldops.ui.tema.efekTekan
import id.magflow.fieldops.ui.komponen.kilau
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.graphics.graphicsLayer
import id.magflow.fieldops.ui.tema.isiBerjalan
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.Backspace
import androidx.compose.material.icons.outlined.Fingerprint
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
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
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.core.content.ContextCompat
import androidx.fragment.app.FragmentActivity
import id.magflow.fieldops.R
import id.magflow.fieldops.data.GalatApi
import id.magflow.fieldops.ui.LocalWadah
import id.magflow.fieldops.ui.TeksGalat
import id.magflow.fieldops.ui.beranda
import id.magflow.fieldops.ui.komponen.BarisCentang
import id.magflow.fieldops.ui.komponen.Isian
import id.magflow.fieldops.ui.komponen.Kartu
import id.magflow.fieldops.ui.komponen.LatarFoto
import id.magflow.fieldops.ui.komponen.Alis
import id.magflow.fieldops.ui.komponen.IkonStatusGelap
import id.magflow.fieldops.ui.komponen.bayangKartu
import id.magflow.fieldops.ui.komponen.SudutKartu
import androidx.compose.foundation.layout.offset
import androidx.compose.ui.unit.sp
import id.magflow.fieldops.ui.komponen.LayarGulir
import id.magflow.fieldops.ui.komponen.Nada
import id.magflow.fieldops.ui.komponen.Pesan
import id.magflow.fieldops.ui.komponen.PindaiWajah
import id.magflow.fieldops.ui.komponen.SudutTombol
import id.magflow.fieldops.ui.komponen.TombolKedua
import id.magflow.fieldops.ui.komponen.TombolTahan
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

    Column(
        Modifier.fillMaxSize().background(Warna.Latar).navigationBarsPadding().imePadding().verticalScroll(rememberScrollState()),
    ) {
        // Kepala berfoto seperti website: logo putih, alis, judul besar.
        LatarFoto(Modifier.fillMaxWidth(), foto = R.drawable.foto_masuk, kuat = 0.45f) {
            Column(Modifier.fillMaxWidth().statusBarsPadding().padding(start = 24.dp, end = 24.dp, top = 20.dp, bottom = 64.dp)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Image(
                        painterResource(R.drawable.logo_magflow), contentDescription = "Magflow", modifier = Modifier.size(34.dp),
                        colorFilter = androidx.compose.ui.graphics.ColorFilter.tint(Color.White),
                    )
                    Text("PT. Magflow Elektrindo Persada", style = MaterialTheme.typography.labelMedium, color = Color.White, modifier = Modifier.padding(start = 10.dp))
                }
                Spacer(Modifier.height(56.dp))
                Alis("Magflow FieldOps")
                Text(
                    "Selamat datang\ndi lapangan.", color = Color.White,
                    style = MaterialTheme.typography.displaySmall.copy(fontSize = 32.sp, lineHeight = 36.sp, letterSpacing = (-0.9).sp),
                    modifier = Modifier.padding(top = 10.dp),
                )
                Text(
                    "Absen, laporan, dan K3 dalam satu aplikasi.", style = MaterialTheme.typography.bodyMedium,
                    color = Color.White.copy(alpha = 0.75f), modifier = Modifier.padding(top = 8.dp),
                )
            }
        }
        Column(
            Modifier.fillMaxWidth().offset(y = (-36).dp).padding(horizontal = 16.dp)
                .bayangKartu().clip(SudutKartu).background(Color.White).padding(20.dp),
        ) {
            LangkahAwal(0)
            Spacer(Modifier.height(18.dp))
            Text("Masuk", style = MaterialTheme.typography.headlineSmall, color = Warna.Teks)
            Text(
                "Pakai nomor HP atau email kantor, dan kata sandi dari HR.",
                style = MaterialTheme.typography.bodyMedium, color = Warna.TeksRedup, modifier = Modifier.padding(top = 4.dp),
            )
            Spacer(Modifier.height(20.dp))
            Isian(akun, { akun = it; galat = null }, "Nomor HP atau email", petunjuk = "0812… atau nama@magflow.co.id", papanKetik = KeyboardType.Email)
            Spacer(Modifier.height(12.dp))
            Isian(sandi, { sandi = it; galat = null }, "Kata sandi", rahasia = true, papanKetik = KeyboardType.Password)
            Spacer(Modifier.height(8.dp))
            TeksGalat(galat)
            Spacer(Modifier.height(16.dp))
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
        }
        Text(
            "Satu akun aktif di satu HP. Lupa kata sandi atau ganti HP? Hubungi admin proyek.",
            style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar, textAlign = androidx.compose.ui.text.style.TextAlign.Center,
            modifier = Modifier.fillMaxWidth().offset(y = (-20).dp).padding(horizontal = 32.dp),
        )
    }
}

/**
 * Penanda langkah buka pertama: masuk, PIN, data pribadi, wajah. Bilah aktif mengisi dari kiri
 * saat layar tampil sehingga terasa maju satu langkah.
 */
@Composable
fun LangkahAwal(aktif: Int, total: Int = 4) {
    Row(Modifier.fillMaxWidth().semantics { contentDescription = "Langkah ${aktif + 1} dari $total" }, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
        repeat(total) { i ->
            val isi = when {
                i < aktif -> 1f
                i == aktif -> isiBerjalan(1f, 600)
                else -> 0f
            }
            Box(Modifier.weight(1f).height(4.dp).clip(RoundedCornerShape(2.dp)).background(Warna.Garis)) {
                Box(Modifier.fillMaxHeight().fillMaxWidth(isi).clip(RoundedCornerShape(2.dp)).background(Warna.Biru))
            }
        }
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

    LayarGulir("HP baru perlu disetujui", kembali = null, bawah = {
        TombolKedua("Keluar dari akun", onClick = { cakupan.launch { w.repo.keluar() } })
    }) {
        Pesan(
            if (status == "ditolak") "HR menolak HP ini. Hubungi HR proyek Anda."
            else "Akun Anda sudah aktif di HP lain. Supaya data absen tidak bisa dititipkan, HR perlu menyetujui ${w.sesi.namaPerangkat} sebagai HP Anda.",
            if (status == "ditolak") Nada.BAHAYA else Nada.INFO,
        )
        if (terkirim) {
            Pesan("Permintaan terkirim ke HR. Halaman ini terbuka otomatis setelah disetujui.", Nada.AMAN)
        } else {
            Isian(alasan, { alasan = it }, "Alasan pindah HP", petunjuk = "Contoh: HP lama rusak", baris = 3)
            TeksGalat(galat)
            TombolUtama("Kirim ke HR", aktif = alasan.trim().length >= 5, memuat = memuat, onClick = {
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
                Box(Modifier.size(14.dp).border(1.5.dp, if (terisi) Warna.Navy else Warna.GarisTegas, CircleShape), contentAlignment = Alignment.Center) {
                    Box(Modifier.size(14.dp).graphicsLayer { scaleX = skala; scaleY = skala }.clip(CircleShape).background(Warna.Navy))
                }
            }
        }
        val baris = listOf("123", "456", "789")
        Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
            baris.forEach { b ->
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) { b.forEach { c -> TombolAngka(c.toString()) { onAngka(c) } } }
            }
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                Box(Modifier.size(width = 88.dp, height = 64.dp), contentAlignment = Alignment.Center) { kiriBawah?.invoke() }
                TombolAngka("0") { onAngka('0') }
                Box(
                    Modifier.size(width = 88.dp, height = 64.dp).clip(SudutTombol).clickable(onClick = onHapus),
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
        Modifier.size(76.dp).efekTekan(sumber, 0.94f).clip(CircleShape).background(Color.White)
            .clickable(interactionSource = sumber, indication = id.magflow.fieldops.ui.tema.SorotTekan, onClick = onClick),
        contentAlignment = Alignment.Center,
    ) { Text(t, style = MaterialTheme.typography.headlineSmall.copy(fontSize = 28.sp, fontWeight = androidx.compose.ui.text.font.FontWeight.Normal), color = Warna.Teks) }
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
        LayarGulir("Buka dengan sidik jari?", kembali = null, bawah = {
            TombolUtama("Aktifkan", onClick = { w.sesi.biometrikAktif = true; onSelesai() })
            TombolKedua("Nanti saja", onClick = onSelesai)
        }) {
            Pesan("Aplikasi terkunci otomatis setiap kali ditinggal lebih dari 1 menit. Sidik jari mempercepat membuka kunci; PIN tetap bisa dipakai.")
        }
        return
    }

    IkonStatusGelap()
    Column(
        Modifier.fillMaxSize().background(Warna.Latar).statusBarsPadding().navigationBarsPadding().padding(24.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Spacer(Modifier.height(16.dp))
        LangkahAwal(1)
        Spacer(Modifier.height(24.dp))
        Text(if (pertama == null) "Buat PIN 6 angka" else "Ulangi PIN", style = MaterialTheme.typography.headlineSmall, color = Warna.Navy)
        Text(
            galat ?: "PIN dipakai membuka aplikasi dan slip gaji di HP ini.",
            style = MaterialTheme.typography.bodyMedium,
            color = if (galat != null) Warna.Bahaya else Warna.TeksRedup,
            modifier = Modifier.padding(top = 8.dp, bottom = 32.dp),
        )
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

    IkonStatusGelap()
    Column(
        Modifier.fillMaxSize().background(Warna.Latar).statusBarsPadding().navigationBarsPadding().padding(24.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Spacer(Modifier.height(32.dp))
        Image(painterResource(R.drawable.logo_magflow), contentDescription = null, modifier = Modifier.size(40.dp))
        Spacer(Modifier.height(16.dp))
        Text(if (nama != null) "Halo, $nama" else "Masukkan PIN", style = MaterialTheme.typography.headlineSmall, color = Warna.Navy)
        Text(
            galat ?: "Masukkan PIN untuk membuka aplikasi.",
            style = MaterialTheme.typography.bodyMedium,
            color = if (galat != null) Warna.Bahaya else Warna.TeksRedup,
            modifier = Modifier.padding(top = 8.dp, bottom = 32.dp),
        )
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
                        Modifier.size(width = 88.dp, height = 64.dp).clip(SudutTombol).clickable { bukaBiometrik() },
                        contentAlignment = Alignment.Center,
                    ) { Icon(Icons.Outlined.Fingerprint, contentDescription = "Buka dengan sidik jari", tint = Warna.Biru) }
                }
            } else null,
        )
        Spacer(Modifier.weight(1f))
        TextButton(onClick = { cakupan.launch { w.repo.keluar() } }) { Text("Lupa PIN? Masuk ulang dengan kata sandi") }
    }
}

// ----------------------------------------------------------------------------- Persetujuan data pribadi (UU PDP)

@Composable
fun LayarPdp(onSetuju: () -> Unit) {
    val w = LocalWadah.current
    val cakupan = rememberCoroutineScope()
    var paham by remember { mutableStateOf(false) }
    LayarGulir("Pemakaian data pribadi", kembali = null, bawah = {
        TombolTahan("Tahan untuk menyetujui", aktif = paham, onSelesai = {
            cakupan.launch {
                w.repo.antre("pdp", "Persetujuan data pribadi", buildJsonObject { put("setuju", true) })
                w.sesi.pdpDisetujuiLokal = true
                onSetuju()
            }
        })
    }) {
        LangkahAwal(2)
        Text(
            "Sesuai UU No. 27/2022 tentang Pelindungan Data Pribadi, berikut data yang dipakai aplikasi ini:",
            style = MaterialTheme.typography.bodyLarge, color = Warna.Teks,
        )
        Kartu {
            ItemPdp("Lokasi", "Diambil hanya saat Anda absen, SOS, atau survei. Tidak dilacak di latar belakang.")
            ItemPdp("Ciri wajah", "Disimpan sebagai angka terenkripsi, bukan foto. Dipakai mencocokkan wajah saat absen.")
            ItemPdp("Foto pekerjaan", "Diberi cap waktu dan lokasi, dipakai sebagai bukti progres proyek. Foto absen dihapus otomatis setelah 90 hari.")
            ItemPdp("Akses data", "Hanya Anda, site lead, HSE, PM, HR, dan direksi sesuai tugasnya.")
        }
        Text(
            "Anda dapat meminta salinan atau penghapusan data melalui HR. Menarik persetujuan berarti absen dilakukan manual oleh site lead.",
            style = MaterialTheme.typography.bodyMedium, color = Warna.TeksRedup,
        )
        BarisCentang("Saya sudah membaca dan memahami", paham, { paham = it })
    }
}

@Composable
private fun ItemPdp(judul: String, isi: String) {
    Column(Modifier.padding(vertical = 4.dp)) {
        Text(judul, style = MaterialTheme.typography.titleSmall, color = Warna.Navy)
        Text(isi, style = MaterialTheme.typography.bodyMedium, color = Warna.TeksRedup)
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
        Box(Modifier.fillMaxSize().background(Warna.Latar), contentAlignment = Alignment.Center) { CircularProgressIndicator(color = Warna.Biru) }
        return
    }

    if (!mulai) {
        LayarGulir("Daftarkan wajah", kembali = null, bawah = { TombolUtama("Mulai", onClick = { mulai = true }) }) {
            LangkahAwal(3)
            Text("Wajah dipakai untuk memastikan absen dilakukan oleh Anda sendiri.", style = MaterialTheme.typography.bodyLarge, color = Warna.Teks)
            Kartu {
                URUTAN_SUDUT.forEach { (s, p) ->
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text(s.replaceFirstChar { it.uppercase() }, style = MaterialTheme.typography.titleSmall, color = Warna.Navy, modifier = Modifier.weight(1f))
                        Text(p, style = MaterialTheme.typography.bodyMedium, color = Warna.TeksRedup)
                    }
                }
            }
            Pesan("Lepas helm dan kacamata hitam. Cari tempat yang cukup terang. Kedipkan mata sekali saat diminta.")
        }
        return
    }

    val (target, petunjuk) = URUTAN_SUDUT[langkah]
    PindaiWajah(
        judul = "Wajah ${langkah + 1} dari 3 · ${target.replaceFirstChar { it.uppercase() }}",
        petunjukAwal = petunjuk,
        onBatal = { mulai = false; langkah = 0; hasil.clear(); kedip.ulang() },
    ) { b ->
        if (langkah == 0 && !kedip.selesai) {
            kedip.umpan(b.face)
            return@PindaiWajah if (kedip.selesai) "Bagus. Tahan posisi…" else "Kedipkan mata sekali"
        }
        if (Wajah.sudut(b.face) != target || (target == "depan" && !Wajah.lurus(b.face))) {
            stabil[0] = 0
            return@PindaiWajah petunjuk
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
        IkonStatusGelap()
        Column(
            Modifier.fillMaxSize().background(Warna.Latar).statusBarsPadding().padding(16.dp)
                .semantics { liveRegion = androidx.compose.ui.semantics.LiveRegionMode.Polite; contentDescription = "Menyiapkan data proyek" },
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            val k = Modifier.clip(RoundedCornerShape(8.dp)).then(Modifier.kilau())
            Box(k.size(width = 170.dp, height = 22.dp))
            Box(k.size(width = 120.dp, height = 12.dp))
            Box(k.size(width = 150.dp, height = 52.dp))
            Box(k.fillMaxWidth().height(14.dp))
            Box(Modifier.fillMaxWidth().height(150.dp).clip(RoundedCornerShape(16.dp)).then(Modifier.kilau()))
            Row(horizontalArrangement = Arrangement.SpaceBetween, modifier = Modifier.fillMaxWidth()) { repeat(4) { Box(k.size(52.dp)) } }
            Box(Modifier.fillMaxWidth().height(180.dp).clip(RoundedCornerShape(12.dp)).then(Modifier.kilau()))
            Text("Menyiapkan data proyek…", style = MaterialTheme.typography.labelMedium, color = Warna.TeksSamar)
        }
        return
    }
    IkonStatusGelap()
    Column(
        Modifier.fillMaxSize().background(Warna.Latar).statusBarsPadding().navigationBarsPadding().padding(24.dp),
        verticalArrangement = Arrangement.Center,
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        run {
            Pesan(galat, Nada.WASPADA, judul = "Data proyek belum termuat")
            Spacer(Modifier.height(16.dp))
            TombolUtama("Coba lagi", onClick = onCoba)
            Spacer(Modifier.height(8.dp))
            TombolKedua("Keluar dari akun", onClick = { cakupan.launch { w.repo.keluar() } })
        }
        Spacer(Modifier.aspectRatio(4f))
    }
}
