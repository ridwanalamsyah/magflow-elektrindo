package id.magflow.fieldops.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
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
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import id.magflow.fieldops.BuildConfig
import id.magflow.fieldops.data.local.FieldOpsDatabase
import id.magflow.fieldops.data.local.SyncQueueEntity
import id.magflow.fieldops.data.remote.ApprovalCardItem
import id.magflow.fieldops.data.remote.EmployeeProfile
import id.magflow.fieldops.data.sync.SyncFieldOpsWorker
import id.magflow.fieldops.ui.components.SubScreenTopBar
import id.magflow.fieldops.ui.components.SwipeApproveCard
import id.magflow.fieldops.ui.theme.MagflowColors
import id.magflow.fieldops.util.FieldHardware
import kotlinx.coroutines.launch
import org.json.JSONObject

/**
 * Layar M-Menu (Semua fitur) sesuai kanvas hal-02.
 */
@Composable
fun MoreMenuScreen(
    pendingSyncCount: Int,
    onNavigate: (String) -> Unit,
    onLogout: () -> Unit,
) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(MagflowColors.SurfaceBg)
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
            Text("Semua fitur", fontSize = 22.sp, fontWeight = FontWeight.SemiBold, color = MagflowColors.TextPrimary)
            Surface(
                shape = RoundedCornerShape(8.dp),
                color = MagflowColors.StatusDanger,
                modifier = Modifier.clickable { onNavigate("k3") },
            ) {
                Text("SOS", color = Color.White, fontSize = 12.sp, fontWeight = FontWeight.SemiBold, modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp))
            }
        }

        MenuSectionTitle("Kerja harian")
        MenuGrid2(
            listOf(
                Triple("Absen", "Masuk, pulang, GPS anti-mock", "absen"),
                Triple("Laporan harian", "Progres & 3 foto watermark", "laporan"),
                Triple("Toolbox & LOTO", "Rapat pagi, PTW, gembok K3", "k3"),
                Triple("Pengajuan", "Izin, cuti, lembur, SPPD", "pengajuan"),
                Triple("Persetujuan", "Geser kartu setuju / tolak", "setuju"),
                Triple("Akun & Kartu QR", "ID digital, sinkron ($pendingSyncCount)", "akun"),
            ),
            onNavigate,
        )

        MenuSectionTitle("Pengujian dan serah terima")
        MenuGrid2(
            listOf(
                Triple("Form uji VT & PDF", "Hitung galat otomatis + QR", "uji"),
                Triple("Terima alat uji", "Pindai label QR ML Kit", "uji"),
                Triple("Tanda tangan BAST", "Di lokasi bersama klien", "uji"),
                Triple("Jendela padam", "Cek 2 orang sebelum energize", "uji"),
            ),
            onNavigate,
        )

        Spacer(Modifier.height(6.dp))
        OutlinedButton(
            onClick = onLogout,
            modifier = Modifier.fillMaxWidth().height(48.dp),
            shape = RoundedCornerShape(10.dp),
            border = BorderStroke(1.dp, MagflowColors.StatusDanger.copy(alpha = 0.4f)),
        ) {
            Text("Keluar dari akun", color = MagflowColors.StatusDanger, fontWeight = FontWeight.Medium)
        }
    }
}

@Composable
private fun MenuSectionTitle(text: String) {
    Text(text, fontSize = 13.sp, fontWeight = FontWeight.Medium, color = MagflowColors.TextMuted)
}

@Composable
private fun MenuGrid2(items: List<Triple<String, String, String>>, onNavigate: (String) -> Unit) {
    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
        items.chunked(2).forEach { pair ->
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                pair.forEach { (title, sub, route) ->
                    Surface(
                        shape = RoundedCornerShape(12.dp),
                        color = Color.White,
                        border = BorderStroke(1.dp, MagflowColors.Border),
                        modifier = Modifier.weight(1f).clickable { onNavigate(route) },
                    ) {
                        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                            Text(title, fontSize = 14.sp, fontWeight = FontWeight.SemiBold, color = MagflowColors.TextPrimary)
                            Text(sub, fontSize = 12.sp, color = MagflowColors.TextMuted, lineHeight = 16.sp)
                        }
                    }
                }
                if (pair.size == 1) Spacer(Modifier.weight(1f))
            }
        }
    }
}

/**
 * Layar M-Pengajuan & M-Setuju (Persetujuan geser).
 */
@Composable
fun RequestAndApprovalScreen(
    initialTab: String,
    approvals: List<ApprovalCardItem>,
    db: FieldOpsDatabase,
    onBack: () -> Unit,
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    var tab by remember { mutableStateOf(initialTab) } // pengajuan | setuju
    var jenis by remember { mutableStateOf("Lembur") }
    var jam by remember { mutableStateOf("3.5") }
    var alasan by remember { mutableStateOf("") }
    var infoMsg by remember { mutableStateOf<String?>(null) }

    val activeApprovals = remember(approvals) {
        mutableStateListOf<ApprovalCardItem>().apply { addAll(approvals) }
    }

    Column(modifier = Modifier.fillMaxSize().background(MagflowColors.SurfaceBg)) {
        SubScreenTopBar(
            title = if (tab == "pengajuan") "Pengajuan" else "Persetujuan",
            onBack = onBack,
        )

        Column(
            modifier = Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            Surface(shape = RoundedCornerShape(10.dp), color = Color(0xFFE4E4E7), modifier = Modifier.fillMaxWidth()) {
                Row(modifier = Modifier.padding(3.dp)) {
                    listOf("pengajuan" to "Pengajuan saya", "setuju" to "Persetujuan (${activeApprovals.size})").forEach { (id, label) ->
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

            if (!infoMsg.isNullOrBlank()) {
                Surface(shape = RoundedCornerShape(10.dp), color = MagflowColors.StatusGoodBg, modifier = Modifier.fillMaxWidth()) {
                    Text(infoMsg!!, color = MagflowColors.StatusGood, fontSize = 13.sp, fontWeight = FontWeight.Medium, modifier = Modifier.padding(12.dp))
                }
            }

            if (tab == "pengajuan") {
                Surface(shape = RoundedCornerShape(14.dp), color = Color.White, border = BorderStroke(1.dp, MagflowColors.Border)) {
                    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                            listOf("Izin", "Cuti", "Lembur", "SPPD").forEach { j ->
                                val active = jenis == j
                                Surface(
                                    shape = RoundedCornerShape(8.dp),
                                    color = if (active) MagflowColors.Accent else MagflowColors.SurfaceBg,
                                    modifier = Modifier.weight(1f).clickable { jenis = j },
                                ) {
                                    Box(modifier = Modifier.padding(vertical = 9.dp), contentAlignment = Alignment.Center) {
                                        Text(j, fontSize = 13.sp, fontWeight = FontWeight.Medium, color = if (active) Color.White else MagflowColors.TextPrimary)
                                    }
                                }
                            }
                        }
                        if (jenis == "Lembur") {
                            OutlinedTextField(
                                value = jam,
                                onValueChange = { jam = it },
                                label = { Text("Estimasi durasi lembur (jam)") },
                                singleLine = true,
                                shape = RoundedCornerShape(10.dp),
                                modifier = Modifier.fillMaxWidth(),
                            )
                        }
                        OutlinedTextField(
                            value = alasan,
                            onValueChange = { alasan = it },
                            label = { Text("Alasan pengajuan") },
                            minLines = 3,
                            shape = RoundedCornerShape(10.dp),
                            modifier = Modifier.fillMaxWidth(),
                        )
                        Button(
                            enabled = alasan.isNotBlank(),
                            onClick = {
                                scope.launch {
                                    val payload = JSONObject()
                                        .put("jenis", jenis.lowercase())
                                        .put("jam", jam.toDoubleOrNull() ?: 0.0)
                                        .put("alasan", alasan.trim())
                                    db.dao().insertQueue(SyncQueueEntity(aksi = "pengajuan_buat", payloadJson = payload.toString()))
                                    SyncFieldOpsWorker.enqueueNow(context)
                                    alasan = ""
                                    infoMsg = "Pengajuan $jenis dikirim ke Site Lead & HR."
                                }
                            },
                            modifier = Modifier.fillMaxWidth().height(48.dp),
                            shape = RoundedCornerShape(10.dp),
                            colors = ButtonDefaults.buttonColors(containerColor = MagflowColors.Accent),
                        ) {
                            Text("Ajukan $jenis")
                        }
                    }
                }
            } else {
                if (activeApprovals.isEmpty()) {
                    Surface(shape = RoundedCornerShape(14.dp), color = Color.White, border = BorderStroke(1.dp, MagflowColors.Border), modifier = Modifier.fillMaxWidth()) {
                        Text("Tidak ada persetujuan menunggu saat ini.", fontSize = 14.sp, color = MagflowColors.TextMuted, modifier = Modifier.padding(18.dp))
                    }
                } else {
                    activeApprovals.toList().forEach { item ->
                        SwipeApproveCard(
                            title = item.jenis,
                            requester = item.pemohon,
                            detail = item.rincian,
                            timeLabel = item.waktu,
                            onApprove = {
                                activeApprovals.remove(item)
                                scope.launch {
                                    val p = JSONObject().put("id", item.id).put("keputusan", "disetujui")
                                    db.dao().insertQueue(SyncQueueEntity(aksi = "persetujuan_putuskan", payloadJson = p.toString()))
                                    SyncFieldOpsWorker.enqueueNow(context)
                                    infoMsg = "${item.jenis} (${item.pemohon}) disetujui."
                                }
                            },
                            onReject = {
                                activeApprovals.remove(item)
                                scope.launch {
                                    val p = JSONObject().put("id", item.id).put("keputusan", "ditolak")
                                    db.dao().insertQueue(SyncQueueEntity(aksi = "persetujuan_putuskan", payloadJson = p.toString()))
                                    SyncFieldOpsWorker.enqueueNow(context)
                                    infoMsg = "${item.jenis} (${item.pemohon}) ditolak."
                                }
                            },
                        )
                    }
                }
            }
        }
    }
}

/**
 * Layar M-Akun sesuai kanvas hal-06:
 * Kartu identitas QR asli (ZXing), status sertifikat AK3, sinkron antrean offline, dan keluar akun.
 */
@Composable
fun AccountScreen(
    profile: EmployeeProfile,
    pendingSyncCount: Int,
    onForceSync: () -> Unit,
    onLogout: () -> Unit,
    onBack: () -> Unit,
) {
    val qrBitmap = remember(profile.nik, profile.nama, profile.siteNama) {
        val qrContent = "MAGFLOW-ID|${profile.nik}|${profile.nama}|${profile.siteNama}|AK3-AKTIF"
        FieldHardware.generateQrBitmap(qrContent, 240)
    }

    Column(modifier = Modifier.fillMaxSize().background(MagflowColors.SurfaceBg)) {
        SubScreenTopBar(title = "Akun", onBack = onBack)

        Column(
            modifier = Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            Surface(shape = RoundedCornerShape(14.dp), color = Color.White, border = BorderStroke(1.dp, MagflowColors.Border), modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Text(profile.nama, fontSize = 18.sp, fontWeight = FontWeight.SemiBold, color = MagflowColors.TextPrimary)
                    Text("${profile.jabatan} · NIK ${profile.nik}", fontSize = 13.sp, color = MagflowColors.TextSecondary)
                    HorizontalDivider(color = MagflowColors.Border)
                    Row(horizontalArrangement = Arrangement.spacedBy(14.dp), verticalAlignment = Alignment.CenterVertically) {
                        Image(
                            bitmap = qrBitmap.asImageBitmap(),
                            contentDescription = "QR Identitas Karyawan",
                            modifier = Modifier.size(92.dp).clip(RoundedCornerShape(8.dp)),
                        )
                        Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                            Text("Kartu identitas", fontSize = 14.sp, fontWeight = FontWeight.SemiBold)
                            Text("Tunjukkan ke petugas gardu. Berisi nama, sertifikat aktif, dan proyek hari ini.", fontSize = 12.sp, color = MagflowColors.TextSecondary)
                            Surface(shape = RoundedCornerShape(6.dp), color = MagflowColors.StatusGoodBg) {
                                Text(
                                    text = profile.sertifikatAktif,
                                    fontSize = 11.sp,
                                    fontWeight = FontWeight.SemiBold,
                                    color = MagflowColors.StatusGood,
                                    modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp),
                                )
                            }
                        }
                    }
                }
            }

            Surface(shape = RoundedCornerShape(14.dp), color = Color.White, border = BorderStroke(1.dp, MagflowColors.Border), modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    InfoRow("Proyek aktif", profile.siteNama)
                    HorizontalDivider(color = MagflowColors.Border)
                    InfoRow("Antrean sinkron offline", if (pendingSyncCount == 0) "Semua terkirim" else "$pendingSyncCount data menunggu")
                    HorizontalDivider(color = MagflowColors.Border)
                    InfoRow("Versi aplikasi native", "v${BuildConfig.VERSION_NAME} (Kotlin + ML Kit)")
                    Spacer(Modifier.height(4.dp))
                    Button(
                        onClick = onForceSync,
                        modifier = Modifier.fillMaxWidth().height(46.dp),
                        shape = RoundedCornerShape(10.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = MagflowColors.Accent),
                    ) {
                        Text("Sinkronkan data sekarang")
                    }
                }
            }

            OutlinedButton(
                onClick = onLogout,
                modifier = Modifier.fillMaxWidth().height(48.dp),
                shape = RoundedCornerShape(10.dp),
                border = BorderStroke(1.dp, MagflowColors.StatusDanger.copy(alpha = 0.4f)),
            ) {
                Text("Keluar", color = MagflowColors.StatusDanger, fontWeight = FontWeight.Medium)
            }
        }
    }
}

@Composable
private fun InfoRow(label: String, value: String) {
    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
        Text(label, fontSize = 13.sp, color = MagflowColors.TextMuted)
        Text(value, fontSize = 13.sp, fontWeight = FontWeight.Medium, color = MagflowColors.TextPrimary)
    }
}
