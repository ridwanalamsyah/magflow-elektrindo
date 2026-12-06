package id.magflow.fieldops.ui.screens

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
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.KeyboardArrowRight
import androidx.compose.material.icons.outlined.Assignment
import androidx.compose.material.icons.outlined.Description
import androidx.compose.material.icons.outlined.Groups
import androidx.compose.material.icons.outlined.ReceiptLong
import androidx.compose.material.icons.outlined.Sync
import androidx.compose.material.icons.outlined.WarningAmber
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Checkbox
import androidx.compose.material3.CheckboxDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import id.magflow.fieldops.data.remote.EmployeeProfile
import id.magflow.fieldops.data.remote.MagflowApiClient
import id.magflow.fieldops.ui.components.MagflowBrandMark
import id.magflow.fieldops.ui.theme.MagflowColors
import id.magflow.fieldops.util.FieldHardware
import id.magflow.fieldops.util.GpsReading
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

/**
 * Layar M-Masuk sesuai kanvas hal-02:
 * Masuk dengan nomor HP terdaftar HR -> kode OTP WhatsApp -> buat PIN 6 angka + persetujuan UU PDP.
 */
@Composable
fun LoginScreen(
    api: MagflowApiClient,
    onAuthenticated: () -> Unit,
) {
    val scope = rememberCoroutineScope()
    var step by remember { mutableStateOf(1) } // 1=HP, 2=OTP, 3=PIN+UU PDP
    var phoneDigits by remember { mutableStateOf("") }
    var otpCode by remember { mutableStateOf("") }
    var pinCode by remember { mutableStateOf("") }
    var consentPdp by remember { mutableStateOf(false) }
    var loading by remember { mutableStateOf(false) }
    var errorMsg by remember { mutableStateOf<String?>(null) }
    var infoMsg by remember { mutableStateOf<String?>(null) }

    fun normalizedPhone(): String {
        val clean = phoneDigits.filter { it.isDigit() }
        return when {
            clean.startsWith("62") -> "+$clean"
            clean.startsWith("0") -> "+62${clean.drop(1)}"
            else -> "+62$clean"
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Color.White)
            .padding(24.dp),
        verticalArrangement = Arrangement.SpaceBetween,
    ) {
        Column(modifier = Modifier.padding(top = 24.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                MagflowBrandMark()
                Text(
                    text = "PT. Magflow Elektrindo Persada",
                    fontSize = 14.sp,
                    fontWeight = FontWeight.Medium,
                    color = MagflowColors.TextPrimary,
                )
            }

            Spacer(Modifier.height(32.dp))

            when (step) {
                1 -> {
                    Text(
                        text = "Masuk dengan nomor HP",
                        fontSize = 24.sp,
                        fontWeight = FontWeight.SemiBold,
                        color = MagflowColors.TextPrimary,
                    )
                    Spacer(Modifier.height(8.dp))
                    Text(
                        text = "Nomor yang didaftarkan HR. Kode masuk dikirim lewat WhatsApp.",
                        fontSize = 14.sp,
                        color = MagflowColors.TextSecondary,
                    )
                    Spacer(Modifier.height(22.dp))
                    Text("Nomor HP", fontSize = 13.sp, color = MagflowColors.TextMuted)
                    Spacer(Modifier.height(6.dp))
                    OutlinedTextField(
                        value = phoneDigits,
                        onValueChange = { phoneDigits = it.filter { c -> c.isDigit() || c == ' ' || c == '-' } },
                        prefix = { Text("+62 ", fontWeight = FontWeight.Medium) },
                        placeholder = { Text("812 3456 7890") },
                        singleLine = true,
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone),
                        shape = RoundedCornerShape(10.dp),
                        modifier = Modifier.fillMaxWidth(),
                    )
                }

                2 -> {
                    Text(
                        text = "Masukkan kode verifikasi",
                        fontSize = 24.sp,
                        fontWeight = FontWeight.SemiBold,
                        color = MagflowColors.TextPrimary,
                    )
                    Spacer(Modifier.height(8.dp))
                    Text(
                        text = "Kode 6 angka dikirim ke WhatsApp ${normalizedPhone()}.",
                        fontSize = 14.sp,
                        color = MagflowColors.TextSecondary,
                    )
                    Spacer(Modifier.height(22.dp))
                    OutlinedTextField(
                        value = otpCode,
                        onValueChange = { if (it.length <= 6) otpCode = it.filter(Char::isDigit) },
                        label = { Text("Kode OTP (6 angka)") },
                        singleLine = true,
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                        shape = RoundedCornerShape(10.dp),
                        modifier = Modifier.fillMaxWidth(),
                    )
                }

                else -> {
                    Text(
                        text = "Buat PIN & persetujuan data",
                        fontSize = 24.sp,
                        fontWeight = FontWeight.SemiBold,
                        color = MagflowColors.TextPrimary,
                    )
                    Spacer(Modifier.height(8.dp))
                    Text(
                        text = "PIN 6 angka dipakai untuk membuka slip gaji dan verifikasi perangkat aktif.",
                        fontSize = 14.sp,
                        color = MagflowColors.TextSecondary,
                    )
                    Spacer(Modifier.height(20.dp))
                    OutlinedTextField(
                        value = pinCode,
                        onValueChange = { if (it.length <= 6) pinCode = it.filter(Char::isDigit) },
                        label = { Text("PIN keamanan 6 angka") },
                        singleLine = true,
                        visualTransformation = PasswordVisualTransformation(),
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.NumberPassword),
                        shape = RoundedCornerShape(10.dp),
                        modifier = Modifier.fillMaxWidth(),
                    )
                    Spacer(Modifier.height(16.dp))
                    Surface(
                        shape = RoundedCornerShape(12.dp),
                        color = MagflowColors.SurfaceBg,
                        border = BorderStroke(1.dp, MagflowColors.Border),
                    ) {
                        Row(
                            modifier = Modifier.padding(12.dp),
                            verticalAlignment = Alignment.Top,
                        ) {
                            Checkbox(
                                checked = consentPdp,
                                onCheckedChange = { consentPdp = it },
                                colors = CheckboxDefaults.colors(checkedColor = MagflowColors.Accent),
                            )
                            Text(
                                text = "Saya menyetujui pemrosesan data lokasi GPS dan verifikasi wajah untuk absensi kerja sesuai UU PDP No. 27 Tahun 2022.",
                                fontSize = 13.sp,
                                color = MagflowColors.TextSecondary,
                                modifier = Modifier.padding(top = 6.dp),
                            )
                        }
                    }
                }
            }

            if (!infoMsg.isNullOrBlank()) {
                Spacer(Modifier.height(12.dp))
                Text(infoMsg!!, fontSize = 13.sp, color = MagflowColors.StatusGood)
            }
            if (!errorMsg.isNullOrBlank()) {
                Spacer(Modifier.height(12.dp))
                Text(errorMsg!!, fontSize = 13.sp, color = MagflowColors.StatusDanger)
            }
        }

        Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Button(
                enabled = !loading && when (step) {
                    1 -> phoneDigits.filter(Char::isDigit).length >= 9
                    2 -> otpCode.length == 6
                    else -> pinCode.length == 6 && consentPdp
                },
                onClick = {
                    errorMsg = null
                    infoMsg = null
                    when (step) {
                        1 -> scope.launch {
                            loading = true
                            val res = api.requestOtp(normalizedPhone())
                            loading = false
                            res.onSuccess {
                                infoMsg = it
                                step = 2
                            }.onFailure { errorMsg = it.message }
                        }

                        2 -> scope.launch {
                            loading = true
                            val res = api.verifyOtp(normalizedPhone(), otpCode)
                            loading = false
                            res.onSuccess {
                                step = 3
                            }.onFailure { errorMsg = it.message }
                        }

                        else -> {
                            api.savePinAndConsent(pinCode, consentPdp)
                            onAuthenticated()
                        }
                    }
                },
                modifier = Modifier.fillMaxWidth().height(48.dp),
                shape = RoundedCornerShape(10.dp),
                colors = ButtonDefaults.buttonColors(containerColor = MagflowColors.Accent),
            ) {
                Text(
                    text = when {
                        loading -> "Memproses..."
                        step == 1 -> "Kirim kode"
                        step == 2 -> "Verifikasi kode"
                        else -> "Masuk ke FieldOps"
                    },
                    fontSize = 15.sp,
                    fontWeight = FontWeight.Medium,
                )
            }

            Text(
                text = "Nomor belum terdaftar? Hubungi HR proyekmu.",
                fontSize = 12.sp,
                color = MagflowColors.TextMuted,
                modifier = Modifier.align(Alignment.CenterHorizontally),
            )
        }
    }
}

/**
 * Layar Main (Beranda) mengikuti kanvas hal-02 secara proporsional.
 */
@Composable
fun HomeScreen(
    profile: EmployeeProfile,
    gps: GpsReading?,
    pendingSyncCount: Int,
    onRefresh: () -> Unit,
    onNavigate: (String) -> Unit,
) {
    var clockText by remember { mutableStateOf(FieldHardware.formatWibNow("HH.mm")) }
    var dateText by remember { mutableStateOf(FieldHardware.formatWibNow("EEEE, d MMMM")) }

    LaunchedEffect(Unit) {
        while (true) {
            clockText = FieldHardware.formatWibNow("HH.mm")
            dateText = FieldHardware.formatWibNow("EEEE, d MMMM")
            delay(15_000)
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(MagflowColors.SurfaceBg)
            .verticalScroll(rememberScrollState())
    ) {
        // Header atas sesuai hal-02: Logo + Nama + Sync + SOS
        Surface(color = Color.White, border = BorderStroke(1.dp, MagflowColors.Border)) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp, vertical = 12.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    MagflowBrandMark(Modifier.size(width = 30.dp, height = 20.dp))
                    Text(
                        text = "PT. Magflow\nElektrindo Persada",
                        fontSize = 11.sp,
                        lineHeight = 13.sp,
                        fontWeight = FontWeight.SemiBold,
                        color = MagflowColors.TextPrimary,
                    )
                }
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Surface(
                        shape = RoundedCornerShape(8.dp),
                        color = if (pendingSyncCount > 0) MagflowColors.StatusWarnBg else MagflowColors.SurfaceBg,
                        modifier = Modifier.clickable { onRefresh() },
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 8.dp, vertical = 6.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(4.dp),
                        ) {
                            Icon(
                                imageVector = Icons.Outlined.Sync,
                                contentDescription = "Sinkron",
                                tint = if (pendingSyncCount > 0) MagflowColors.StatusWarn else MagflowColors.TextSecondary,
                                modifier = Modifier.size(16.dp),
                            )
                            if (pendingSyncCount > 0) {
                                Text("$pendingSyncCount", fontSize = 12.sp, fontWeight = FontWeight.Medium, color = MagflowColors.StatusWarn)
                            }
                        }
                    }
                    Surface(
                        shape = RoundedCornerShape(8.dp),
                        color = MagflowColors.StatusDangerBg,
                        border = BorderStroke(1.dp, MagflowColors.StatusDanger.copy(alpha = 0.35f)),
                        modifier = Modifier.clickable { onNavigate("k3") },
                    ) {
                        Text(
                            text = "SOS",
                            color = MagflowColors.StatusDanger,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.SemiBold,
                            modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp),
                        )
                    }
                }
            }
        }

        Column(
            modifier = Modifier.padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            // Jam, tanggal, cuaca & salam
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.Bottom,
            ) {
                Column {
                    Text(dateText, fontSize = 13.sp, color = MagflowColors.TextMuted)
                    Text(clockText, fontSize = 36.sp, fontWeight = FontWeight.SemiBold, color = MagflowColors.TextPrimary)
                }
                Column(horizontalAlignment = Alignment.End) {
                    Text("29°C", fontSize = 20.sp, fontWeight = FontWeight.SemiBold, color = MagflowColors.TextPrimary)
                    Text("Berawan · ${profile.siteNama.take(18)}", fontSize = 12.sp, color = MagflowColors.TextMuted)
                }
            }

            Column {
                Text(
                    text = "${profile.nama}, ${profile.jabatan}",
                    fontSize = 15.sp,
                    fontWeight = FontWeight.SemiBold,
                    color = MagflowColors.TextPrimary,
                )
                Spacer(Modifier.height(2.dp))
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                    Text("Shift 07.30 sampai 16.30 WIB", fontSize = 13.sp, color = MagflowColors.TextSecondary)
                    Text("Zuhur 11.45", fontSize = 13.sp, color = MagflowColors.TextMuted)
                }
            }

            // Peringatan cuaca K3
            Surface(
                shape = RoundedCornerShape(12.dp),
                color = MagflowColors.StatusWarnBg,
                border = BorderStroke(1.dp, MagflowColors.StatusWarn.copy(alpha = 0.2f)),
                modifier = Modifier.fillMaxWidth(),
            ) {
                Row(
                    modifier = Modifier.padding(12.dp),
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                    verticalAlignment = Alignment.Top,
                ) {
                    Icon(
                        imageVector = Icons.Outlined.WarningAmber,
                        contentDescription = null,
                        tint = MagflowColors.StatusWarn,
                        modifier = Modifier.size(18.dp),
                    )
                    Text(
                        text = "Waspada hujan petir 14.00–16.00. Hentikan pekerjaan di switchyard saat petir aktif.",
                        fontSize = 13.sp,
                        color = MagflowColors.TextPrimary,
                    )
                }
            }

            // Kartu biru Lokasi Kerja Hari Ini (sesuai hal-02)
            Surface(
                shape = RoundedCornerShape(14.dp),
                color = MagflowColors.Accent,
                modifier = Modifier.fillMaxWidth(),
            ) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("Lokasi kerja hari ini", fontSize = 12.sp, color = Color.White.copy(alpha = 0.78f))
                    Text(profile.siteNama, fontSize = 20.sp, fontWeight = FontWeight.SemiBold, color = Color.White)
                    Text(profile.siteBay, fontSize = 13.sp, color = Color.White.copy(alpha = 0.85f))
                    Text(
                        text = gps?.statusText ?: "Memeriksa GPS perangkat & geofence site...",
                        fontSize = 12.sp,
                        color = Color.White.copy(alpha = 0.92f),
                    )
                    Spacer(Modifier.height(4.dp))
                    Button(
                        onClick = { onNavigate("absen") },
                        modifier = Modifier.fillMaxWidth().height(46.dp),
                        shape = RoundedCornerShape(10.dp),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = Color.White,
                            contentColor = MagflowColors.Accent,
                        ),
                    ) {
                        Text("Absen masuk", fontSize = 15.sp, fontWeight = FontWeight.SemiBold)
                    }
                }
            }

            // 4 Pintasan cepat sesuai hal-02
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                QuickShortcutCard("Laporan", Icons.Outlined.Description, Modifier.weight(1f)) { onNavigate("laporan") }
                QuickShortcutCard("TBM", Icons.Outlined.Groups, Modifier.weight(1f)) { onNavigate("k3") }
                QuickShortcutCard("Uji & Alat", Icons.Outlined.Assignment, Modifier.weight(1f)) { onNavigate("uji") }
                QuickShortcutCard("Pengajuan", Icons.Outlined.ReceiptLong, Modifier.weight(1f)) { onNavigate("pengajuan") }
            }

            // Peta kehadiran site hari ini
            Surface(
                shape = RoundedCornerShape(14.dp),
                color = Color.White,
                border = BorderStroke(1.dp, MagflowColors.Border),
                modifier = Modifier.fillMaxWidth(),
            ) {
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Text("Di site hari ini", fontSize = 15.sp, fontWeight = FontWeight.SemiBold, color = MagflowColors.TextPrimary)
                        Text("12 dari 14 sudah absen", fontSize = 12.sp, color = MagflowColors.TextMuted)
                    }
                    Canvas(
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(104.dp)
                            .clip(RoundedCornerShape(10.dp))
                            .background(MagflowColors.SurfaceBg)
                    ) {
                        drawLine(
                            color = MagflowColors.Border,
                            start = Offset(size.width * 0.56f, 0f),
                            end = Offset(size.width * 0.56f, size.height),
                            strokeWidth = 2f,
                        )
                        val pts = listOf(
                            0.18f to 0.35f, 0.28f to 0.62f, 0.36f to 0.42f, 0.45f to 0.55f,
                            0.68f to 0.32f, 0.78f to 0.45f, 0.84f to 0.70f,
                        )
                        pts.forEach { (rx, ry) ->
                            drawCircle(
                                color = MagflowColors.Accent,
                                radius = 7f,
                                center = Offset(size.width * rx, size.height * ry),
                            )
                        }
                    }
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Text("Switchyard · Ruang kontrol · Pos K3", fontSize = 12.sp, color = MagflowColors.TextMuted)
                        Text(
                            text = "Buka absen →",
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Medium,
                            color = MagflowColors.Accent,
                            modifier = Modifier.clickable { onNavigate("absen") },
                        )
                    }
                }
            }

            // Perlu kamu kerjakan
            Text("Perlu kamu kerjakan", fontSize = 15.sp, fontWeight = FontWeight.SemiBold, color = MagflowColors.TextPrimary)
            Surface(
                shape = RoundedCornerShape(12.dp),
                color = Color.White,
                border = BorderStroke(1.dp, MagflowColors.Border),
                modifier = Modifier.fillMaxWidth(),
            ) {
                Column {
                    TaskRow("Laporan harian", "Batas kirim hari ini 18.00 WIB") { onNavigate("laporan") }
                    HorizontalDivider(color = MagflowColors.Border)
                    TaskRow("Form uji rasio VT & serah terima", "Catat pengukuran & cetak PDF QR") { onNavigate("uji") }
                    HorizontalDivider(color = MagflowColors.Border)
                    TaskRow("Kartu identitas QR & slip gaji", "Lihat sertifikat AK3 & rekap bulan ini") { onNavigate("akun") }
                }
            }

            // Ringkasan bulanan sesuai hal-02
            Surface(
                shape = RoundedCornerShape(14.dp),
                color = Color.White,
                border = BorderStroke(1.dp, MagflowColors.Border),
                modifier = Modifier.fillMaxWidth(),
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth().padding(16.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                ) {
                    StatCell("${profile.hariMasukBulanIni}", "hari masuk")
                    StatCell("${profile.jamLemburBulanIni} jam", "lembur")
                    StatCell("${profile.sisaCuti} hari", "sisa cuti")
                }
            }
        }
    }
}

@Composable
private fun QuickShortcutCard(
    label: String,
    icon: ImageVector,
    modifier: Modifier = Modifier,
    onClick: () -> Unit,
) {
    Surface(
        shape = RoundedCornerShape(12.dp),
        color = Color.White,
        border = BorderStroke(1.dp, MagflowColors.Border),
        modifier = modifier.clickable { onClick() },
    ) {
        Column(
            modifier = Modifier.padding(vertical = 12.dp, horizontal = 6.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(6.dp),
        ) {
            Icon(imageVector = icon, contentDescription = label, tint = MagflowColors.Accent, modifier = Modifier.size(20.dp))
            Text(label, fontSize = 12.sp, fontWeight = FontWeight.Medium, color = MagflowColors.TextPrimary)
        }
    }
}

@Composable
private fun TaskRow(title: String, sub: String, onClick: () -> Unit) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clickable { onClick() }
            .padding(horizontal = 14.dp, vertical = 13.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Column(modifier = Modifier.weight(1f)) {
            Text(title, fontSize = 14.sp, fontWeight = FontWeight.Medium, color = MagflowColors.TextPrimary)
            Text(sub, fontSize = 12.sp, color = MagflowColors.TextMuted)
        }
        Icon(
            imageVector = Icons.AutoMirrored.Outlined.KeyboardArrowRight,
            contentDescription = null,
            tint = MagflowColors.TextMuted,
        )
    }
}

@Composable
private fun StatCell(value: String, label: String) {
    Column {
        Text(value, fontSize = 20.sp, fontWeight = FontWeight.SemiBold, color = MagflowColors.TextPrimary)
        Text(label, fontSize = 12.sp, color = MagflowColors.TextMuted)
    }
}
