package id.magflow.fieldops.ui.layar

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.border
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.onClick
import androidx.compose.ui.semantics.role
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.sp
import id.magflow.fieldops.ui.komponen.SudutTombol
import id.magflow.fieldops.ui.tema.Gerak
import id.magflow.fieldops.ui.tema.LocalGerakDikurangi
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
import id.magflow.fieldops.ui.komponen.TombolUtama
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
        Text("Jawab jujur. Jawaban \"Tidak\" tidak memotong gaji; HSE akan menyesuaikan tugas Anda.", style = MaterialTheme.typography.bodyMedium, color = Warna.TeksRedup)
        PERTANYAAN_FIT.forEach { (k, t) ->
            Kartu {
                Text(t, style = MaterialTheme.typography.bodyLarge, color = Warna.Teks)
                Segmen(listOf(true to "Ya", false to "Tidak"), jawab[k], { jawab[k] = it })
            }
        }
        if (jawab.values.any { !it }) Pesan("Ada jawaban \"Tidak\". HSE dan site lead akan diberi tahu setelah dikirim.", Nada.WASPADA)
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
        SuksesKiriman(id, "Toolbox meeting tercatat", "${peserta.size} peserta · $topik", onSelesai = nav::keBeranda)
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
        Kartu(padding = 4.dp) {
            BarisCentang("LOTO terpasang", loto, { loto = it })
            BarisCentang("Pembumian sementara terpasang", bumi, { bumi = it })
        }
        JudulBagian("Peserta (sudah absen masuk)")
        if (hadir.isEmpty()) Pesan("Belum ada anggota tim yang absen masuk hari ini.", Nada.WASPADA)
        else Kartu(padding = 4.dp) {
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
    val site = b.site ?: return PerluSite("Izin kerja & LOTO")
    val cakupan = rememberCoroutineScope()
    val pengirim = rememberPengirim()
    var jenis by remember { mutableStateOf("") }
    var nomor by remember { mutableStateOf("") }
    val dicabut = remember { mutableStateListOf<String>() }

    pengirim.idKlien?.let { id ->
        SuksesKiriman(id, "Gembok terpasang", "$jenis di ${site.nama}. Hanya Anda yang bisa mencabutnya.", onSelesai = nav::kembali)
        return
    }
    Layar("Izin kerja & LOTO", kembali = nav::kembali, subjudul = site.nama) {
        item { JudulBagian("Terpasang sekarang") }
        val aktif = b.izinKerjaAktif.filter { it.id !in dicabut }
        if (aktif.isEmpty()) item { Kosong("Tidak ada gembok terpasang") }
        items(aktif, key = { it.id }) { iz ->
            Kartu {
                Text(iz.jenis, style = MaterialTheme.typography.titleMedium, color = Warna.Navy)
                Text(listOfNotNull(iz.nomor, "oleh ${iz.pemasangNama}", "sejak ${Waktu.jam(iz.mulai, site.zonaWaktu)}").joinToString(" · "), style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar)
                if (iz.pemasangId == b.profil.id) {
                    TombolTahan("Tahan untuk cabut gembok", warna = Warna.Navy, onSelesai = {
                        dicabut.add(iz.id)
                        cakupan.launch { w.repo.antre("izin_kerja_cabut", "Cabut ${iz.jenis}", buildJsonObject { put("id", iz.id) }) }
                    })
                } else {
                    Text("Hanya ${iz.pemasangNama.substringBefore(' ')} yang dapat mencabut gembok ini.", style = MaterialTheme.typography.bodySmall, color = Warna.TeksRedup)
                }
            }
        }
        item { JudulBagian("Pasang gembok baru") }
        item {
            Kartu {
                Isian(jenis, { jenis = it }, "Peralatan yang diisolasi", petunjuk = "Contoh: PMT 20 kV bay trafo 2")
                Isian(nomor, { nomor = it }, "Nomor izin kerja (opsional)")
                Pesan("Pastikan sumber energi sudah diisolasi dan diuji tanpa tegangan sebelum memasang gembok.", Nada.WASPADA)
                TombolTahan("Tahan untuk catat pemasangan", aktif = jenis.trim().length >= 3, onSelesai = {
                    pengirim.kirim("izin_kerja_pasang", "Pasang LOTO ${jenis.trim()}", buildJsonObject {
                        put("siteId", site.id); put("jenis", jenis.trim()); if (nomor.isNotBlank()) put("nomor", nomor.trim())
                    })
                })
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
        Column(Modifier.fillMaxSize().background(if (dibatalkan) Warna.Navy else Warna.Bahaya).statusBarsPadding().navigationBarsPadding().padding(24.dp)) {
            Spacer(Modifier.height(32.dp))
            Text(if (dibatalkan) "SOS dibatalkan" else "SOS dikirim", style = MaterialTheme.typography.displaySmall, color = Color.White)
            Text(
                when {
                    dibatalkan -> "Tim sudah diberi tahu bahwa ini bukan keadaan darurat."
                    k?.status == StatusKirim.TERKIRIM -> "Site lead, HSE, dan PM sudah diberi tahu beserta lokasi Anda."
                    else -> "Mengirim ke site lead, HSE, dan PM… Bila tanpa sinyal, telepon langsung."
                },
                style = MaterialTheme.typography.bodyLarge, color = Color.White.copy(alpha = 0.9f),
                modifier = Modifier.padding(top = 8.dp).semantics { liveRegion = LiveRegionMode.Assertive },
            )
            Spacer(Modifier.weight(1f))
            TombolUtama("Telepon darurat 112", warna = Color.White.copy(alpha = 0.18f), onClick = {
                ctx.startActivity(Intent(Intent.ACTION_DIAL, Uri.parse("tel:112")))
            })
            Spacer(Modifier.height(8.dp))
            if (!dibatalkan && hitung > 0) {
                TombolKedua("Batalkan, tidak sengaja ($hitung)", warna = Color.White, onClick = {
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
                TombolKedua("Tutup", warna = Color.White, onClick = nav::keBeranda)
            }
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
    LayarGulir("Darurat", kembali = nav::kembali, subjudul = b?.site?.nama) {
        Text("Apa yang terjadi?", style = MaterialTheme.typography.headlineSmall, color = Warna.Teks)
        Text("Boleh dilewati. Lokasimu tetap terkirim.", style = MaterialTheme.typography.bodyMedium, color = Warna.TeksSamar)
        JENIS_SOS.chunked(2).forEach { pasang ->
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                pasang.forEach { (k, label) ->
                    val aktif = jenis == k
                    val tepi by animateColorAsState(if (aktif) Warna.Bahaya else Warna.Garis, tween(Gerak.CEPAT), label = "tepiSos")
                    val latar by animateColorAsState(if (aktif) Warna.BahayaMuda else Color.White, tween(Gerak.CEPAT), label = "latarSos")
                    Box(
                        Modifier.weight(1f).heightIn(min = 48.dp).clip(SudutTombol).background(latar).border(1.5.dp, tepi, SudutTombol)
                            .selectable(aktif, role = Role.RadioButton) { jenis = if (aktif) "" else k },
                        contentAlignment = Alignment.Center,
                    ) { Text(label, style = MaterialTheme.typography.labelLarge, color = if (aktif) Warna.Bahaya else Warna.Teks) }
                }
            }
        }
        Spacer(Modifier.height(12.dp))
        TombolSos(onSelesai = { kirimSos() }, modifier = Modifier.align(Alignment.CenterHorizontally))
        Text(
            "Ditahan 2 detik agar tidak terkirim tanpa sengaja di saku. Setelah terkirim, kamu punya 5 detik untuk membatalkan.",
            style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar, textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth().padding(horizontal = 12.dp),
        )
        Spacer(Modifier.height(8.dp))
        TombolKedua("Telepon darurat 112", onClick = { ctx.startActivity(Intent(Intent.ACTION_DIAL, Uri.parse("tel:112"))) })
    }
}

/**
 * Tombol SOS bulat. Diam: cincin bernapas pelan (gerak dikurangi → diam).
 * Ditahan: cincin putih terisi searah jarum jam selama 2 detik; dilepas sebelum penuh → kembali.
 * TalkBack: ketuk dua kali langsung mengirim.
 */
@Composable
private fun TombolSos(onSelesai: () -> Unit, modifier: Modifier = Modifier, durasiMs: Int = 2000) {
    val ctx = LocalContext.current
    val selesai by rememberUpdatedState(onSelesai)
    val progres = remember { Animatable(0f) }
    val cakupan = rememberCoroutineScope()
    val dikurangi = LocalGerakDikurangi.current
    val napas = if (dikurangi) 0f else {
        val tr = rememberInfiniteTransition(label = "napasSos")
        tr.animateFloat(0f, 1f, infiniteRepeatable(tween(1800, easing = Gerak.Standar), RepeatMode.Reverse), label = "napas").value
    }
    val tekan by animateFloatAsState(if (progres.value > 0f) 0.96f else 1f, Gerak.pegas(), label = "tekanSos")
    Box(
        modifier.size(220.dp)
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
        Canvas(Modifier.fillMaxSize()) {
            val r = size.minDimension / 2f
            drawCircle(Warna.Bahaya.copy(alpha = 0.10f + 0.06f * napas), radius = r * (0.92f + 0.08f * napas))
            drawCircle(Warna.Bahaya.copy(alpha = 0.16f), radius = r * 0.82f)
        }
        Box(
            Modifier.size(168.dp).graphicsLayer { scaleX = tekan; scaleY = tekan }.shadow(10.dp, CircleShape).clip(CircleShape).background(Warna.Bahaya),
            contentAlignment = Alignment.Center,
        ) {
            Canvas(Modifier.fillMaxSize().padding(8.dp)) {
                drawCircle(Color.White.copy(alpha = 0.25f), style = Stroke(5.dp.toPx()))
                if (progres.value > 0f) drawArc(Color.White, -90f, 360f * progres.value, false, style = Stroke(5.dp.toPx(), cap = StrokeCap.Round))
            }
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
        Segmen(JENIS_INSIDEN.take(2), jenis, { jenis = it })
        Segmen(JENIS_INSIDEN.drop(2), jenis, { jenis = it })
        Kartu(padding = 4.dp) { BarisCentang("Ada korban cedera", cedera, { cedera = it }) }
        if (cedera) Pesan("Utamakan pertolongan pertama. Gunakan SOS bila perlu bantuan segera.", Nada.BAHAYA)
        Isian(kronologi, { kronologi = it }, "Kronologi", petunjuk = "Apa yang terjadi, di mana, siapa yang terlibat", baris = 4)
        Isian(tindakan, { tindakan = it }, "Tindakan yang sudah dilakukan (opsional)", baris = 2)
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
                Text(t, style = MaterialTheme.typography.bodyLarge)
                Segmen(listOf(true to "Sesuai", false to "Tidak sesuai"), nilai[t], { nilai[t] = it })
                if (nilai[t] == false) Isian(catatanButir[t] ?: "", { catatanButir[t] = it }, "Catatan temuan")
            }
        }
        Isian(catatan, { catatan = it }, "Catatan umum (opsional)", baris = 2)
        DeretFoto("Foto", foto, 6, wajib = false, onTambah = { kamera.buka("Foto temuan inspeksi") { foto.add(it) } }, onHapus = { foto.remove(it); it.delete() })
    }
}

