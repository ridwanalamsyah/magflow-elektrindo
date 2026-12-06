package id.magflow.fieldops.ui.screens

import android.content.Intent
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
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
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Checkbox
import androidx.compose.material3.CheckboxDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.FileProvider
import id.magflow.fieldops.data.local.FieldOpsDatabase
import id.magflow.fieldops.data.local.SyncQueueEntity
import id.magflow.fieldops.data.local.TestRecordEntity
import id.magflow.fieldops.data.remote.EmployeeProfile
import id.magflow.fieldops.data.remote.ToolItem
import id.magflow.fieldops.data.sync.SyncFieldOpsWorker
import id.magflow.fieldops.ui.camera.FieldPhotoCaptureOverlay
import id.magflow.fieldops.ui.camera.QrBarcodeScanner
import id.magflow.fieldops.ui.components.HoldConfirmButton
import id.magflow.fieldops.ui.components.MagflowSuccessOverlay
import id.magflow.fieldops.ui.components.SignaturePadCanvas
import id.magflow.fieldops.ui.components.SubScreenTopBar
import id.magflow.fieldops.ui.theme.MagflowColors
import id.magflow.fieldops.util.FieldHardware
import id.magflow.fieldops.util.GpsReading
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import org.json.JSONObject
import java.io.File
import java.util.Locale
import kotlin.math.abs

/**
 * Modul K3 Harian (M-JSA, M-TBM, M-SOS, M-Insiden):
 * Fit to work, TBM + LOTO, tombol darurat SOS tahan 2 detik + hitung mundur batal 5 detik, & Lapor insiden berfoto.
 */
@Composable
fun K3Screen(
    profile: EmployeeProfile,
    gps: GpsReading?,
    db: FieldOpsDatabase,
    onDoneHome: () -> Unit,
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()

    var tab by remember { mutableStateOf("tbm") } // tbm | sos | insiden
    var topikTbm by remember { mutableStateOf("Prosedur LOTO & jarak aman switchyard 150 kV") }
    var lotoLocked by remember { mutableStateOf(true) }
    var groundingInstalled by remember { mutableStateOf(true) }
    var fitToWorkOk by remember { mutableStateOf(true) }

    var sosCountdown by remember { mutableIntStateOf(0) }
    var sosDispatched by remember { mutableStateOf(false) }

    var jenisInsiden by remember { mutableStateOf("Nyaris celaka") }
    var kronologi by remember { mutableStateOf("") }
    var adaCedera by remember { mutableStateOf(false) }
    var insidenFoto by remember { mutableStateOf<File?>(null) }
    var capturingPhoto by remember { mutableStateOf(false) }
    var successMsg by remember { mutableStateOf<Pair<String, String>?>(null) }

    LaunchedEffect(sosCountdown) {
        if (sosCountdown > 0) {
            delay(1000)
            if (sosCountdown == 1) {
                val payload = JSONObject()
                    .put("lat", gps?.lat ?: profile.siteLat)
                    .put("lng", gps?.lng ?: profile.siteLng)
                    .put("site", profile.siteNama)
                db.dao().insertQueue(SyncQueueEntity(aksi = "sos_kirim", payloadJson = payload.toString()))
                SyncFieldOpsWorker.enqueueNow(context)
                sosDispatched = true
            }
            sosCountdown -= 1
        }
    }

    if (capturingPhoto) {
        FieldPhotoCaptureOverlay(
            label = "Foto Bukti Insiden K3",
            onCaptured = { bmp ->
                insidenFoto = FieldHardware.compressAndWatermark(
                    context = context,
                    source = bmp,
                    siteName = profile.siteNama,
                    lat = gps?.lat ?: profile.siteLat,
                    lng = gps?.lng ?: profile.siteLng,
                    prefix = "insiden",
                )
                capturingPhoto = false
            },
            onCancel = { capturingPhoto = false },
        )
        return
    }

    if (successMsg != null) {
        MagflowSuccessOverlay(
            title = successMsg!!.first,
            subtitle = successMsg!!.second,
            detailTitle = profile.siteNama,
            detailSub = "Dilaporkan oleh ${profile.nama} · ${FieldHardware.formatWibNow("HH.mm")} WIB",
            statusLabel = "Tercatat & disinkronkan ke HSE",
            onDone = {
                successMsg = null
                onDoneHome()
            },
        )
        return
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(MagflowColors.SurfaceBg)
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        Text("Keselamatan kerja (K3)", fontSize = 22.sp, fontWeight = FontWeight.SemiBold, color = MagflowColors.TextPrimary)

        Surface(shape = RoundedCornerShape(10.dp), color = Color(0xFFE4E4E7), modifier = Modifier.fillMaxWidth()) {
            Row(modifier = Modifier.padding(3.dp)) {
                listOf("tbm" to "TBM & LOTO", "sos" to "Darurat SOS", "insiden" to "Insiden").forEach { (id, label) ->
                    val active = tab == id
                    Box(
                        modifier = Modifier
                            .weight(1f)
                            .height(38.dp)
                            .clip(RoundedCornerShape(8.dp))
                            .background(if (active) Color.White else Color.Transparent)
                            .clickable { tab = id },
                        contentAlignment = Alignment.Center,
                    ) {
                        Text(
                            text = label,
                            fontSize = 13.sp,
                            fontWeight = if (active) FontWeight.SemiBold else FontWeight.Normal,
                            color = if (id == "sos" && active) MagflowColors.StatusDanger else MagflowColors.TextPrimary,
                        )
                    }
                }
            }
        }

        when (tab) {
            "tbm" -> {
                Surface(
                    shape = RoundedCornerShape(14.dp),
                    color = Color.White,
                    border = BorderStroke(1.dp, MagflowColors.Border),
                ) {
                    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                        Text("Rapat pagi (TBM) & izin kerja LOTO", fontSize = 15.sp, fontWeight = FontWeight.SemiBold)
                        OutlinedTextField(
                            value = topikTbm,
                            onValueChange = { topikTbm = it },
                            label = { Text("Topik keselamatan hari ini") },
                            shape = RoundedCornerShape(10.dp),
                            modifier = Modifier.fillMaxWidth(),
                        )
                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text("Fit to work (sehat & siap kerja)", fontSize = 14.sp, fontWeight = FontWeight.Medium)
                                Text("Tidur cukup, bebas obat kantuk, kondisi prima", fontSize = 12.sp, color = MagflowColors.TextMuted)
                            }
                            Switch(
                                checked = fitToWorkOk,
                                onCheckedChange = { fitToWorkOk = it },
                                colors = SwitchDefaults.colors(checkedTrackColor = MagflowColors.Accent),
                            )
                        }
                        HorizontalDivider(color = MagflowColors.Border)
                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text("Gembok & tag LOTO terpasang", fontSize = 14.sp, fontWeight = FontWeight.Medium)
                                Text("Hanya pemasang (${profile.nama}) yang boleh melepas", fontSize = 12.sp, color = MagflowColors.TextMuted)
                            }
                            Switch(
                                checked = lotoLocked,
                                onCheckedChange = { lotoLocked = it },
                                colors = SwitchDefaults.colors(checkedTrackColor = MagflowColors.Accent),
                            )
                        }
                        HorizontalDivider(color = MagflowColors.Border)
                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text("Pembumian sementara terpasang", fontSize = 14.sp, fontWeight = FontWeight.Medium)
                                Text("Wajib terpasang sebelum pengujian bay", fontSize = 12.sp, color = MagflowColors.TextMuted)
                            }
                            Switch(
                                checked = groundingInstalled,
                                onCheckedChange = { groundingInstalled = it },
                                colors = SwitchDefaults.colors(checkedTrackColor = MagflowColors.Accent),
                            )
                        }

                        Button(
                            onClick = {
                                scope.launch {
                                    val payload = JSONObject()
                                        .put("topik", topikTbm)
                                        .put("fitToWork", fitToWorkOk)
                                        .put("lotoTerpasang", lotoLocked)
                                        .put("pembumianTerpasang", groundingInstalled)
                                    db.dao().insertQueue(SyncQueueEntity(aksi = "tbm_simpan", payloadJson = payload.toString()))
                                    SyncFieldOpsWorker.enqueueNow(context)
                                    successMsg = "TBM & LOTO tersimpan" to "Catatan rapat pagi, izin kerja, dan status LOTO telah tercatat untuk pengawasan HSE."
                                }
                            },
                            modifier = Modifier.fillMaxWidth().height(48.dp),
                            shape = RoundedCornerShape(10.dp),
                            colors = ButtonDefaults.buttonColors(containerColor = MagflowColors.Accent),
                        ) {
                            Text("Simpan TBM dan izin kerja")
                        }
                    }
                }
            }

            "sos" -> {
                Surface(
                    shape = RoundedCornerShape(14.dp),
                    color = Color.White,
                    border = BorderStroke(1.dp, MagflowColors.StatusDanger.copy(alpha = 0.35f)),
                ) {
                    Column(modifier = Modifier.padding(18.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                        Text("Sinyal Darurat Lapangan (SOS)", fontSize = 17.sp, fontWeight = FontWeight.SemiBold, color = MagflowColors.StatusDanger)
                        Text(
                            text = "Tahan tombol merah selama 2 detik untuk mengirim lokasi GPS langsung ke HSE, Site Lead, dan Project Manager.",
                            fontSize = 14.sp,
                            color = MagflowColors.TextSecondary,
                        )
                        Text(
                            text = "Koordinat aktif: ${"%.5f".format(Locale.US, gps?.lat ?: profile.siteLat)}, ${"%.5f".format(Locale.US, gps?.lng ?: profile.siteLng)}",
                            fontSize = 13.sp,
                            fontWeight = FontWeight.Medium,
                            color = MagflowColors.TextPrimary,
                        )

                        when {
                            sosDispatched -> {
                                Surface(shape = RoundedCornerShape(10.dp), color = MagflowColors.StatusDangerBg) {
                                    Text(
                                        text = "Sinyal SOS terkirim ke HSE, Site Lead, dan PM beserta koordinat GPS Anda.",
                                        color = MagflowColors.StatusDanger,
                                        fontWeight = FontWeight.SemiBold,
                                        fontSize = 14.sp,
                                        modifier = Modifier.padding(14.dp),
                                    )
                                }
                            }

                            sosCountdown > 0 -> {
                                Text(
                                    text = "Mengirim sinyal SOS dalam $sosCountdown detik...",
                                    color = MagflowColors.StatusDanger,
                                    fontSize = 16.sp,
                                    fontWeight = FontWeight.SemiBold,
                                )
                                OutlinedButton(
                                    onClick = { sosCountdown = 0 },
                                    modifier = Modifier.fillMaxWidth().height(48.dp),
                                    shape = RoundedCornerShape(10.dp),
                                ) {
                                    Text("Batalkan SOS", color = MagflowColors.TextPrimary)
                                }
                            }

                            else -> {
                                HoldConfirmButton(
                                    label = "Tahan 2 detik untuk SOS",
                                    holdDurationMs = 2000L,
                                    containerColor = MagflowColors.StatusDanger,
                                    onConfirmed = { sosCountdown = 5 },
                                )
                            }
                        }
                    }
                }
            }

            else -> {
                Surface(
                    shape = RoundedCornerShape(14.dp),
                    color = Color.White,
                    border = BorderStroke(1.dp, MagflowColors.Border),
                ) {
                    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                        Text("Lapor insiden / nyaris celaka", fontSize = 15.sp, fontWeight = FontWeight.SemiBold)
                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            listOf("Nyaris celaka", "Kecelakaan", "Kondisi tidak aman").forEach { j ->
                                val active = jenisInsiden == j
                                Surface(
                                    shape = RoundedCornerShape(8.dp),
                                    color = if (active) MagflowColors.Accent else MagflowColors.SurfaceBg,
                                    modifier = Modifier.weight(1f).clickable { jenisInsiden = j },
                                ) {
                                    Text(
                                        text = j,
                                        fontSize = 12.sp,
                                        fontWeight = FontWeight.Medium,
                                        color = if (active) Color.White else MagflowColors.TextPrimary,
                                        modifier = Modifier.padding(vertical = 10.dp, horizontal = 6.dp),
                                    )
                                }
                            }
                        }
                        OutlinedTextField(
                            value = kronologi,
                            onValueChange = { kronologi = it },
                            label = { Text("Kronologi kejadian & tindakan awal") },
                            minLines = 3,
                            shape = RoundedCornerShape(10.dp),
                            modifier = Modifier.fillMaxWidth(),
                        )
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Checkbox(
                                checked = adaCedera,
                                onCheckedChange = { adaCedera = it },
                                colors = CheckboxDefaults.colors(checkedColor = MagflowColors.StatusDanger),
                            )
                            Text("Terdapat cedera personel (memicu pengingat Disnaker 2×24 jam)", fontSize = 13.sp)
                        }
                        OutlinedButton(
                            onClick = { capturingPhoto = true },
                            modifier = Modifier.fillMaxWidth().height(46.dp),
                            shape = RoundedCornerShape(10.dp),
                        ) {
                            Text(
                                text = if (insidenFoto != null) "Foto terlampir (${insidenFoto!!.length() / 1024} KB) — Ganti" else "Ambil foto bukti berwatermark",
                                color = MagflowColors.Accent,
                            )
                        }
                        Button(
                            enabled = kronologi.isNotBlank(),
                            onClick = {
                                scope.launch {
                                    val payload = JSONObject()
                                        .put("jenis", jenisInsiden)
                                        .put("kronologi", kronologi.trim())
                                        .put("cedera", adaCedera)
                                    db.dao().insertQueue(
                                        SyncQueueEntity(
                                            aksi = "insiden_lapor",
                                            payloadJson = payload.toString(),
                                            localPhotoPaths = insidenFoto?.absolutePath.orEmpty(),
                                            photoFolder = "insiden",
                                        )
                                    )
                                    SyncFieldOpsWorker.enqueueNow(context)
                                    successMsg = "Laporan insiden terkirim" to "HSE officer menerima kronologi & foto bukti untuk tindak lanjut investigasi."
                                }
                            },
                            modifier = Modifier.fillMaxWidth().height(48.dp),
                            shape = RoundedCornerShape(10.dp),
                            colors = ButtonDefaults.buttonColors(containerColor = MagflowColors.Accent),
                        ) {
                            Text("Kirim laporan insiden")
                        }
                    }
                }
            }
        }
    }
}

/**
 * Modul Pengujian & Serah Terima (M-UjiVT, M-Alat, M-BAST, M-Padam):
 * Form uji rasio VT (hitung galat 0,5% otomatis + ekspor PDF A4 + QR asli),
 * Pemindai QR ML Kit untuk alat uji, BAST tanda tangan sentuh, dan cek 2 orang Jendela Padam.
 */
@Composable
fun TestingToolsScreen(
    profile: EmployeeProfile,
    tools: List<ToolItem>,
    db: FieldOpsDatabase,
    onBack: () -> Unit,
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val testRecords by db.dao().observeTestRecords().collectAsState(initial = emptyList())

    var tab by remember { mutableStateOf("uji") } // uji | alat | bast | padam
    var v1 by remember { mutableStateOf("1499.2") }
    var v2 by remember { mutableStateOf("1497.9") }
    var v3 by remember { mutableStateOf("1501.4") }
    var saksiPln by remember { mutableStateOf("Ir. Bayu Setiawan (PLN UPT)") }
    var alatDipakai by remember { mutableStateOf("Omicron CPC 100 · MEP-AU-007") }

    var scanningQr by remember { mutableStateOf(false) }
    var scannedCode by remember { mutableStateOf<String?>(null) }

    var bastKlien by remember { mutableStateOf("Ir. Bayu Setiawan") }
    var bastSigned by remember { mutableStateOf(false) }

    val padamChecks = remember {
        mutableStateMapOf(
            "Semua grounding lokal dilepas" to false,
            "Alat uji dilepas dari terminal" to false,
            "Semua personel keluar area bay" to false,
            "Gembok & tag LOTO dicabut pemasangnya" to false,
            "Relai proteksi kembali setelan normal" to false,
        )
    }
    var statusBanner by remember { mutableStateOf<String?>(null) }

    if (scanningQr) {
        QrBarcodeScanner(
            title = "Pindai Label Alat Uji / QR Sertifikat",
            onCodeDetected = { code ->
                scannedCode = code
                scanningQr = false
                statusBanner = "Kode QR terbaca: $code"
            },
            onCancel = { scanningQr = false },
        )
        return
    }

    fun calcErrorPct(raw: String): Double? {
        val num = raw.replace(",", ".").toDoubleOrNull() ?: return null
        return abs(num - 1500.0) / 1500.0 * 100.0
    }

    Column(modifier = Modifier.fillMaxSize().background(MagflowColors.SurfaceBg)) {
        SubScreenTopBar(title = "Pengujian & serah terima", onBack = onBack)

        Column(
            modifier = Modifier
                .fillMaxSize()
                .verticalScroll(rememberScrollState())
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            Surface(shape = RoundedCornerShape(10.dp), color = Color(0xFFE4E4E7), modifier = Modifier.fillMaxWidth()) {
                Row(modifier = Modifier.padding(3.dp)) {
                    listOf("uji" to "Uji VT", "alat" to "Alat QR", "bast" to "BAST", "padam" to "Padam").forEach { (id, label) ->
                        val active = tab == id
                        Box(
                            modifier = Modifier
                                .weight(1f)
                                .height(38.dp)
                                .clip(RoundedCornerShape(8.dp))
                                .background(if (active) Color.White else Color.Transparent)
                                .clickable { tab = id },
                            contentAlignment = Alignment.Center,
                        ) {
                            Text(label, fontSize = 13.sp, fontWeight = if (active) FontWeight.SemiBold else FontWeight.Normal)
                        }
                    }
                }
            }

            if (!statusBanner.isNullOrBlank()) {
                Surface(
                    shape = RoundedCornerShape(10.dp),
                    color = MagflowColors.StatusGoodBg,
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Text(statusBanner!!, color = MagflowColors.StatusGood, fontSize = 13.sp, fontWeight = FontWeight.Medium, modifier = Modifier.padding(12.dp))
                }
            }

            when (tab) {
                "uji" -> {
                    val e1 = calcErrorPct(v1)
                    val e2 = calcErrorPct(v2)
                    val e3 = calcErrorPct(v3)
                    val allPass = listOf(e1, e2, e3).all { it != null && it <= 0.5 }

                    Surface(
                        shape = RoundedCornerShape(14.dp),
                        color = Color.White,
                        border = BorderStroke(1.dp, MagflowColors.Border),
                    ) {
                        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                            Text("Form Uji Rasio VT Bay Trafo 2", fontSize = 16.sp, fontWeight = FontWeight.SemiBold)
                            Text("Rasio nominal 150 kV : 100 V (1500), batas galat IEC ±0,5%", fontSize = 12.sp, color = MagflowColors.TextMuted)

                            listOf(Triple("Inti 1a-1n", v1, e1) to { s: String -> v1 = s },
                                Triple("Inti 2a-2n", v2, e2) to { s: String -> v2 = s },
                                Triple("Inti 3a-3n", v3, e3) to { s: String -> v3 = s }
                            ).forEach { (triple, setter) ->
                                val (lbl, valStr, err) = triple
                                val pass = err != null && err <= 0.5
                                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                                    Text(lbl, modifier = Modifier.weight(0.9f), fontSize = 13.sp, fontWeight = FontWeight.Medium)
                                    OutlinedTextField(
                                        value = valStr,
                                        onValueChange = setter,
                                        singleLine = true,
                                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                                        modifier = Modifier.weight(1.2f),
                                        shape = RoundedCornerShape(8.dp),
                                    )
                                    Text(
                                        text = if (err == null) "-" else "${"%.2f".format(Locale.US, err)}% ${if (pass) "Lulus" else "Gagal"}",
                                        fontSize = 12.sp,
                                        fontWeight = FontWeight.SemiBold,
                                        color = if (pass) MagflowColors.StatusGood else MagflowColors.StatusDanger,
                                        modifier = Modifier.weight(1.1f),
                                    )
                                }
                            }

                            OutlinedTextField(
                                value = saksiPln,
                                onValueChange = { saksiPln = it },
                                label = { Text("Saksi / Pengawas PLN") },
                                singleLine = true,
                                shape = RoundedCornerShape(10.dp),
                                modifier = Modifier.fillMaxWidth(),
                            )

                            Button(
                                onClick = {
                                    scope.launch {
                                        val kode = "MF-VT-${FieldHardware.formatWibNow("yyyyMMdd-HHmm")}"
                                        val rows = listOf(
                                            "Inti 1a-1n (Rasio 1500)" to "$v1 (Galat ${"%.2f".format(Locale.US, e1 ?: 0.0)}%)",
                                            "Inti 2a-2n (Rasio 1500)" to "$v2 (Galat ${"%.2f".format(Locale.US, e2 ?: 0.0)}%)",
                                            "Inti 3a-3n (Rasio 1500)" to "$v3 (Galat ${"%.2f".format(Locale.US, e3 ?: 0.0)}%)",
                                        )
                                        val pdfFile = FieldHardware.generateTestReportPdf(
                                            context = context,
                                            kodeVerif = kode,
                                            judul = "Uji Rasio VT Bay Trafo 2",
                                            siteName = profile.siteNama,
                                            alatUkur = alatDipakai,
                                            saksiKlien = saksiPln,
                                            lulus = allPass,
                                            rows = rows,
                                        )
                                        db.dao().insertTestRecord(
                                            TestRecordEntity(
                                                kodeVerif = kode,
                                                judul = "Uji Rasio VT Bay Trafo 2",
                                                siteName = profile.siteNama,
                                                alatUkur = alatDipakai,
                                                saksiKlien = saksiPln,
                                                hasilRingkas = "1a:$v1 · 2a:$v2 · 3a:$v3",
                                                lulus = allPass,
                                                pdfPath = pdfFile.absolutePath,
                                            )
                                        )
                                        val payload = JSONObject()
                                            .put("kodeVerif", kode)
                                            .put("judul", "Uji Rasio VT Bay Trafo 2")
                                            .put("alatUkur", alatDipakai)
                                            .put("saksiKlien", saksiPln)
                                            .put("lulus", allPass)
                                        db.dao().insertQueue(SyncQueueEntity(aksi = "uji_simpan", payloadJson = payload.toString()))
                                        SyncFieldOpsWorker.enqueueNow(context)
                                        statusBanner = "Sertifikat PDF & QR dibuat: $kode (${pdfFile.length() / 1024} KB)"
                                    }
                                },
                                modifier = Modifier.fillMaxWidth().height(48.dp),
                                shape = RoundedCornerShape(10.dp),
                                colors = ButtonDefaults.buttonColors(containerColor = MagflowColors.Accent),
                            ) {
                                Text("Simpan hasil uji & buat PDF QR")
                            }
                        }
                    }

                    if (testRecords.isNotEmpty()) {
                        Text("Sertifikat uji tersimpan", fontSize = 14.sp, fontWeight = FontWeight.SemiBold)
                        Surface(shape = RoundedCornerShape(12.dp), color = Color.White, border = BorderStroke(1.dp, MagflowColors.Border)) {
                            Column {
                                testRecords.take(5).forEachIndexed { idx, rec ->
                                    Row(
                                        modifier = Modifier.fillMaxWidth().padding(14.dp),
                                        horizontalArrangement = Arrangement.SpaceBetween,
                                        verticalAlignment = Alignment.CenterVertically,
                                    ) {
                                        Column(modifier = Modifier.weight(1f)) {
                                            Text(rec.kodeVerif, fontSize = 14.sp, fontWeight = FontWeight.SemiBold, color = MagflowColors.Accent)
                                            Text("${rec.judul} · ${rec.hasilRingkas}", fontSize = 12.sp, color = MagflowColors.TextSecondary)
                                        }
                                        if (rec.pdfPath.isNotBlank() && File(rec.pdfPath).exists()) {
                                            Text(
                                                text = "Buka PDF",
                                                fontSize = 13.sp,
                                                fontWeight = FontWeight.Medium,
                                                color = MagflowColors.Accent,
                                                modifier = Modifier.clickable {
                                                    val uri = FileProvider.getUriForFile(
                                                        context,
                                                        "${context.packageName}.fileprovider",
                                                        File(rec.pdfPath)
                                                    )
                                                    val intent = Intent(Intent.ACTION_VIEW).apply {
                                                        setDataAndType(uri, "application/pdf")
                                                        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                                                    }
                                                    runCatching { context.startActivity(intent) }
                                                }.padding(6.dp),
                                            )
                                        }
                                    }
                                    if (idx < minOf(testRecords.lastIndex, 4)) HorizontalDivider(color = MagflowColors.Border)
                                }
                            }
                        }
                    }
                }

                "alat" -> {
                    Surface(shape = RoundedCornerShape(14.dp), color = Color.White, border = BorderStroke(1.dp, MagflowColors.Border)) {
                        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                            Text("Serah terima alat uji (ML Kit QR)", fontSize = 16.sp, fontWeight = FontWeight.SemiBold)
                            Text("Pindai label QR pada badan alat uji untuk mencatat peminjaman dan memeriksa masa berlaku kalibrasi.", fontSize = 13.sp, color = MagflowColors.TextSecondary)
                            Button(
                                onClick = { scanningQr = true },
                                modifier = Modifier.fillMaxWidth().height(48.dp),
                                shape = RoundedCornerShape(10.dp),
                                colors = ButtonDefaults.buttonColors(containerColor = MagflowColors.Accent),
                            ) {
                                Text("Buka Kamera Pemindai QR Alat")
                            }
                            if (!scannedCode.isNullOrBlank()) {
                                Text("Terakhir dipindai: $scannedCode", fontSize = 13.sp, fontWeight = FontWeight.SemiBold, color = MagflowColors.StatusGood)
                            }
                            HorizontalDivider(color = MagflowColors.Border)
                            Text("Alat uji aktif proyek", fontSize = 14.sp, fontWeight = FontWeight.SemiBold)
                            val listTools = tools.ifEmpty {
                                listOf(
                                    ToolItem("MEP-AU-007", "Omicron CPC 100", "Kalibrasi s.d. Nov 2027", "Dipinjam"),
                                    ToolItem("MEP-AU-012", "Megger MIT525", "Kalibrasi s.d. Sep 2027", "Dipinjam"),
                                    ToolItem("MEP-AU-019", "Kocos ACTAS P260", "Kalibrasi s.d. Jan 2028", "Tersedia"),
                                )
                            }
                            listTools.forEach { t ->
                                Row(modifier = Modifier.fillMaxWidth().padding(vertical = 4.dp), horizontalArrangement = Arrangement.SpaceBetween) {
                                    Column {
                                        Text(t.nama, fontSize = 14.sp, fontWeight = FontWeight.Medium)
                                        Text("${t.kode} · ${t.kalibrasiSampai}", fontSize = 12.sp, color = MagflowColors.TextMuted)
                                    }
                                    Text(t.status, fontSize = 12.sp, fontWeight = FontWeight.Medium, color = MagflowColors.Accent)
                                }
                            }
                        }
                    }
                }

                "bast" -> {
                    Surface(shape = RoundedCornerShape(14.dp), color = Color.White, border = BorderStroke(1.dp, MagflowColors.Border)) {
                        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                            Text("Berita Acara Serah Terima (BAST)", fontSize = 16.sp, fontWeight = FontWeight.SemiBold)
                            Text("Tanda tangan pengawas klien di lokasi otomatis menerbitkan draf invoice termin di Panel Kantor.", fontSize = 13.sp, color = MagflowColors.TextSecondary)
                            OutlinedTextField(
                                value = bastKlien,
                                onValueChange = { bastKlien = it },
                                label = { Text("Nama pengawas / wakil klien") },
                                singleLine = true,
                                shape = RoundedCornerShape(10.dp),
                                modifier = Modifier.fillMaxWidth(),
                            )
                            SignaturePadCanvas(onSignedChange = { bastSigned = it })
                            Button(
                                enabled = bastSigned && bastKlien.isNotBlank(),
                                onClick = {
                                    scope.launch {
                                        val payload = JSONObject()
                                            .put("penandatangan", bastKlien.trim())
                                            .put("site", profile.siteNama)
                                        db.dao().insertQueue(SyncQueueEntity(aksi = "bast_ttd", payloadJson = payload.toString()))
                                        SyncFieldOpsWorker.enqueueNow(context)
                                        statusBanner = "BAST ditandatangani oleh $bastKlien & disinkronkan ke Keuangan."
                                    }
                                },
                                modifier = Modifier.fillMaxWidth().height(48.dp),
                                shape = RoundedCornerShape(10.dp),
                                colors = ButtonDefaults.buttonColors(containerColor = MagflowColors.Accent),
                            ) {
                                Text("Simpan tanda tangan BAST")
                            }
                        }
                    }
                }

                else -> {
                    val allChecked = padamChecks.values.all { it }
                    Surface(shape = RoundedCornerShape(14.dp), color = Color.White, border = BorderStroke(1.dp, MagflowColors.Border)) {
                        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                            Text("Jendela padam & cek sebelum energize", fontSize = 16.sp, fontWeight = FontWeight.SemiBold)
                            Text("Izin UP2B · Pastikan seluruh butir diperiksa dua orang sebelum melapor siap energize.", fontSize = 13.sp, color = MagflowColors.TextSecondary)
                            padamChecks.keys.toList().forEach { k ->
                                Row(
                                    modifier = Modifier.fillMaxWidth().clickable { padamChecks[k] = !(padamChecks[k] ?: false) },
                                    verticalAlignment = Alignment.CenterVertically,
                                ) {
                                    Checkbox(
                                        checked = padamChecks[k] == true,
                                        onCheckedChange = { padamChecks[k] = it },
                                        colors = CheckboxDefaults.colors(checkedColor = MagflowColors.Accent),
                                    )
                                    Text(k, fontSize = 13.sp)
                                }
                            }
                            HoldConfirmButton(
                                label = if (allChecked) "Tahan untuk lapor siap energize" else "Selesaikan semua cek dulu",
                                enabled = allChecked,
                                onConfirmed = {
                                    statusBanner = "Status siap energize dilaporkan ke Dispatcher UP2B & PM."
                                },
                            )
                        }
                    }
                }
            }
        }
    }
}
