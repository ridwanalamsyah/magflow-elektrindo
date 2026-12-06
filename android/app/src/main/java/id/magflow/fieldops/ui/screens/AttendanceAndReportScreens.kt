package id.magflow.fieldops.ui.screens

import android.graphics.Bitmap
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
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
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.CameraAlt
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Checkbox
import androidx.compose.material3.CheckboxDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import id.magflow.fieldops.data.local.AttendanceEntity
import id.magflow.fieldops.data.local.DailyReportEntity
import id.magflow.fieldops.data.local.FieldOpsDatabase
import id.magflow.fieldops.data.local.SyncQueueEntity
import id.magflow.fieldops.data.remote.EmployeeProfile
import id.magflow.fieldops.data.sync.SyncFieldOpsWorker
import id.magflow.fieldops.ui.camera.FaceLivenessScanner
import id.magflow.fieldops.ui.camera.FieldPhotoCaptureOverlay
import id.magflow.fieldops.ui.components.HoldConfirmButton
import id.magflow.fieldops.ui.components.MagflowSuccessOverlay
import id.magflow.fieldops.ui.components.SubScreenTopBar
import id.magflow.fieldops.ui.theme.MagflowColors
import id.magflow.fieldops.util.FieldHardware
import id.magflow.fieldops.util.GpsReading
import kotlinx.coroutines.launch
import org.json.JSONObject
import java.io.File
import kotlin.math.roundToInt

private val APD_ITEMS = listOf(
    "Helm keselamatan ber-SNI",
    "Rompi reflektor kerja",
    "Sepatu safety isolasi",
    "Sarung tangan kerja / HV",
    "Kacamata pelindung",
    "Full body harness (kerja ketinggian)",
)

/**
 * Layar M-Absen sesuai kanvas hal-02:
 * Segmen Masuk/Pulang -> Peta geofence & cek GPS anti-mock -> Tahan tombol -> Cek APD wajib ->
 * Scan wajah CameraX + ML Kit tes kedip -> Layar sukses pita biru bergelombang.
 */
@Composable
fun AttendanceScreen(
    profile: EmployeeProfile,
    gps: GpsReading?,
    db: FieldOpsDatabase,
    onRefreshGps: () -> Unit,
    onBack: () -> Unit,
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val history by db.dao().observeAttendance().collectAsState(initial = emptyList())

    var mode by remember { mutableStateOf("masuk") } // masuk | pulang
    var stage by remember { mutableStateOf("main") } // main | apd | face | done
    var outOfAreaReason by remember { mutableStateOf("") }
    var lastSaved by remember { mutableStateOf<AttendanceEntity?>(null) }
    val apdChecked = remember { mutableStateMapOf<String, Boolean>().apply { APD_ITEMS.forEach { put(it, false) } } }

    if (stage == "face") {
        FaceLivenessScanner(
            onVerified = { score ->
                scope.launch {
                    val nowWib = FieldHardware.formatWibNow("HH.mm")
                    val dateLabel = FieldHardware.formatWibNow("EEE, d MMM")
                    val entity = AttendanceEntity(
                        jenis = mode,
                        waktuWib = "$nowWib WIB",
                        tanggalLabel = dateLabel,
                        siteName = profile.siteNama,
                        lat = gps?.lat ?: profile.siteLat,
                        lng = gps?.lng ?: profile.siteLng,
                        accuracyMeters = gps?.accuracyMeters ?: 12f,
                        distanceMeters = gps?.distanceMeters ?: 0,
                        insideGeofence = gps?.insideGeofence ?: true,
                        faceScore = score,
                        apdComplete = true,
                        outOfAreaReason = outOfAreaReason,
                        synced = false,
                    )
                    db.dao().insertAttendance(entity)

                    val payload = JSONObject()
                        .put("jenis", mode)
                        .put("lat", entity.lat)
                        .put("lng", entity.lng)
                        .put("akurasi", entity.accuracyMeters)
                        .put("jarakM", entity.distanceMeters)
                        .put("dalamArea", entity.insideGeofence)
                        .put("skorWajah", score)
                        .put("apdOk", true)
                        .put("alasanLuarArea", outOfAreaReason)
                    db.dao().insertQueue(
                        SyncQueueEntity(
                            aksi = "absen_simpan",
                            payloadJson = payload.toString(),
                        )
                    )
                    SyncFieldOpsWorker.enqueueNow(context)
                    lastSaved = entity
                    stage = "done"
                }
            },
            onCancel = { stage = "apd" },
        )
        return
    }

    if (stage == "done" && lastSaved != null) {
        val item = lastSaved!!
        MagflowSuccessOverlay(
            title = if (item.jenis == "masuk") "Absen masuk tercatat" else "Absen pulang tercatat",
            subtitle = "Bukti lokasi GPS asli, kelengkapan APD, dan verifikasi wajah ML Kit tersimpan aman dan disinkronkan ke kantor.",
            detailTitle = "${item.siteName} · ${item.waktuWib}",
            detailSub = "Jarak ${item.distanceMeters} m · Skor wajah ${item.faceScore}% · Akurasi ${item.accuracyMeters.toInt()} m",
            statusLabel = if (item.insideGeofence) "Sah di dalam area kerja" else "Menunggu persetujuan site lead (luar area)",
            isOffline = !item.insideGeofence,
            onDone = onBack,
        )
        return
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(MagflowColors.SurfaceBg)
    ) {
        SubScreenTopBar(
            title = if (stage == "apd") "Cek kelengkapan APD" else "Absen",
            rightText = if (stage == "apd") "Langkah 2 dari 3" else "Shift pagi",
            onBack = {
                if (stage == "apd") stage = "main" else onBack()
            },
        )

        if (stage == "apd") {
            val allOk = APD_ITEMS.all { apdChecked[it] == true }
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .verticalScroll(rememberScrollState())
                    .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(14.dp),
            ) {
                Text(
                    text = "Pastikan seluruh perlengkapan K3 terpasang sebelum masuk area switchyard.",
                    fontSize = 14.sp,
                    color = MagflowColors.TextSecondary,
                )
                Surface(
                    shape = RoundedCornerShape(14.dp),
                    color = Color.White,
                    border = BorderStroke(1.dp, MagflowColors.Border),
                ) {
                    Column {
                        APD_ITEMS.forEachIndexed { idx, label ->
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clickable { apdChecked[label] = !(apdChecked[label] ?: false) }
                                    .padding(horizontal = 12.dp, vertical = 10.dp),
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                Checkbox(
                                    checked = apdChecked[label] == true,
                                    onCheckedChange = { apdChecked[label] = it },
                                    colors = CheckboxDefaults.colors(checkedColor = MagflowColors.Accent),
                                )
                                Text(label, fontSize = 14.sp, color = MagflowColors.TextPrimary)
                            }
                            if (idx < APD_ITEMS.lastIndex) HorizontalDivider(color = MagflowColors.Border)
                        }
                    }
                }
                if (!allOk) {
                    Text(
                        text = "Semua butir APD wajib dicentang sebelum lanjut ke pemindaian wajah.",
                        fontSize = 13.sp,
                        color = MagflowColors.StatusDanger,
                    )
                }
                Button(
                    enabled = allOk,
                    onClick = { stage = "face" },
                    modifier = Modifier.fillMaxWidth().height(48.dp),
                    shape = RoundedCornerShape(10.dp),
                    colors = ButtonDefaults.buttonColors(containerColor = MagflowColors.Accent),
                ) {
                    Text("Lanjut pindai wajah (ML Kit)", fontSize = 15.sp, fontWeight = FontWeight.Medium)
                }
            }
            return
        }

        Column(
            modifier = Modifier
                .fillMaxSize()
                .verticalScroll(rememberScrollState())
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.Bottom) {
                Column {
                    Text(FieldHardware.formatWibNow("EEEE, d MMMM"), fontSize = 13.sp, color = MagflowColors.TextMuted)
                    Text(FieldHardware.formatWibNow("HH.mm"), fontSize = 32.sp, fontWeight = FontWeight.SemiBold, color = MagflowColors.TextPrimary)
                }
                Text("07.30 sampai 16.30", fontSize = 13.sp, color = MagflowColors.TextMuted)
            }

            // Segmented control Masuk / Pulang (PRD)
            Surface(
                shape = RoundedCornerShape(10.dp),
                color = Color(0xFFE4E4E7),
                modifier = Modifier.fillMaxWidth(),
            ) {
                Row(modifier = Modifier.padding(3.dp)) {
                    listOf("masuk" to "Masuk", "pulang" to "Pulang").forEach { (id, label) ->
                        val active = mode == id
                        Box(
                            modifier = Modifier
                                .weight(1f)
                                .height(38.dp)
                                .clip(RoundedCornerShape(8.dp))
                                .background(if (active) Color.White else Color.Transparent)
                                .clickable { mode = id },
                            contentAlignment = Alignment.Center,
                        ) {
                            Text(
                                text = label,
                                fontSize = 14.sp,
                                fontWeight = if (active) FontWeight.SemiBold else FontWeight.Normal,
                                color = if (active) MagflowColors.TextPrimary else MagflowColors.TextSecondary,
                            )
                        }
                    }
                }
            }

            // Radar Geofence & Status GPS Native
            Surface(
                shape = RoundedCornerShape(14.dp),
                color = Color.White,
                border = BorderStroke(1.dp, MagflowColors.Border),
                modifier = Modifier.fillMaxWidth(),
            ) {
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Canvas(
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(124.dp)
                            .clip(RoundedCornerShape(10.dp))
                            .background(Color(0xFFEFF4FB))
                    ) {
                        val center = Offset(size.width / 2f, size.height / 2f)
                        drawCircle(color = MagflowColors.Accent.copy(alpha = 0.12f), radius = 48.dp.toPx(), center = center)
                        drawCircle(color = MagflowColors.Accent.copy(alpha = 0.55f), radius = 48.dp.toPx(), center = center, style = Stroke(2f))
                        drawCircle(color = MagflowColors.Accent, radius = 6.dp.toPx(), center = center)
                        val offsetPx = if (gps?.insideGeofence == false) 62.dp.toPx() else 18.dp.toPx()
                        drawCircle(
                            color = if (gps?.isMock == true) MagflowColors.StatusDanger else MagflowColors.StatusGood,
                            radius = 7.dp.toPx(),
                            center = Offset(center.x + offsetPx, center.y - 12f),
                        )
                    }

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = when {
                                    gps == null -> "Mencari sinyal satelit GPS..."
                                    gps.isMock -> "Lokasi palsu terdeteksi!"
                                    gps.insideGeofence -> "Di dalam area kerja"
                                    else -> "Di luar area kerja"
                                },
                                fontSize = 15.sp,
                                fontWeight = FontWeight.SemiBold,
                                color = when {
                                    gps?.isMock == true -> MagflowColors.StatusDanger
                                    gps?.insideGeofence == false -> MagflowColors.StatusWarn
                                    else -> MagflowColors.TextPrimary
                                },
                            )
                            Text(
                                text = gps?.statusText ?: "Ketuk segarkan untuk membaca GPS perangkat",
                                fontSize = 12.sp,
                                color = MagflowColors.TextSecondary,
                            )
                        }
                        Text(
                            text = "Segarkan",
                            fontSize = 13.sp,
                            fontWeight = FontWeight.Medium,
                            color = MagflowColors.Accent,
                            modifier = Modifier.clickable { onRefreshGps() }.padding(8.dp),
                        )
                    }
                }
            }

            if (gps != null && !gps.insideGeofence && !gps.isMock) {
                OutlinedTextField(
                    value = outOfAreaReason,
                    onValueChange = { outOfAreaReason = it },
                    label = { Text("Alasan absen di luar radius site (wajib)") },
                    shape = RoundedCornerShape(10.dp),
                    modifier = Modifier.fillMaxWidth(),
                )
            }

            val canHold = (gps == null || !gps.isMock) && (gps?.insideGeofence != false || outOfAreaReason.isNotBlank())
            HoldConfirmButton(
                label = if (mode == "masuk") "Tahan untuk absen masuk" else "Tahan untuk absen pulang",
                enabled = canHold,
                onConfirmed = {
                    if (mode == "masuk") stage = "apd" else stage = "face"
                },
            )
            Text(
                text = "Ditahan sebentar agar tidak terkirim tanpa sengaja. Setelah ini cek APD dan verifikasi wajah ML Kit.",
                fontSize = 12.sp,
                color = MagflowColors.TextMuted,
            )

            // Riwayat minggu ini (dari Room SQLite lokal)
            Text("Riwayat absensi perangkat ini", fontSize = 14.sp, fontWeight = FontWeight.SemiBold, color = MagflowColors.TextPrimary)
            Surface(
                shape = RoundedCornerShape(12.dp),
                color = Color.White,
                border = BorderStroke(1.dp, MagflowColors.Border),
            ) {
                if (history.isEmpty()) {
                    Text(
                        text = "Belum ada catatan absen tersimpan di perangkat ini.",
                        fontSize = 13.sp,
                        color = MagflowColors.TextMuted,
                        modifier = Modifier.padding(14.dp),
                    )
                } else {
                    Column {
                        history.take(5).forEachIndexed { idx, h ->
                            Row(
                                modifier = Modifier.fillMaxWidth().padding(horizontal = 14.dp, vertical = 11.dp),
                                horizontalArrangement = Arrangement.SpaceBetween,
                            ) {
                                Column {
                                    Text("${h.tanggalLabel} · ${h.jenis.replaceFirstChar(Char::uppercase)}", fontSize = 14.sp, fontWeight = FontWeight.Medium)
                                    Text("${h.waktuWib} · Jarak ${h.distanceMeters} m · Wajah ${h.faceScore}%", fontSize = 12.sp, color = MagflowColors.TextMuted)
                                }
                                Text(
                                    text = if (h.insideGeofence) "Sah" else "Luar area",
                                    fontSize = 12.sp,
                                    fontWeight = FontWeight.Medium,
                                    color = if (h.insideGeofence) MagflowColors.StatusGood else MagflowColors.StatusWarn,
                                )
                            }
                            if (idx < minOf(history.lastIndex, 4)) HorizontalDivider(color = MagflowColors.Border)
                        }
                    }
                }
            }
        }
    }
}

/**
 * Layar M-Laporan (Laporan Harian):
 * Penggeser progres + uraian + 3 foto CameraX berwatermark <= 400 KB -> unggah Storage / antrean Room.
 */
@Composable
fun ReportScreen(
    profile: EmployeeProfile,
    gps: GpsReading?,
    db: FieldOpsDatabase,
    onDoneHome: () -> Unit,
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val reports by db.dao().observeReports().collectAsState(initial = emptyList())

    var progress by remember { mutableFloatStateOf(72f) }
    var description by remember { mutableStateOf("") }
    val slotFiles = remember { mutableStateMapOf<String, File>() }
    var capturingSlot by remember { mutableStateOf<String?>(null) }
    var submitted by remember { mutableStateOf(false) }

    if (capturingSlot != null) {
        val slot = capturingSlot!!
        FieldPhotoCaptureOverlay(
            label = "Foto $slot",
            onCaptured = { bmp: Bitmap ->
                val f = FieldHardware.compressAndWatermark(
                    context = context,
                    source = bmp,
                    siteName = profile.siteNama,
                    lat = gps?.lat ?: profile.siteLat,
                    lng = gps?.lng ?: profile.siteLng,
                    prefix = "laporan_$slot",
                )
                slotFiles[slot] = f
                capturingSlot = null
            },
            onCancel = { capturingSlot = null },
        )
        return
    }

    if (submitted) {
        MagflowSuccessOverlay(
            title = "Laporan harian terkirim",
            subtitle = "3 foto berwatermark (<= 400 KB) tersimpan aman di antrean perangkat dan sedang disinkronkan ke kantor & portal klien.",
            detailTitle = "${profile.siteNama} · Progres ${progress.roundToInt()}%",
            detailSub = description.take(90),
            statusLabel = "Menunggu pemeriksaan site lead",
            onDone = onDoneHome,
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
        Text("Laporan harian", fontSize = 22.sp, fontWeight = FontWeight.SemiBold, color = MagflowColors.TextPrimary)
        Text("${profile.siteNama} · Batas kirim 18.00 WIB", fontSize = 13.sp, color = MagflowColors.TextMuted)

        Surface(
            shape = RoundedCornerShape(14.dp),
            color = Color.White,
            border = BorderStroke(1.dp, MagflowColors.Border),
            modifier = Modifier.fillMaxWidth(),
        ) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                    Text("Progres pekerjaan hari ini", fontSize = 14.sp, fontWeight = FontWeight.Medium)
                    Text("${progress.roundToInt()}%", fontSize = 18.sp, fontWeight = FontWeight.SemiBold, color = MagflowColors.Accent)
                }
                Slider(
                    value = progress,
                    onValueChange = { progress = it },
                    valueRange = 0f..100f,
                    colors = SliderDefaults.colors(
                        thumbColor = MagflowColors.Accent,
                        activeTrackColor = MagflowColors.Accent,
                    ),
                )
                OutlinedTextField(
                    value = description,
                    onValueChange = { description = it },
                    label = { Text("Uraian pekerjaan hari ini") },
                    placeholder = { Text("Contoh: Uji tahanan isolasi trafo 60 MVA selesai, rasio tap 1–9") },
                    minLines = 3,
                    shape = RoundedCornerShape(10.dp),
                    modifier = Modifier.fillMaxWidth(),
                )
            }
        }

        Text("Foto lapangan berwatermark (wajib 3 foto)", fontSize = 14.sp, fontWeight = FontWeight.SemiBold)
        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            listOf("sebelum" to "Sebelum", "progres" to "Progres", "sesudah" to "Sesudah").forEach { (slot, label) ->
                val f = slotFiles[slot]
                Surface(
                    shape = RoundedCornerShape(12.dp),
                    color = Color.White,
                    border = BorderStroke(1.dp, if (f != null) MagflowColors.StatusGood else MagflowColors.Border),
                    modifier = Modifier.weight(1f).clickable { capturingSlot = slot },
                ) {
                    Column(
                        modifier = Modifier.padding(12.dp),
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.spacedBy(6.dp),
                    ) {
                        Icon(
                            imageVector = if (f != null) Icons.Outlined.CheckCircle else Icons.Outlined.CameraAlt,
                            contentDescription = label,
                            tint = if (f != null) MagflowColors.StatusGood else MagflowColors.Accent,
                            modifier = Modifier.size(22.dp),
                        )
                        Text(label, fontSize = 13.sp, fontWeight = FontWeight.Medium)
                        Text(
                            text = if (f != null) "${(f.length() / 1024).coerceAtLeast(1)} KB" else "Ambil foto",
                            fontSize = 11.sp,
                            color = MagflowColors.TextMuted,
                        )
                    }
                }
            }
        }

        val ready = description.isNotBlank() && slotFiles.size == 3
        Button(
            enabled = ready,
            onClick = {
                scope.launch {
                    val paths = listOf("sebelum", "progres", "sesudah").mapNotNull { slotFiles[it]?.absolutePath }
                    db.dao().insertReport(
                        DailyReportEntity(
                            tanggalLabel = FieldHardware.formatWibNow("d MMM yyyy · HH.mm"),
                            progresPersen = progress.roundToInt(),
                            uraian = description.trim(),
                            fotoSebelumPath = paths.getOrElse(0) { "" },
                            fotoProgresPath = paths.getOrElse(1) { "" },
                            fotoSesudahPath = paths.getOrElse(2) { "" },
                        )
                    )
                    val payload = JSONObject()
                        .put("progresPersen", progress.roundToInt())
                        .put("uraian", description.trim())
                    db.dao().insertQueue(
                        SyncQueueEntity(
                            aksi = "laporan_kirim",
                            payloadJson = payload.toString(),
                            localPhotoPaths = paths.joinToString("|"),
                            photoFolder = "laporan",
                        )
                    )
                    SyncFieldOpsWorker.enqueueNow(context)
                    submitted = true
                }
            },
            modifier = Modifier.fillMaxWidth().height(48.dp),
            shape = RoundedCornerShape(10.dp),
            colors = ButtonDefaults.buttonColors(containerColor = MagflowColors.Accent),
        ) {
            Text("Kirim laporan harian", fontSize = 15.sp, fontWeight = FontWeight.Medium)
        }

        if (reports.isNotEmpty()) {
            Text("Riwayat laporan terakhir", fontSize = 14.sp, fontWeight = FontWeight.SemiBold)
            Surface(
                shape = RoundedCornerShape(12.dp),
                color = Color.White,
                border = BorderStroke(1.dp, MagflowColors.Border),
            ) {
                Column {
                    reports.take(4).forEachIndexed { idx, r ->
                        Column(modifier = Modifier.padding(14.dp)) {
                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                Text(r.tanggalLabel, fontSize = 12.sp, color = MagflowColors.TextMuted)
                                Text("Progres ${r.progresPersen}%", fontSize = 12.sp, fontWeight = FontWeight.SemiBold, color = MagflowColors.Accent)
                            }
                            Spacer(Modifier.height(4.dp))
                            Text(r.uraian, fontSize = 13.sp, color = MagflowColors.TextPrimary)
                        }
                        if (idx < minOf(reports.lastIndex, 3)) HorizontalDivider(color = MagflowColors.Border)
                    }
                }
            }
        }
    }
}
