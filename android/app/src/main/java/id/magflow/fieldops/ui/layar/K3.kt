package id.magflow.fieldops.ui.layar

import id.magflow.fieldops.ui.komponen.IkonStatusPutih
import id.magflow.fieldops.ui.komponen.DuaPilihan
import id.magflow.fieldops.ui.komponen.GrupBaris
import id.magflow.fieldops.ui.komponen.DaftarPilih
import id.magflow.fieldops.ui.komponen.BarisSaklar
import id.magflow.fieldops.ui.komponen.PilihanKotak
import id.magflow.fieldops.ui.komponen.SudutKartu
import id.magflow.fieldops.ui.komponen.TombolUtama
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.outlined.Call
import androidx.compose.material3.Icon
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.ui.draw.clip
import androidx.compose.ui.unit.sp
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.onClick
import androidx.compose.ui.semantics.role
import androidx.compose.ui.text.style.TextAlign
import id.magflow.fieldops.ui.tema.Gerak
import android.Manifest
import android.content.Intent
import android.net.Uri
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import id.magflow.fieldops.data.StatusKirim
import id.magflow.fieldops.ui.BarisHasil
import id.magflow.fieldops.ui.lapisanKamera
import id.magflow.fieldops.ui.LocalNav
import id.magflow.fieldops.ui.LocalWadah
import id.magflow.fieldops.ui.SuksesKiriman
import id.magflow.fieldops.ui.TeksGalat
import id.magflow.fieldops.ui.beranda
import id.magflow.fieldops.ui.hasil
import id.magflow.fieldops.ui.rememberPengambilFoto
import id.magflow.fieldops.ui.rememberPengirim
import id.magflow.fieldops.ui.komponen.BarisCentang
import id.magflow.fieldops.ui.komponen.DeretFoto
import id.magflow.fieldops.ui.komponen.Isian
import id.magflow.fieldops.ui.komponen.JudulBagian
import id.magflow.fieldops.ui.komponen.Kartu
import id.magflow.fieldops.ui.komponen.Kosong
import id.magflow.fieldops.ui.komponen.Layar
import id.magflow.fieldops.ui.komponen.LayarGulir
import id.magflow.fieldops.ui.komponen.Nada
import id.magflow.fieldops.ui.komponen.Pesan
import id.magflow.fieldops.ui.komponen.Segmen
import id.magflow.fieldops.ui.komponen.TombolKedua
import id.magflow.fieldops.ui.komponen.TombolTahan
import id.magflow.fieldops.ui.komponen.punyaIzin
import id.magflow.fieldops.ui.tema.Warna
import id.magflow.fieldops.util.Lokasi
import id.magflow.fieldops.util.Perangkat
import id.magflow.fieldops.util.Waktu
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.launch
import kotlinx.coroutines.withTimeoutOrNull
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.put
import java.io.File

// ----------------------------------------------------------------------------- Fit to work

private val PERTANYAAN_FIT = listOf(
    "tidurCukup" to "Tidur cukup (minimal 6 jam) tadi malam?",
    "tidakSakit" to "Badan sehat, tidak demam, pusing, atau sakit?",
    "tidakObatKantuk" to "Tidak minum obat yang menyebabkan kantuk?",
    "siapKetinggian" to "Siap bekerja di ketinggian atau dekat tegangan?",
)

@Composable
fun LayarFitToWork() {
    val nav = LocalNav.current
    val b = beranda() ?: return
    val site = b.site ?: return PerluSite("Fit to work")
    val pengirim = rememberPengirim()
    val jawab = remember { mutableStateMapOf<String, Boolean>() }

    pengirim.idKlien?.let { id ->
        val aman = jawab.values.all { it }
        SuksesKiriman(
            id, if (aman) "Siap bekerja" else "Tercatat, temui HSE",
            if (aman) "Fit to work hari ini tercatat. Tetap utamakan keselamatan." else "HSE dan site lead sudah diberi tahu. Jangan mulai pekerjaan berisiko sebelum mendapat arahan.",
            onSelesai = nav::keBeranda,
        )
        return
    }
    if (b.fitToWorkHariIni) {
        LayarGulir("Fit to work", kembali = nav::kembali) { Pesan("Fit to work hari ini sudah diisi.", Nada.AMAN) }
        return
    }
    LayarGulir("Fit to work", kembali = nav::kembali, subjudul = site.nama, bawah = {
        TombolTahan("Tahan untuk kirim", aktif = jawab.size == PERTANYAAN_FIT.size, onSelesai = {
            pengirim.kirim("fit_to_work", "Fit to work ${Waktu.tanggal(Waktu.tanggalIso(System.currentTimeMillis(), site.zonaWaktu))}", buildJsonObject {
                put("siteId", site.id)
                PERTANYAAN_FIT.forEach { (k, _) -> put(k, jawab[k] == true) }
            })
        })
    }) {
        Text("Jawab apa adanya. Jawaban Tidak bukan pelanggaran; HSE akan menyesuaikan tugas Anda.", style = MaterialTheme.typography.bodyMedium, color = Warna.TeksRedup)
        PERTANYAAN_FIT.forEach { (k, t) ->
            Kartu {
                Text(t, style = MaterialTheme.typography.bodyLarge, color = Warna.Teks)
                DuaPilihan("Ya", "Tidak", jawab[k], { jawab[k] = it }, tidakBahaya = true)
            }
        }
        if (jawab.values.any { !it }) Pesan("Ada jawaban Tidak. HSE dan site lead akan diberi tahu setelah dikirim.", Nada.WASPADA)
    }
}

// ----------------------------------------------------------------------------- Toolbox meeting

@Composable
fun LayarTbm() {
    val nav = LocalNav.current
    val b = beranda() ?: return
    val site = b.site ?: return PerluSite("Toolbox meeting")
    val pengirim = rememberPengirim()
    val kamera = rememberPengambilFoto()
    var topik by remember { mutableStateOf("") }
    var nomorIzin by remember { mutableStateOf("") }
    var loto by remember { mutableStateOf(false) }
    var bumi by remember { mutableStateOf(false) }
    val peserta = remember { mutableStateListOf<String>() }
    val foto = remember { mutableStateListOf<File>() }
    val hadir = b.tim.filter { it.jamMasuk != null }

    pengirim.idKlien?.let { id ->
        SuksesKiriman(id, "Toolbox meeting tercatat", "$topik, ${peserta.size} peserta", onSelesai = nav::keBeranda)
        return
    }
    if (!(b.profil.hse || b.profil.siteLead)) {
        LayarGulir("Toolbox meeting", kembali = nav::kembali) { Pesan("Toolbox meeting dipimpin HSE atau site lead.", Nada.INFO) }
        return
    }
    if (b.tbmHariIni != null) {
        LayarGulir("Toolbox meeting", kembali = nav::kembali) { Pesan("Toolbox meeting hari ini sudah tercatat: ${b.tbmHariIni.topik}.", Nada.AMAN) }
        return
    }
    if (lapisanKamera(kamera)) return
    LayarGulir("Toolbox meeting", kembali = nav::kembali, subjudul = site.nama, bawah = {
        TeksGalat(pengirim.galat)
        TombolTahan("Tahan untuk simpan", aktif = topik.trim().length >= 5 && peserta.isNotEmpty() && foto.isNotEmpty(), onSelesai = {
            pengirim.kirim("tbm", "Toolbox meeting ${site.nama}", buildJsonObject {
                put("siteId", site.id); put("topik", topik.trim())
                put("peserta", JsonArray(peserta.map { JsonPrimitive(it) }))
                if (nomorIzin.isNotBlank()) put("nomorIzin", nomorIzin.trim())
                put("lotoTerpasang", loto); put("pembumianTerpasang", bumi)
            }, fotoTunggal = mapOf("fotoPath" to foto.first()), folder = "tbm")
        })
    }) {
        Isian(topik, { topik = it }, "Topik bahasan", petunjuk = "Contoh: Bahaya induksi saat pengujian CT")
        Isian(nomorIzin, { nomorIzin = it }, "Nomor izin kerja (opsional)")
        GrupBaris {
            BarisCentang("LOTO terpasang", loto, { loto = it })
            BarisCentang("Pembumian sementara terpasang", bumi, { bumi = it })
        }
        JudulBagian("Peserta") { Text("${hadir.size} sudah absen", style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar) }
        if (hadir.isEmpty()) Pesan("Belum ada anggota tim yang absen masuk hari ini.", Nada.WASPADA)
        else GrupBaris {
            BarisCentang("Semua (${hadir.size})", peserta.size == hadir.size, { c -> peserta.clear(); if (c) peserta.addAll(hadir.map { it.employeeId }) })
            hadir.forEach { a -> BarisCentang(a.nama, a.employeeId in peserta, { c -> if (c) peserta.add(a.employeeId) else peserta.remove(a.employeeId) }) }
        }
        DeretFoto("Foto rapat", foto, 1, onTambah = { kamera.buka("Foto seluruh peserta rapat") { foto.add(it) } }, onHapus = { foto.remove(it); it.delete() })
    }
}

// ----------------------------------------------------------------------------- Izin kerja & LOTO

@Composable
fun LayarIzinKerja() {
    val w = LocalWadah.current
    val nav = LocalNav.current
    val b = beranda() ?: return
    val site = b.site ?: return PerluSite("Izin kerja dan LOTO")
    val cakupan = rememberCoroutineScope()
    val pengirim = rememberPengirim()
    var jenis by remember { mutableStateOf("") }
    var nomor by remember { mutableStateOf("") }
    val dicabut = remember { mutableStateListOf<String>() }

    pengirim.idKlien?.let { id ->
        SuksesKiriman(id, "Gembok terpasang", "$jenis di ${site.nama}. Hanya Anda yang bisa mencabutnya.", onSelesai = nav::kembali)
        return
    }
    Layar("Izin kerja dan LOTO", kembali = nav::kembali, subjudul = site.nama, bawah = {
        TombolTahan("Tahan untuk catat pemasangan", aktif = jenis.trim().length >= 3, onSelesai = {
            pengirim.kirim("izin_kerja_pasang", "Pasang LOTO ${jenis.trim()}", buildJsonObject {
                put("siteId", site.id); put("jenis", jenis.trim()); if (nomor.isNotBlank()) put("nomor", nomor.trim())
            })
        })
    }) {
        item { JudulBagian("Terpasang sekarang") }
        val aktif = b.izinKerjaAktif.filter { it.id !in dicabut }
        if (aktif.isEmpty()) item { Text("Tidak ada gembok terpasang.", style = MaterialTheme.typography.bodyMedium, color = Warna.TeksRedup) }
        items(aktif, key = { it.id }) { iz ->
            Column(Modifier.fillMaxWidth().clip(SudutKartu).background(Warna.Navy).padding(18.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icon(Icons.Filled.Lock, null, tint = Color.White, modifier = Modifier.size(24.dp))
                    Column(Modifier.padding(start = 14.dp)) {
                        Text(iz.jenis, style = MaterialTheme.typography.titleMedium, color = Color.White)
                        Text(listOfNotNull(iz.nomor, "dipasang ${iz.pemasangNama} pukul ${Waktu.jam(iz.mulai, site.zonaWaktu)}").joinToString(", "), style = MaterialTheme.typography.bodySmall, color = Color.White.copy(alpha = 0.75f))
                    }
                }
                if (iz.pemasangId == b.profil.id) {
                    TombolTahan("Tahan untuk cabut", warna = Color.White, onSelesai = {
                        dicabut.add(iz.id)
                        cakupan.launch { w.repo.antre("izin_kerja_cabut", "Cabut ${iz.jenis}", buildJsonObject { put("id", iz.id) }) }
                    })
                } else {
                    Text("Hanya ${iz.pemasangNama.substringBefore(' ')} yang dapat mencabut gembok ini.", style = MaterialTheme.typography.bodyMedium, color = Color.White.copy(alpha = 0.85f))
                }
            }
        }
        item { JudulBagian("Pasang gembok baru") }
        item {
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Isian(jenis, { jenis = it }, "Peralatan yang diisolasi", petunjuk = "Contoh: PMT 20 kV bay trafo 2")
                Isian(nomor, { nomor = it }, "Nomor izin kerja (opsional)")
                Pesan("Pastikan sumber energi sudah diisolasi dan diuji tanpa tegangan sebelum memasang gembok.", Nada.WASPADA)
            }
        }
    }
}

// ----------------------------------------------------------------------------- SOS

private val JENIS_SOS = listOf("cedera" to "Cedera", "sengatan_listrik" to "Sengatan listrik", "kebakaran" to "Kebakaran", "lainnya" to "Lainnya")

@Composable
fun LayarSos() {
    val w = LocalWadah.current
    val nav = LocalNav.current
    val ctx = LocalContext.current
    val b = beranda()
    val cakupan = rememberCoroutineScope()
    // Kosong = tidak dipilih; server mencatatnya sebagai "lainnya".
    var jenis by remember { mutableStateOf("") }
    var idKirim by remember { mutableStateOf<String?>(null) }
    var hitung by remember { mutableIntStateOf(5) }
    var dibatalkan by remember { mutableStateOf(false) }

    val id = idKirim
    if (id != null) {
        val k by w.repo.pantau(id).collectAsState(initial = null)
        LaunchedEffect(id) {
            while (hitung > 0) { delay(1000); hitung-- }
        }
        val label = JENIS_SOS.firstOrNull { it.first == jenis }?.second ?: "Keadaan darurat"
        val terkirim = k?.status == StatusKirim.TERKIRIM
        val lewatWa = k?.hasil()?.get("whatsapp")?.jsonPrimitive?.content?.toIntOrNull() ?: 0
        IkonStatusPutih()
        Column(
            Modifier.fillMaxSize().background(if (dibatalkan) Warna.Navy else Color(0xFFB42318)).statusBarsPadding().navigationBarsPadding().padding(20.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Column(Modifier.weight(1f).fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center) {
                if (!dibatalkan && hitung > 0) Text("$hitung", style = MaterialTheme.typography.displayLarge.copy(fontSize = 104.sp, lineHeight = 112.sp), color = Color.White)
                Text(
                    when { dibatalkan -> "SOS dibatalkan"; terkirim -> "SOS terkirim"; else -> "Mengirim SOS" },
                    style = MaterialTheme.typography.headlineMedium, color = Color.White, modifier = Modifier.padding(top = 10.dp),
                )
                Text(
                    when {
                        dibatalkan -> "Tim diberi tahu bahwa ini bukan keadaan darurat."
                        terkirim -> "Site lead, HSE, dan kantor sudah diberi tahu beserta lokasi Anda." + if (lewatWa > 0) " $lewatWa orang juga menerima WhatsApp." else ""
                        else -> "$label${b?.site?.let { " di ${it.nama}" } ?: ""}. Lokasi Anda ikut dikirim. Tanpa sinyal, telepon langsung."
                    },
                    style = MaterialTheme.typography.bodyLarge, color = Color.White.copy(alpha = 0.9f), textAlign = TextAlign.Center,
                    modifier = Modifier.padding(top = 8.dp).semantics { liveRegion = LiveRegionMode.Assertive },
                )
            }
            if (!dibatalkan && hitung > 0) {
                TombolUtama("Batalkan, tidak sengaja", warna = Color.White, warnaTeks = Color(0xFFB42318), onClick = {
                    dibatalkan = true
                    cakupan.launch {
                        if (!w.repo.batalkanBelumKirim(id)) {
                            // Sudah/akan terkirim: tunggu id server lalu kirim pembatalan.
                            val terkirim = withTimeoutOrNull(120_000) { w.repo.pantau(id).first { it?.status == StatusKirim.TERKIRIM } }
                            terkirim?.hasil()?.get("id")?.jsonPrimitive?.content?.let { sid ->
                                w.repo.antre("sos_batal", "Pembatalan SOS", buildJsonObject { put("id", sid) })
                            }
                        }
                    }
                })
            } else {
                TombolUtama("Kembali ke Beranda", warna = Color.White, warnaTeks = if (dibatalkan) Warna.Biru else Color(0xFFB42318), onClick = nav::keBeranda)
            }
            Spacer(Modifier.height(10.dp))
            TombolUtama("Telepon 112", ikon = Icons.Outlined.Call, warna = Color.Black.copy(alpha = 0.22f), onClick = { ctx.startActivity(Intent(Intent.ACTION_DIAL, Uri.parse("tel:112"))) })
        }
        return
    }

    fun kirimSos() {
        Perangkat.getarPeringatan(ctx)
        cakupan.launch {
            val t = if (punyaIzin(ctx, Manifest.permission.ACCESS_FINE_LOCATION)) withTimeoutOrNull(6000) { Lokasi.ambil(ctx) } else null
            val j = jenis.ifEmpty { "lainnya" }
            val label = JENIS_SOS.firstOrNull { it.first == jenis }?.second
            idKirim = w.repo.antre("sos", if (label != null) "SOS $label" else "SOS", buildJsonObject {
                b?.site?.id?.let { put("siteId", it) }
                put("jenis", j)
                t?.let { put("lat", it.lat); put("lng", it.lng) }
            })
        }
    }
    LayarGulir("Darurat", kembali = nav::kembali, subjudul = "Site lead, HSE, dan kantor langsung diberi tahu.", bawah = {
        TombolKedua("Telepon darurat 112", warna = Warna.Bahaya, ikon = Icons.Outlined.Call, onClick = { ctx.startActivity(Intent(Intent.ACTION_DIAL, Uri.parse("tel:112"))) })
    }) {
        DaftarPilih(JENIS_SOS, jenis, { jenis = if (jenis == it) "" else it }, warna = Warna.Bahaya)
        TombolSos(onSelesai = { kirimSos() }, modifier = Modifier.align(Alignment.CenterHorizontally).padding(top = 28.dp, bottom = 16.dp))
        Text(
            "Jenis kejadian boleh dilewati. Setelah terkirim ada 5 detik untuk membatalkan.",
            style = MaterialTheme.typography.bodyMedium, color = Warna.TeksSamar, textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth(),
        )
    }
}

/**
 * Tombol SOS bulat dengan cincin diam di luarnya.
 * Ditahan: cincin merah terisi searah jarum jam selama 2 detik; dilepas sebelum penuh → kembali.
 * TalkBack: ketuk dua kali langsung mengirim.
 */
@Composable
private fun TombolSos(onSelesai: () -> Unit, modifier: Modifier = Modifier, durasiMs: Int = 2000) {
    val ctx = LocalContext.current
    val selesai by rememberUpdatedState(onSelesai)
    val progres = remember { Animatable(0f) }
    val cakupan = rememberCoroutineScope()
    val tekan by animateFloatAsState(if (progres.value > 0f) 0.96f else 1f, Gerak.pegas(), label = "tekanSos")
    Box(
        modifier.size(224.dp)
            .semantics {
                role = Role.Button
                contentDescription = "SOS, tahan 2 detik"
                onClick(label = "Kirim SOS") { selesai(); true }
            }
            .pointerInput(Unit) {
                detectTapGestures(onPress = {
                    val jalan = cakupan.launch {
                        Perangkat.getarKonfirmasi(ctx)
                        progres.animateTo(1f, tween(((1f - progres.value) * durasiMs).toInt(), easing = LinearEasing))
                        selesai()
                        progres.snapTo(0f)
                    }
                    tryAwaitRelease()
                    if (progres.value < 1f) {
                        jalan.cancel()
                        cakupan.launch { progres.animateTo(0f, tween(Gerak.SEDANG, easing = Gerak.Standar)) }
                    }
                })
            },
        contentAlignment = Alignment.Center,
    ) {
        Canvas(Modifier.fillMaxSize().padding(5.dp)) {
            drawCircle(Color(0xFFF6CFCB), style = Stroke(9.dp.toPx()))
            if (progres.value > 0f) drawArc(Color(0xFFB42318), -90f, 360f * progres.value, false, style = Stroke(9.dp.toPx(), cap = StrokeCap.Round))
        }
        Box(
            Modifier.size(180.dp).graphicsLayer { scaleX = tekan; scaleY = tekan }.background(Color(0xFFC5281C), CircleShape),
            contentAlignment = Alignment.Center,
        ) {
            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                Text("SOS", style = MaterialTheme.typography.displaySmall.copy(fontSize = 40.sp), color = Color.White)
                Text(if (progres.value > 0f) "Terus tahan…" else "Tahan 2 detik", style = MaterialTheme.typography.labelMedium, color = Color.White.copy(alpha = 0.9f))
            }
        }
    }
}

// ----------------------------------------------------------------------------- Insiden

private val JENIS_INSIDEN = listOf("nyaris_celaka" to "Nyaris celaka", "kecelakaan" to "Kecelakaan", "kondisi_tidak_aman" to "Kondisi tidak aman", "kerusakan_aset" to "Kerusakan aset")

@Composable
fun LayarInsiden() {
    val nav = LocalNav.current
    val b = beranda() ?: return
    val site = b.site ?: return PerluSite("Laporan insiden")
    val pengirim = rememberPengirim()
    val kamera = rememberPengambilFoto()
    var jenis by remember { mutableStateOf<String?>(null) }
    var cedera by remember { mutableStateOf(false) }
    var kronologi by remember { mutableStateOf("") }
    var tindakan by remember { mutableStateOf("") }
    val foto = remember { mutableStateListOf<File>() }

    pengirim.idKlien?.let { id ->
        SuksesKiriman(id, "Insiden dilaporkan", "HSE, site lead, dan PM menerima laporan ini.", onSelesai = nav::keBeranda) { h ->
            h?.get("nomor")?.jsonPrimitive?.content?.let { BarisHasil("Nomor", it) }
        }
        return
    }
    if (lapisanKamera(kamera)) return
    LayarGulir("Laporan insiden", kembali = nav::kembali, subjudul = site.nama, bawah = {
        TombolTahan("Tahan untuk laporkan", aktif = jenis != null && kronologi.trim().length >= 10, onSelesai = {
            pengirim.kirim("insiden", "Insiden ${JENIS_INSIDEN.first { it.first == jenis }.second}", buildJsonObject {
                put("siteId", site.id); put("jenis", jenis!!); put("cedera", cedera); put("kronologi", kronologi.trim())
                if (tindakan.isNotBlank()) put("tindakan", tindakan.trim())
            }, fotoDaftar = mapOf("fotoPaths" to foto.toList()), folder = "insiden")
        })
    }) {
        DaftarPilih(JENIS_INSIDEN, jenis, { jenis = it })
        Isian(kronologi, { kronologi = it }, "Apa yang terjadi", petunjuk = "Kejadian, tempat, dan siapa yang terlibat", baris = 4)
        Isian(tindakan, { tindakan = it }, "Tindakan yang sudah diambil (opsional)", baris = 2)
        BarisSaklar("Ada yang cedera", cedera, { cedera = it })
        if (cedera) Pesan("Utamakan pertolongan pertama. Pakai SOS bila perlu bantuan segera.", Nada.BAHAYA)
        DeretFoto("Foto kejadian", foto, 6, wajib = false, onTambah = { kamera.buka("Foto lokasi kejadian") { foto.add(it) } }, onHapus = { foto.remove(it); it.delete() })
    }
}

// ----------------------------------------------------------------------------- Inspeksi

private val DAFTAR_INSPEKSI = mapOf(
    "k3" to listOf(
        "APD tim lengkap dan layak", "Rambu & barikade area kerja terpasang", "APAR tersedia dan belum kedaluwarsa",
        "Kotak P3K lengkap", "Tangga & perancah aman", "Kabel & sambungan tidak terkelupas", "Area kerja rapi (housekeeping)",
    ),
    "tamu" to listOf("Tamu sudah mendapat briefing K3", "Tamu memakai APD", "Tamu didampingi personel", "Identitas tamu tercatat"),
    "limbah_b3" to listOf(
        "Wadah limbah B3 berlabel dan bersimbol", "TPS limbah B3 tertutup dan beratap", "Tidak ada tumpahan oli/kimia",
        "Logbook limbah terisi", "Kit penanganan tumpahan tersedia",
    ),
)

@Composable
fun LayarInspeksi() {
    val nav = LocalNav.current
    val b = beranda() ?: return
    val site = b.site ?: return PerluSite("Inspeksi")
    val pengirim = rememberPengirim()
    val kamera = rememberPengambilFoto()
    var jenis by remember { mutableStateOf("k3") }
    val nilai = remember { mutableStateMapOf<String, Boolean>() }
    val catatanButir = remember { mutableStateMapOf<String, String>() }
    var catatan by remember { mutableStateOf("") }
    val foto = remember { mutableStateListOf<File>() }
    val butir = DAFTAR_INSPEKSI.getValue(jenis)

    pengirim.idKlien?.let { id ->
        val temuan = butir.count { nilai[it] == false }
        SuksesKiriman(id, "Inspeksi tersimpan", if (temuan == 0) "Semua butir sesuai." else "$temuan butir tidak sesuai diteruskan ke HSE.", onSelesai = nav::kembali)
        return
    }
    if (lapisanKamera(kamera)) return
    LayarGulir("Inspeksi", kembali = nav::kembali, subjudul = site.nama, bawah = {
        val lengkap = butir.all { nilai[it] != null } && butir.filter { nilai[it] == false }.all { (catatanButir[it] ?: "").isNotBlank() }
        TombolTahan("Tahan untuk simpan inspeksi", aktif = lengkap, onSelesai = {
            pengirim.kirim("inspeksi", "Inspeksi ${jenis.replace('_', ' ')}", buildJsonObject {
                put("siteId", site.id); put("jenis", jenis)
                put("butir", JsonArray(butir.map { t ->
                    buildJsonObject { put("butir", t); put("ok", nilai[t] == true); catatanButir[t]?.takeIf { it.isNotBlank() }?.let { put("catatan", it.trim()) } }
                }))
                if (catatan.isNotBlank()) put("catatan", catatan.trim())
            }, fotoDaftar = mapOf("fotoPaths" to foto.toList()), folder = "inspeksi")
        })
    }) {
        Segmen(listOf("k3" to "K3", "tamu" to "Tamu", "limbah_b3" to "Limbah B3"), jenis, { jenis = it; nilai.clear(); catatanButir.clear() })
        butir.forEach { t ->
            Kartu {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(t, style = MaterialTheme.typography.bodyLarge, color = Warna.Teks, modifier = Modifier.weight(1f).padding(end = 12.dp))
                    Row(Modifier.selectableGroup(), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        PilihanKotak("Sesuai", nilai[t] == true) { nilai[t] = true; catatanButir.remove(t) }
                        PilihanKotak("Tidak", nilai[t] == false, warna = Warna.Bahaya) { nilai[t] = false }
                    }
                }
                if (nilai[t] == false) Isian(catatanButir[t] ?: "", { catatanButir[t] = it }, "Apa yang harus diperbaiki", modifier = Modifier.padding(top = 6.dp))
            }
        }
        Isian(catatan, { catatan = it }, "Catatan umum (opsional)", baris = 2)
        DeretFoto("Foto", foto, 6, wajib = false, onTambah = { kamera.buka("Foto temuan inspeksi") { foto.add(it) } }, onHapus = { foto.remove(it); it.delete() })
    }
}

