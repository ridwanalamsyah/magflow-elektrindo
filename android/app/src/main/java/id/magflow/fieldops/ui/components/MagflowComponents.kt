package id.magflow.fieldops.ui.components

import android.graphics.Bitmap
import android.os.Build
import android.os.VibrationEffect
import android.os.Vibrator
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.gestures.detectDragGestures
import androidx.compose.foundation.gestures.detectHorizontalDragGestures
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ArrowBack
import androidx.compose.material.icons.outlined.Check
import androidx.compose.material.icons.outlined.Description
import androidx.compose.material.icons.outlined.HealthAndSafety
import androidx.compose.material.icons.outlined.Home
import androidx.compose.material.icons.outlined.Menu
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import id.magflow.fieldops.ui.theme.MagflowColors
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlin.math.roundToInt

/**
 * Logo garis miring 31 derajat khas PT. Magflow Elektrindo Persada (biru #15499A + aksen merah resmi logo).
 */
@Composable
fun MagflowBrandMark(modifier: Modifier = Modifier.size(width = 36.dp, height = 24.dp)) {
    Canvas(modifier = modifier) {
        val w = size.width
        val h = size.height
        val skew = w * 0.18f
        val barW = w * 0.13f
        val blue = Color(0xFF15499A)
        val red = Color(0xFFC0152A)

        // 3 batang biru miring 31 derajat
        for (i in 0..2) {
            val x0 = w * (0.04f + i * 0.17f)
            val p = Path().apply {
                moveTo(x0 + skew, 0f)
                lineTo(x0 + skew + barW, 0f)
                lineTo(x0 + barW, h)
                lineTo(x0, h)
                close()
            }
            drawPath(p, color = blue)
        }
        // 3 gelombang merah di kanan
        for (j in 0..2) {
            val y = h * (0.16f + j * 0.28f)
            drawLine(
                color = red,
                start = Offset(w * 0.64f, y),
                end = Offset(w * 0.96f, y),
                strokeWidth = h * 0.14f,
                cap = StrokeCap.Round,
            )
        }
    }
}

/**
 * Tombol tahan (PRD: absen, SOS, dan lapor siap energize harus ditahan, bukan diketuk).
 */
@Composable
fun HoldConfirmButton(
    label: String,
    holdDurationMs: Long = 1200L,
    enabled: Boolean = true,
    containerColor: Color = MagflowColors.Accent,
    onConfirmed: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val context = LocalContext.current
    var holding by remember { mutableStateOf(false) }
    var progress by remember { mutableFloatStateOf(0f) }

    LaunchedEffect(holding, enabled) {
        if (!holding || !enabled) {
            progress = 0f
            return@LaunchedEffect
        }
        val steps = 40
        val stepDelay = holdDurationMs / steps
        for (i in 1..steps) {
            if (!holding) break
            progress = i / steps.toFloat()
            delay(stepDelay)
        }
        if (holding && progress >= 1f) {
            @Suppress("DEPRECATION")
            val vib = context.getSystemService(Vibrator::class.java)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                vib?.vibrate(VibrationEffect.createOneShot(70, VibrationEffect.DEFAULT_AMPLITUDE))
            } else {
                @Suppress("DEPRECATION")
                vib?.vibrate(70)
            }
            holding = false
            progress = 0f
            onConfirmed()
        }
    }

    val bg = if (enabled) containerColor else Color(0xFFD4D4D8)
    Box(
        modifier = modifier
            .fillMaxWidth()
            .height(50.dp)
            .clip(RoundedCornerShape(10.dp))
            .background(bg)
            .pointerInput(enabled) {
                if (!enabled) return@pointerInput
                detectTapGestures(
                    onPress = {
                        holding = true
                        tryAwaitRelease()
                        holding = false
                    }
                )
            },
        contentAlignment = Alignment.Center,
    ) {
        if (progress > 0f) {
            Box(
                modifier = Modifier
                    .fillMaxWidth(progress)
                    .height(50.dp)
                    .align(Alignment.CenterStart)
                    .background(Color.White.copy(alpha = 0.24f))
            )
        }
        Text(
            text = if (holding) "Tahan terus... ${(progress * 100).roundToInt()}%" else label,
            color = Color.White,
            fontSize = 15.sp,
            fontWeight = FontWeight.Medium,
        )
    }
}

/**
 * Layar sukses sesuai PRD:
 * Pita biru gelap (#0E1A33) dengan garis miring 31 derajat bergelombang lalu tanda centang.
 */
@Composable
fun MagflowSuccessOverlay(
    title: String,
    subtitle: String,
    detailTitle: String,
    detailSub: String,
    statusLabel: String,
    isOffline: Boolean = false,
    onDone: () -> Unit,
) {
    val wave = remember { Animatable(0f) }
    LaunchedEffect(Unit) {
        wave.animateTo(1f, animationSpec = tween(750, easing = LinearEasing))
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(MagflowColors.SurfaceBg)
    ) {
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .height(250.dp)
                .background(MagflowColors.Navy),
            contentAlignment = Alignment.Center,
        ) {
            Canvas(modifier = Modifier.fillMaxSize()) {
                val shift = size.width * (1f - wave.value) * 0.25f
                val stripeColor = Color.White.copy(alpha = 0.08f * wave.value)
                for (i in 0..3) {
                    val x = size.width * (0.12f + i * 0.22f) - shift
                    val p = Path().apply {
                        moveTo(x + 60f, 0f)
                        lineTo(x + 100f, 0f)
                        lineTo(x + 20f, size.height)
                        lineTo(x - 20f, size.height)
                        close()
                    }
                    drawPath(p, color = stripeColor)
                }
            }
            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                Box(
                    modifier = Modifier
                        .size(64.dp)
                        .clip(CircleShape)
                        .background(Color.White.copy(alpha = 0.16f)),
                    contentAlignment = Alignment.Center,
                ) {
                    Icon(
                        imageVector = Icons.Outlined.Check,
                        contentDescription = "Berhasil",
                        tint = Color.White,
                        modifier = Modifier.size(34.dp),
                    )
                }
                Spacer(Modifier.height(14.dp))
                Text(
                    text = title,
                    color = Color.White,
                    fontSize = 22.sp,
                    fontWeight = FontWeight.SemiBold,
                )
            }
        }

        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(20.dp),
            verticalArrangement = Arrangement.SpaceBetween,
        ) {
            Column(verticalArrangement = Arrangement.spacedBy(14.dp)) {
                Text(
                    text = subtitle,
                    color = MagflowColors.TextSecondary,
                    fontSize = 15.sp,
                    lineHeight = 22.sp,
                )
                Surface(
                    shape = RoundedCornerShape(14.dp),
                    color = Color.White,
                    border = BorderStroke(1.dp, MagflowColors.Border),
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Text(detailTitle, fontWeight = FontWeight.SemiBold, fontSize = 15.sp, color = MagflowColors.TextPrimary)
                        Text(detailSub, fontSize = 13.sp, color = MagflowColors.TextSecondary)
                        Text(
                            text = statusLabel,
                            fontSize = 13.sp,
                            fontWeight = FontWeight.Medium,
                            color = if (isOffline) MagflowColors.StatusWarn else MagflowColors.StatusGood,
                        )
                    }
                }
            }

            Button(
                onClick = onDone,
                modifier = Modifier
                    .fillMaxWidth()
                    .height(48.dp),
                shape = RoundedCornerShape(10.dp),
                colors = ButtonDefaults.buttonColors(containerColor = MagflowColors.Accent),
            ) {
                Text("Kembali ke beranda", fontSize = 15.sp, fontWeight = FontWeight.Medium)
            }
        }
    }
}

/**
 * Kartu persetujuan geser (PRD: geser kanan = setuju, geser kiri = tolak).
 */
@Composable
fun SwipeApproveCard(
    title: String,
    requester: String,
    detail: String,
    timeLabel: String,
    onApprove: () -> Unit,
    onReject: () -> Unit,
) {
    var offsetX by remember { mutableFloatStateOf(0f) }
    val scope = rememberCoroutineScope()

    Box(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(14.dp))
            .background(
                when {
                    offsetX > 30f -> MagflowColors.StatusGoodBg
                    offsetX < -30f -> MagflowColors.StatusDangerBg
                    else -> MagflowColors.SurfaceBg
                }
            )
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 20.dp, vertical = 22.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text("Setujui →", color = MagflowColors.StatusGood, fontWeight = FontWeight.SemiBold, fontSize = 13.sp)
            Text("← Tolak", color = MagflowColors.StatusDanger, fontWeight = FontWeight.SemiBold, fontSize = 13.sp)
        }

        Surface(
            shape = RoundedCornerShape(14.dp),
            color = Color.White,
            border = BorderStroke(1.dp, MagflowColors.Border),
            modifier = Modifier
                .fillMaxWidth()
                .offset { IntOffset(offsetX.roundToInt(), 0) }
                .pointerInput(Unit) {
                    detectHorizontalDragGestures(
                        onHorizontalDrag = { _, dragAmount ->
                            offsetX = (offsetX + dragAmount).coerceIn(-240f, 240f)
                        },
                        onDragEnd = {
                            scope.launch {
                                when {
                                    offsetX > 130f -> onApprove()
                                    offsetX < -130f -> onReject()
                                }
                                offsetX = 0f
                            }
                        },
                        onDragCancel = { offsetX = 0f },
                    )
                },
        ) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                ) {
                    Text(title, fontSize = 15.sp, fontWeight = FontWeight.SemiBold, color = MagflowColors.TextPrimary)
                    Text(timeLabel, fontSize = 12.sp, color = MagflowColors.TextMuted)
                }
                Text(requester, fontSize = 13.sp, fontWeight = FontWeight.Medium, color = MagflowColors.Accent)
                Text(detail, fontSize = 13.sp, color = MagflowColors.TextSecondary)
                Text("Geser kanan untuk setuju, kiri untuk tolak", fontSize = 11.sp, color = MagflowColors.TextMuted)
            }
        }
    }
}

/**
 * Kanvas tanda tangan sentuh untuk BAST dan timesheet klien.
 */
@Composable
fun SignaturePadCanvas(
    modifier: Modifier = Modifier,
    onSignedChange: (Boolean) -> Unit,
) {
    val strokes = remember { mutableStateListOf<List<Offset>>() }
    var currentStroke by remember { mutableStateOf<List<Offset>>(emptyList()) }

    Column(modifier = modifier) {
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .height(170.dp)
                .clip(RoundedCornerShape(12.dp))
                .background(Color.White)
                .border(1.dp, MagflowColors.Border, RoundedCornerShape(12.dp))
                .pointerInput(Unit) {
                    detectDragGestures(
                        onDragStart = { offset ->
                            currentStroke = listOf(offset)
                        },
                        onDrag = { change, _ ->
                            currentStroke = currentStroke + change.position
                        },
                        onDragEnd = {
                            if (currentStroke.isNotEmpty()) {
                                strokes.add(currentStroke)
                                currentStroke = emptyList()
                                onSignedChange(true)
                            }
                        },
                    )
                }
        ) {
            if (strokes.isEmpty() && currentStroke.isEmpty()) {
                Text(
                    text = "Tanda tangan di sini",
                    color = MagflowColors.TextMuted,
                    fontSize = 13.sp,
                    modifier = Modifier.align(Alignment.Center),
                )
            }
            Canvas(modifier = Modifier.fillMaxSize()) {
                val all = strokes + listOf(currentStroke)
                for (pts in all) {
                    if (pts.size > 1) {
                        val path = Path().apply {
                            moveTo(pts.first().x, pts.first().y)
                            for (i in 1 until pts.size) {
                                lineTo(pts[i].x, pts[i].y)
                            }
                        }
                        drawPath(
                            path = path,
                            color = MagflowColors.TextPrimary,
                            style = Stroke(width = 4f, cap = StrokeCap.Round),
                        )
                    }
                }
            }
        }
        Spacer(Modifier.height(6.dp))
        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.End) {
            Text(
                text = "Hapus tanda tangan",
                color = MagflowColors.Accent,
                fontSize = 13.sp,
                fontWeight = FontWeight.Medium,
                modifier = Modifier
                    .clip(RoundedCornerShape(6.dp))
                    .pointerInput(Unit) {
                        detectTapGestures {
                            strokes.clear()
                            currentStroke = emptyList()
                            onSignedChange(false)
                        }
                    }
                    .padding(horizontal = 8.dp, vertical = 4.dp),
            )
        }
    }
}

@Composable
fun SubScreenTopBar(
    title: String,
    rightText: String? = null,
    onBack: () -> Unit,
) {
    Surface(
        color = Color.White,
        border = BorderStroke(1.dp, MagflowColors.Border),
        modifier = Modifier.fillMaxWidth(),
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .height(54.dp)
                .padding(horizontal = 6.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween,
        ) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                IconButton(onClick = onBack, modifier = Modifier.size(44.dp)) {
                    Icon(
                        imageVector = Icons.AutoMirrored.Outlined.ArrowBack,
                        contentDescription = "Kembali",
                        tint = MagflowColors.TextMuted,
                    )
                }
                Text(
                    text = title,
                    fontSize = 16.sp,
                    fontWeight = FontWeight.SemiBold,
                    color = MagflowColors.TextPrimary,
                )
            }
            if (!rightText.isNullOrBlank()) {
                Text(
                    text = rightText,
                    fontSize = 13.sp,
                    color = MagflowColors.TextMuted,
                    modifier = Modifier.padding(end = 12.dp),
                )
            }
        }
    }
}

@Composable
fun MagflowBottomNav(
    currentRoute: String,
    onNavigate: (String) -> Unit,
) {
    val items = listOf(
        Triple("beranda", "Beranda", Icons.Outlined.Home),
        Triple("laporan", "Laporan", Icons.Outlined.Description),
        Triple("k3", "K3", Icons.Outlined.HealthAndSafety),
        Triple("lainnya", "Lainnya", Icons.Outlined.Menu),
    )

    Surface(
        color = Color.White,
        border = BorderStroke(1.dp, MagflowColors.Border),
        modifier = Modifier.fillMaxWidth(),
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .height(64.dp),
            horizontalArrangement = Arrangement.SpaceAround,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            items.forEach { (route, label, icon) ->
                val active = currentRoute == route
                val color = if (active) MagflowColors.Accent else MagflowColors.TextMuted
                Column(
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.Center,
                    modifier = Modifier
                        .weight(1f)
                        .height(56.dp)
                        .pointerInput(route) {
                            detectTapGestures { onNavigate(route) }
                        },
                ) {
                    Icon(imageVector = icon, contentDescription = label, tint = color, modifier = Modifier.size(22.dp))
                    Spacer(Modifier.height(2.dp))
                    Text(
                        text = label,
                        fontSize = 12.sp,
                        fontWeight = if (active) FontWeight.SemiBold else FontWeight.Normal,
                        color = color,
                    )
                }
            }
        }
    }
}
