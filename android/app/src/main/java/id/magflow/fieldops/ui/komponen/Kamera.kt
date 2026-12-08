package id.magflow.fieldops.ui.komponen

import android.Manifest
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.provider.Settings
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.camera.core.CameraSelector
import androidx.camera.core.ExperimentalGetImage
import androidx.camera.core.ImageAnalysis
import androidx.camera.core.ImageCapture
import androidx.camera.core.ImageCaptureException
import androidx.camera.core.ImageProxy
import androidx.camera.core.Preview
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.camera.view.PreviewView
import androidx.compose.foundation.Canvas
import androidx.compose.material.icons.outlined.PhotoCamera
import androidx.compose.ui.draw.drawBehind
import androidx.compose.animation.togetherWith
import androidx.compose.animation.core.animateFloat
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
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
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.BlendMode
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.CompositingStrategy
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.platform.LocalContext
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.core.content.ContextCompat
import com.google.mlkit.vision.barcode.BarcodeScannerOptions
import com.google.mlkit.vision.barcode.BarcodeScanning
import com.google.mlkit.vision.barcode.common.Barcode
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.face.Face
import id.magflow.fieldops.ui.tema.Warna
import id.magflow.fieldops.util.Wajah
import java.io.File
import java.util.concurrent.Executors

fun punyaIzin(context: Context, izin: String) = ContextCompat.checkSelfPermission(context, izin) == PackageManager.PERMISSION_GRANTED

/** Tampilkan isi bila izin sudah diberikan; bila belum, jelaskan alasannya dan minta izin. */
@Composable
fun DenganIzin(izin: List<String>, judul: String, alasan: String, onBatal: () -> Unit, isi: @Composable () -> Unit) {
    val ctx = LocalContext.current
    var diberi by remember { mutableStateOf(izin.all { punyaIzin(ctx, it) }) }
    var ditolak by remember { mutableStateOf(false) }
    val minta = rememberLauncherForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) { h ->
        diberi = izin.all { h[it] == true || punyaIzin(ctx, it) }
        ditolak = !diberi
    }
    LaunchedEffect(Unit) { if (!diberi) minta.launch(izin.toTypedArray()) }
    if (diberi) {
        isi()
        return
    }
    LayarGulir(judul, kembali = onBatal) {
        Pesan(alasan, if (ditolak) Nada.WASPADA else Nada.INFO, judul = if (ditolak) "Izin belum diberikan" else null)
        TombolUtama("Izinkan", onClick = { minta.launch(izin.toTypedArray()) })
        if (ditolak) {
            TombolKedua("Buka pengaturan aplikasi", onClick = {
                ctx.startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", ctx.packageName, null)))
            })
        }
    }
}

@Composable
private fun PratinjauKamera(
    depan: Boolean,
    capture: ImageCapture?,
    analisis: ImageAnalysis.Analyzer?,
    modifier: Modifier = Modifier,
) {
    val ctx = LocalContext.current
    val pemilik = LocalLifecycleOwner.current
    val pelaksana = remember { Executors.newSingleThreadExecutor() }
    val pratinjau = remember { PreviewView(ctx).apply { scaleType = PreviewView.ScaleType.FILL_CENTER } }
    DisposableEffect(depan) {
        val masa = ProcessCameraProvider.getInstance(ctx)
        masa.addListener({
            val penyedia = masa.get()
            val preview = Preview.Builder().build().also { it.surfaceProvider = pratinjau.surfaceProvider }
            val kasus = buildList {
                add(preview)
                capture?.let { add(it) }
                analisis?.let { a ->
                    add(ImageAnalysis.Builder().setBackpressureStrategy(ImageAnalysis.STRATEGY_KEEP_ONLY_LATEST).build().also { it.setAnalyzer(pelaksana, a) })
                }
            }
            val pilih = if (depan) CameraSelector.DEFAULT_FRONT_CAMERA else CameraSelector.DEFAULT_BACK_CAMERA
            runCatching {
                penyedia.unbindAll()
                penyedia.bindToLifecycle(pemilik, pilih, *kasus.toTypedArray())
            }
        }, ContextCompat.getMainExecutor(ctx))
        onDispose {
            runCatching { masa.get().unbindAll() }
        }
    }
    DisposableEffect(Unit) { onDispose { pelaksana.shutdown() } }
    AndroidView({ pratinjau }, modifier)
}

@Composable
private fun TutupKamera(onBatal: () -> Unit, modifier: Modifier) {
    IconButton(onClick = onBatal, modifier = modifier.size(48.dp).clip(CircleShape).background(Color.Black.copy(alpha = 0.45f))) {
        Icon(Icons.Outlined.Close, contentDescription = "Tutup kamera", tint = Color.White)
    }
}

/** Kamera foto layar penuh. File mentah dikembalikan; pengolahan (watermark/kompres) oleh pemanggil. */
@Composable
fun KameraFoto(petunjuk: String, onAmbil: (File) -> Unit, onBatal: () -> Unit, depan: Boolean = false) {
    BackHandler(onBack = onBatal)
    DenganIzin(listOf(Manifest.permission.CAMERA), "Kamera", "Kamera dipakai untuk foto bukti pekerjaan. Foto diberi cap waktu dan lokasi.", onBatal) {
        val ctx = LocalContext.current
        val capture = remember { ImageCapture.Builder().setCaptureMode(ImageCapture.CAPTURE_MODE_MINIMIZE_LATENCY).build() }
        var memotret by remember { mutableStateOf(false) }
        var galat by remember { mutableStateOf<String?>(null) }
        Box(Modifier.fillMaxSize().background(Color.Black)) {
            PratinjauKamera(depan, capture, null, Modifier.fillMaxSize())
            TutupKamera(onBatal, Modifier.statusBarsPadding().padding(12.dp).align(Alignment.TopStart))
            Column(
                Modifier.align(Alignment.BottomCenter).fillMaxWidth().background(Color.Black.copy(alpha = 0.5f)).navigationBarsPadding().padding(20.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(16.dp),
            ) {
                Text(galat ?: petunjuk, color = if (galat != null) Color(0xFFFFB4A9) else Color.White, style = MaterialTheme.typography.bodyMedium)
                Box(
                    Modifier.size(76.dp).clip(CircleShape).border(4.dp, Color.White, CircleShape).padding(6.dp).clip(CircleShape)
                        .background(if (memotret) Color.White.copy(alpha = 0.4f) else Color.White)
                        .semantics { contentDescription = "Ambil foto" }
                        .clickable(enabled = !memotret) {
                            memotret = true
                            val f = File(ctx.cacheDir, "mentah_${System.currentTimeMillis()}.jpg")
                            capture.takePicture(
                                ImageCapture.OutputFileOptions.Builder(f).build(),
                                ContextCompat.getMainExecutor(ctx),
                                object : ImageCapture.OnImageSavedCallback {
                                    override fun onImageSaved(o: ImageCapture.OutputFileResults) { memotret = false; onAmbil(f) }
                                    override fun onError(e: ImageCaptureException) { memotret = false; galat = "Foto gagal diambil. Coba lagi." }
                                },
                            )
                        },
                    contentAlignment = Alignment.Center,
                ) { if (memotret) CircularProgressIndicator(Modifier.size(28.dp), color = Warna.Navy, strokeWidth = 3.dp) }
            }
        }
    }
}

/** Pemindai QR (kode alat, kartu karyawan). */
@Composable
fun PindaiQr(petunjuk: String, onHasil: (String) -> Unit, onBatal: () -> Unit) {
    BackHandler(onBack = onBatal)
    DenganIzin(listOf(Manifest.permission.CAMERA), "Pindai QR", "Kamera dipakai untuk membaca QR pada alat dan dokumen.", onBatal) {
        val hasilTerbaru by rememberUpdatedState(onHasil)
        var selesai by remember { mutableStateOf(false) }
        val pemindai = remember { BarcodeScanning.getClient(BarcodeScannerOptions.Builder().setBarcodeFormats(Barcode.FORMAT_QR_CODE).build()) }
        DisposableEffect(Unit) { onDispose { pemindai.close() } }
        val analis = remember {
            @androidx.annotation.OptIn(ExperimentalGetImage::class)
            object : ImageAnalysis.Analyzer {
                override fun analyze(p: ImageProxy) {
                    val img = p.image
                    if (img == null || selesai) { p.close(); return }
                    pemindai.process(InputImage.fromMediaImage(img, p.imageInfo.rotationDegrees))
                        .addOnSuccessListener { kode ->
                            kode.firstOrNull()?.rawValue?.let { if (!selesai) { selesai = true; hasilTerbaru(it) } }
                        }
                        .addOnCompleteListener { p.close() }
                }
            }
        }
        Box(Modifier.fillMaxSize().background(Color.Black)) {
            PratinjauKamera(false, null, analis, Modifier.fillMaxSize())
            Canvas(Modifier.fillMaxSize().graphicsLayer { compositingStrategy = CompositingStrategy.Offscreen }) {
                drawRect(Color.Black.copy(alpha = 0.55f))
                val s = size.minDimension * 0.66f
                val tl = Offset((size.width - s) / 2, (size.height - s) / 2.4f)
                drawRoundRect(Color.Transparent, tl, Size(s, s), androidx.compose.ui.geometry.CornerRadius(24f), blendMode = BlendMode.Clear)
                drawRoundRect(Color.White, tl, Size(s, s), androidx.compose.ui.geometry.CornerRadius(24f), style = Stroke(3.dp.toPx()))
            }
            TutupKamera(onBatal, Modifier.statusBarsPadding().padding(12.dp).align(Alignment.TopStart))
            Text(
                petunjuk, color = Color.White, style = MaterialTheme.typography.bodyLarge,
                modifier = Modifier.align(Alignment.BottomCenter).navigationBarsPadding().padding(32.dp),
            )
        }
    }
}

/** Data satu bingkai wajah yang lolos syarat. */
class BingkaiWajah(val face: Face, val vektor: FloatArray)

/**
 * Pemindai wajah kamera depan. `nilai` dipanggil untuk setiap bingkai berisi tepat satu wajah;
 * kembalikan teks petunjuk untuk ditampilkan. Bingkai dengan lebih dari satu wajah ditolak.
 */
@Composable
fun PindaiWajah(judul: String, petunjukAwal: String, onBatal: () -> Unit, nilai: (BingkaiWajah) -> String?) {
    BackHandler(onBack = onBatal)
    DenganIzin(listOf(Manifest.permission.CAMERA), judul, "Kamera depan dipakai untuk mencocokkan wajah. Foto wajah tidak disimpan; hanya ciri angka yang dienkripsi.", onBatal) {
        var petunjuk by remember { mutableStateOf(petunjukAwal) }
        val nilaiTerbaru by rememberUpdatedState(nilai)
        val detektor = remember { Wajah.detektor() }
        DisposableEffect(Unit) { onDispose { detektor.close() } }
        val analis = remember {
            @androidx.annotation.OptIn(ExperimentalGetImage::class)
            object : ImageAnalysis.Analyzer {
                override fun analyze(p: ImageProxy) {
                    val img = p.image ?: run { p.close(); return }
                    detektor.process(InputImage.fromMediaImage(img, p.imageInfo.rotationDegrees))
                        .addOnSuccessListener { wajah ->
                            petunjuk = when {
                                wajah.isEmpty() -> "Arahkan wajah ke dalam bingkai"
                                wajah.size > 1 -> "Hanya satu wajah di depan kamera"
                                else -> {
                                    val v = Wajah.vektor(wajah[0])
                                    if (v == null) "Dekatkan wajah dan pastikan cahaya cukup" else nilaiTerbaru(BingkaiWajah(wajah[0], v)) ?: petunjuk
                                }
                            }
                        }
                        .addOnCompleteListener { p.close() }
                }
            }
        }
        Box(Modifier.fillMaxSize().background(Color.Black)) {
            PratinjauKamera(true, null, analis, Modifier.fillMaxSize())
            val dikurangi = id.magflow.fieldops.ui.tema.LocalGerakDikurangi.current
            val tr = androidx.compose.animation.core.rememberInfiniteTransition(label = "pindai")
            val garis by tr.animateFloat(0.15f, 0.85f, androidx.compose.animation.core.infiniteRepeatable(androidx.compose.animation.core.tween(1500, easing = id.magflow.fieldops.ui.tema.Gerak.Standar), androidx.compose.animation.core.RepeatMode.Reverse), label = "garis")
            val putar by tr.animateFloat(0f, 360f, androidx.compose.animation.core.infiniteRepeatable(androidx.compose.animation.core.tween(2200, easing = androidx.compose.animation.core.LinearEasing)), label = "busur")
            Canvas(Modifier.fillMaxSize().graphicsLayer { compositingStrategy = CompositingStrategy.Offscreen }) {
                drawRect(id.magflow.fieldops.ui.tema.Warna.Navy.copy(alpha = 0.86f))
                val w = size.width * 0.62f
                val h = w * 1.3f
                val tl = Offset((size.width - w) / 2, size.height * 0.18f)
                drawOval(Color.Transparent, tl, Size(w, h), blendMode = BlendMode.Clear)
                drawOval(Color.White.copy(alpha = 0.25f), tl, Size(w, h), style = Stroke(2.dp.toPx()))
                // Busur putih berputar mengelilingi bingkai: tanda kamera sedang mencocokkan.
                drawArc(Color.White, if (dikurangi) -90f else putar, 250f, false, tl, Size(w, h), style = Stroke(3.dp.toPx(), cap = androidx.compose.ui.graphics.StrokeCap.Round))
                if (!dikurangi) {
                    val y = tl.y + h * garis
                    val setengah = (w / 2f) * kotlin.math.sqrt((1f - ((y - (tl.y + h / 2f)) / (h / 2f)).let { it * it }).coerceAtLeast(0f))
                    drawLine(Color.White.copy(alpha = 0.7f), Offset(size.width / 2f - setengah * 0.85f, y), Offset(size.width / 2f + setengah * 0.85f, y), 1.5.dp.toPx())
                }
            }
            TutupKamera(onBatal, Modifier.statusBarsPadding().padding(12.dp).align(Alignment.TopStart))
            Column(
                Modifier.align(Alignment.BottomCenter).fillMaxWidth().navigationBarsPadding().padding(start = 24.dp, end = 24.dp, bottom = 72.dp),
                verticalArrangement = Arrangement.spacedBy(6.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                Text(judul, color = Color.White, style = MaterialTheme.typography.titleLarge, textAlign = androidx.compose.ui.text.style.TextAlign.Center)
                androidx.compose.animation.AnimatedContent(petunjuk, transitionSpec = {
                    androidx.compose.animation.fadeIn(androidx.compose.animation.core.tween(200)) togetherWith androidx.compose.animation.fadeOut(androidx.compose.animation.core.tween(120))
                }, label = "petunjuk") { t ->
                    Text(t, color = Color.White.copy(alpha = 0.85f), style = MaterialTheme.typography.bodyMedium, textAlign = androidx.compose.ui.text.style.TextAlign.Center, modifier = Modifier.semantics { liveRegion = LiveRegionMode.Polite })
                }
            }
        }
    }
}

/** Deretan pratinjau foto kecil dengan tombol tambah. */
@Composable
fun DeretFoto(
    label: String,
    foto: List<File>,
    maks: Int,
    onTambah: () -> Unit,
    onHapus: (File) -> Unit,
    wajib: Boolean = true,
) {
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text(label, style = MaterialTheme.typography.titleSmall, color = Warna.TeksRedup, modifier = Modifier.weight(1f))
            Text("${foto.size}/$maks" + if (wajib && foto.isEmpty()) " · wajib" else "", style = MaterialTheme.typography.labelSmall, color = if (wajib && foto.isEmpty()) Warna.Waspada else Warna.TeksSamar)
        }
        Row(Modifier.horizontalScroll(androidx.compose.foundation.rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            foto.forEach { f ->
                // Foto baru masuk dengan sedikit pantulan.
                val skala = remember(f.absolutePath) { androidx.compose.animation.core.Animatable(0.6f) }
                androidx.compose.runtime.LaunchedEffect(f.absolutePath) { skala.animateTo(1f, id.magflow.fieldops.ui.tema.Gerak.pegasLentur()) }
                Box(Modifier.graphicsLayer { scaleX = skala.value; scaleY = skala.value; alpha = ((skala.value - 0.6f) / 0.4f).coerceIn(0f, 1f) }) {
                    GambarBerkas(f, onHapus = { onHapus(f) })
                }
            }
            if (foto.size < maks) {
                Column(
                    Modifier.size(84.dp).clip(SudutTombol).background(Warna.BiruMuda.copy(alpha = 0.6f))
                        .drawBehind {
                            drawRoundRect(
                                Warna.Biru, style = Stroke(1.5.dp.toPx(), pathEffect = androidx.compose.ui.graphics.PathEffect.dashPathEffect(floatArrayOf(8f, 6f))),
                                cornerRadius = androidx.compose.ui.geometry.CornerRadius(10.dp.toPx()),
                            )
                        }
                        .clickable(onClick = onTambah).semantics { contentDescription = "Tambah foto $label" },
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.Center,
                ) {
                    Icon(Icons.Outlined.PhotoCamera, null, tint = Warna.Biru, modifier = Modifier.size(20.dp))
                    Text(label, style = MaterialTheme.typography.labelSmall, color = Warna.Biru)
                }
            }
        }
    }
}

@Composable
fun GambarBerkas(f: File, onHapus: (() -> Unit)? = null, ukuran: androidx.compose.ui.unit.Dp = 84.dp) {
    val bmp = remember(f.absolutePath) {
        runCatching {
            val o = android.graphics.BitmapFactory.Options().apply { inSampleSize = 4 }
            android.graphics.BitmapFactory.decodeFile(f.absolutePath, o)?.asImageBitmap()
        }.getOrNull()
    }
    Box(Modifier.size(ukuran).clip(SudutTombol).background(Warna.Latar)) {
        if (bmp != null) {
            androidx.compose.foundation.Image(bmp, contentDescription = "Foto terlampir", contentScale = androidx.compose.ui.layout.ContentScale.Crop, modifier = Modifier.fillMaxSize())
        }
        if (onHapus != null) {
            IconButton(onClick = onHapus, modifier = Modifier.align(Alignment.TopEnd).size(32.dp)) {
                Box(Modifier.size(22.dp).clip(CircleShape).background(Color.Black.copy(alpha = 0.6f)), contentAlignment = Alignment.Center) {
                    Icon(Icons.Outlined.Close, contentDescription = "Hapus foto", tint = Color.White, modifier = Modifier.size(14.dp))
                }
            }
        }
    }
}
