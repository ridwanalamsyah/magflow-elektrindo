package id.magflow.fieldops.ui.komponen



import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.material.icons.outlined.CalendarMonth
import androidx.compose.material.icons.outlined.Check
import androidx.compose.material.icons.outlined.ChevronRight
import androidx.compose.material.icons.outlined.Schedule
import androidx.compose.material3.TextField
import androidx.compose.material3.TextFieldDefaults
import androidx.compose.ui.graphics.lerp
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.foundation.BorderStroke
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.SizeTransform
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.animateContentSize
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.animateDpAsState
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsDraggedAsState
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.runtime.derivedStateOf
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.runtime.remember
import androidx.compose.ui.composed
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.text.style.TextAlign
import id.magflow.fieldops.ui.tema.Gerak
import id.magflow.fieldops.ui.tema.LocalGerakDikurangi
import id.magflow.fieldops.ui.tema.LocalMulaiLayar
import id.magflow.fieldops.ui.tema.TeksGulir
import id.magflow.fieldops.ui.tema.efekTekan
import id.magflow.fieldops.ui.tema.isiBerjalan
import id.magflow.fieldops.ui.tema.muncul
import id.magflow.fieldops.ui.tema.rememberMulaiLayar
import kotlin.math.roundToInt
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyListScope
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ArrowBack
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.CloudDone
import androidx.compose.material.icons.outlined.CloudUpload
import androidx.compose.material.icons.outlined.ErrorOutline
import androidx.compose.material.icons.outlined.Info
import androidx.compose.material.icons.outlined.PhoneAndroid
import androidx.compose.material.icons.outlined.WarningAmber
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Checkbox
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import id.magflow.fieldops.ui.tema.LocalModeLapangan
import id.magflow.fieldops.ui.tema.Warna

val SudutKartu = RoundedCornerShape(16.dp)
val SudutTombol = RoundedCornerShape(12.dp)

@Composable
fun tinggiTombol(): Dp = if (LocalModeLapangan.current) 60.dp else 52.dp

/** Jarak tepi kiri-kanan semua layar. */
val TEPI = 20.dp

/**
 * Kerangka satu layar: panah kembali di atas, judul besar rata kiri di awal isi, daftar tanpa kotak.
 * Saat digulir, judul kecil muncul di bilah atas bersama garis tipis.
 */
@Composable
fun Layar(
    judul: String,
    kembali: (() -> Unit)?,
    subjudul: String? = null,
    aksi: @Composable RowScope.() -> Unit = {},
    bawah: (@Composable ColumnScope.() -> Unit)? = null,
    isi: LazyListScope.() -> Unit,
) {
    val mulai = rememberMulaiLayar()
    val daftar = rememberLazyListState()
    val ambang = with(LocalDensity.current) { 40.dp.toPx() }
    val lewat by remember { derivedStateOf { daftar.firstVisibleItemIndex > 0 || daftar.firstVisibleItemScrollOffset > ambang } }
    CompositionLocalProvider(LocalMulaiLayar provides mulai) {
        Column(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background)) {
            BilahAtas(judul, kembali, aksi, lewat)
            LazyColumn(
                state = daftar,
                modifier = Modifier.weight(1f).fillMaxWidth(),
                contentPadding = PaddingValues(start = TEPI, end = TEPI, bottom = 32.dp + id.magflow.fieldops.ui.tema.ruangBawah()),
                verticalArrangement = Arrangement.spacedBy(14.dp),
            ) {
                item(key = "judul-layar") { JudulLayar(judul, subjudul = subjudul) }
                isi()
            }
            KakiLayar(bawah)
        }
    }
}

/** Layar formulir panjang tanpa daftar malas (dipakai bila isi tetap). */
@Composable
fun LayarGulir(
    judul: String,
    kembali: (() -> Unit)?,
    subjudul: String? = null,
    aksi: @Composable RowScope.() -> Unit = {},
    bawah: (@Composable ColumnScope.() -> Unit)? = null,
    isi: @Composable ColumnScope.() -> Unit,
) {
    val mulai = rememberMulaiLayar()
    val gulir = rememberScrollState()
    val ambang = with(LocalDensity.current) { 40.dp.toPx() }
    val lewat by remember { derivedStateOf { gulir.value > ambang } }
    CompositionLocalProvider(LocalMulaiLayar provides mulai) {
        Column(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background)) {
            BilahAtas(judul, kembali, aksi, lewat)
            Column(
                Modifier.weight(1f).fillMaxWidth().verticalScroll(gulir).padding(start = TEPI, end = TEPI, bottom = 32.dp + id.magflow.fieldops.ui.tema.ruangBawah())
                    .animateContentSize(tween(Gerak.SEDANG, easing = Gerak.Standar)),
                verticalArrangement = Arrangement.spacedBy(14.dp),
            ) {
                JudulLayar(judul, subjudul = subjudul)
                isi()
            }
            KakiLayar(bawah)
        }
    }
}

/** Kaki layar: tombol utama selalu di jangkauan jempol, dipisah garis tipis dari isi. */
@Composable
fun KakiLayar(bawah: (@Composable ColumnScope.() -> Unit)?) {
    if (bawah != null) {
        Column(
            Modifier.fillMaxWidth().background(Color.White)
                .drawBehind { drawLine(Warna.Garis, Offset.Zero, Offset(size.width, 0f), 1.dp.toPx()) }
                .padding(horizontal = TEPI, vertical = 12.dp).navigationBarsPadding().imePadding().animateContentSize(tween(Gerak.SEDANG, easing = Gerak.Standar)),
            verticalArrangement = Arrangement.spacedBy(8.dp),
            content = bawah,
        )
    } else if (!id.magflow.fieldops.ui.tema.LocalDiTab.current) {
        Spacer(Modifier.navigationBarsPadding())
    }
}

/** Bilah atas: panah kembali tanpa lingkaran; judul kecil memudar masuk setelah judul besar tergulir. */
@Composable
fun BilahAtas(judul: String, kembali: (() -> Unit)?, aksi: @Composable RowScope.() -> Unit = {}, lewat: Boolean = false) {
    val a by animateFloatAsState(if (lewat) 1f else 0f, tween(Gerak.CEPAT), label = "judulBilah")
    Row(
        Modifier.fillMaxWidth().background(MaterialTheme.colorScheme.background)
            .drawBehind { drawLine(Warna.Garis.copy(alpha = a), Offset(0f, size.height), Offset(size.width, size.height), 1.dp.toPx()) }
            .statusBarsPadding().heightIn(min = 48.dp).padding(start = if (kembali != null) 10.dp else TEPI, end = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        if (kembali != null) TombolBulat(Icons.AutoMirrored.Outlined.ArrowBack, "Kembali", kembali, ukuranIkon = 24.dp)
        Text(
            judul, style = MaterialTheme.typography.titleMedium, color = Warna.Teks, maxLines = 1, overflow = TextOverflow.Ellipsis,
            modifier = Modifier.weight(1f).padding(start = if (kembali != null) 6.dp else 0.dp).graphicsLayer { alpha = a; translationY = (1f - a) * 8.dp.toPx() }
                .clearAndSetSemantics { },
        )
        aksi()
    }
}

/** Judul besar layar dengan konteks kecil di bawahnya. */
@Composable
fun JudulLayar(judul: String, modifier: Modifier = Modifier, subjudul: String? = null) {
    Column(modifier.fillMaxWidth().padding(bottom = 4.dp).semantics(mergeDescendants = true) { heading() }) {
        Text(judul, style = MaterialTheme.typography.headlineMedium, color = Warna.Teks)
        if (subjudul != null) Text(subjudul, style = MaterialTheme.typography.bodyMedium, color = Warna.TeksRedup, modifier = Modifier.padding(top = 3.dp))
    }
}

/** Tombol ikon polos (kembali, kabar): hanya ikonnya, putih di atas foto. [alas] memberi lingkaran putih di atas peta. */
@Composable
fun TombolBulat(ikon: ImageVector, label: String, onClick: () -> Unit, ukuranIkon: Dp = 24.dp, alas: Boolean = false, isi: @Composable () -> Unit = {}) {
    val sumber = remember { MutableInteractionSource() }
    val gelap = LocalAtasGelap.current
    Box(
        Modifier.size(44.dp).efekTekan(sumber, 0.9f)
            .then(if (alas) Modifier.shadow(6.dp, CircleShape, ambientColor = Warna.Bayang.copy(alpha = 0.2f), spotColor = Warna.Bayang.copy(alpha = 0.3f)).background(Color.White, CircleShape) else Modifier)
            .clickable(interactionSource = sumber, indication = null, role = Role.Button, onClickLabel = label, onClick = onClick)
            .semantics { contentDescription = label },
        contentAlignment = Alignment.Center,
    ) {
        Icon(ikon, null, tint = if (gelap && !alas) Color.White else Warna.Teks, modifier = Modifier.size(ukuranIkon))
        isi()
    }
}

/** Satu baris atau kelompok isi tanpa kotak: isinya rata dengan judul, ditutup garis tipis. */
@Composable
fun Kartu(modifier: Modifier = Modifier, onClick: (() -> Unit)? = null, garis: Boolean = true, isi: @Composable ColumnScope.() -> Unit) {
    val sumber = remember { MutableInteractionSource() }
    val dasar = modifier.fillMaxWidth()
    Column(
        if (onClick != null) dasar.efekTekan(sumber, 0.985f).clickable(interactionSource = sumber, indication = null, role = Role.Button, onClick = onClick) else dasar,
    ) {
        Column(
            Modifier.fillMaxWidth().padding(bottom = if (garis) 14.dp else 0.dp).animateContentSize(tween(Gerak.SEDANG, easing = Gerak.Standar)),
            verticalArrangement = Arrangement.spacedBy(5.dp),
            content = isi,
        )
        if (garis) HorizontalDivider(thickness = 1.dp, color = MaterialTheme.colorScheme.outline)
    }
}

/** Kelompok baris (centang, menu) yang sudah punya garis sendiri. */
@Composable
fun GrupBaris(modifier: Modifier = Modifier, isi: @Composable ColumnScope.() -> Unit) = Column(modifier.fillMaxWidth(), content = isi)

/** Bayangan kartu khas: lebar dan tipis, sedikit kebiruan. */
fun Modifier.bayangKartu(sudut: androidx.compose.ui.graphics.Shape = SudutKartu): Modifier =
    shadow(14.dp, sudut, clip = false, ambientColor = Warna.Bayang.copy(alpha = 0.16f), spotColor = Warna.Bayang.copy(alpha = 0.34f))

/** Judul bagian; keterangan kecil opsional di kanan. */
@Composable
fun JudulBagian(teks: String, modifier: Modifier = Modifier, aksi: (@Composable () -> Unit)? = null) {
    Row(modifier.fillMaxWidth().padding(top = 12.dp), verticalAlignment = Alignment.CenterVertically) {
        Text(
            teks, style = MaterialTheme.typography.titleMedium,
            color = if (LocalAtasGelap.current) Color.White else Warna.Teks,
            modifier = Modifier.weight(1f).semantics { heading() },
        )
        aksi?.invoke()
    }
}

/**
 * Tombol utama. Saat memuat, lebar tetap dan label berganti ke [teksMemuat] di tempat
 * (bukan berubah jadi pemutar tanpa label), lalu diumumkan ke pembaca layar.
 */
@Composable
fun TombolUtama(
    teks: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    aktif: Boolean = true,
    memuat: Boolean = false,
    warna: Color = Warna.Biru,
    teksMemuat: String = "Menyimpan…",
    ikon: ImageVector? = null,
    warnaTeks: Color = if (warna == Color.White) Warna.Biru else Color.White,
) {
    val sumber = remember { MutableInteractionSource() }
    val latar by animateColorAsState(if (aktif || memuat) warna else Warna.Mati, tween(Gerak.CEPAT), label = "tombol")
    // Tombol rata biru Magflow seperti tombol website; mengecil sedikit saat ditekan.
    Button(
        onClick = onClick,
        enabled = aktif && !memuat,
        interactionSource = sumber,
        elevation = null,
        modifier = modifier.fillMaxWidth().height(tinggiTombol()).efekTekan(sumber),
        shape = SudutTombol,
        colors = ButtonDefaults.buttonColors(
            containerColor = latar, disabledContainerColor = latar,
            contentColor = warnaTeks,
            disabledContentColor = if (memuat) Color.White else Warna.TeksMati,
        ),
    ) {
        AnimatedContent(memuat, transitionSpec = { fadeIn(tween(Gerak.CEPAT)) togetherWith fadeOut(tween(Gerak.TEKAN)) }, label = "muatTombol") { m ->
            if (m) {
                Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.semantics { liveRegion = LiveRegionMode.Polite }) {
                    CircularProgressIndicator(Modifier.size(16.dp), color = Color.White, strokeWidth = 2.dp)
                    Text(teksMemuat, style = MaterialTheme.typography.labelLarge, modifier = Modifier.padding(start = 10.dp))
                }
            } else {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    if (ikon != null) Icon(ikon, null, modifier = Modifier.padding(end = 8.dp).size(20.dp))
                    Text(teks, style = MaterialTheme.typography.labelLarge, maxLines = 1, overflow = TextOverflow.Ellipsis)
                }
            }
        }
    }
}

@Composable
fun TombolKedua(teks: String, onClick: () -> Unit, modifier: Modifier = Modifier, aktif: Boolean = true, warna: Color = Warna.Biru, ikon: ImageVector? = null) {
    val sumber = remember { MutableInteractionSource() }
    OutlinedButton(
        onClick = onClick,
        enabled = aktif,
        interactionSource = sumber,
        modifier = modifier.fillMaxWidth().height(tinggiTombol()).efekTekan(sumber),
        shape = SudutTombol,
        border = BorderStroke(1.dp, if (LocalAtasGelap.current) Color.White.copy(alpha = 0.45f) else if (aktif) warna.copy(alpha = 0.3f) else Warna.Garis),
        colors = ButtonDefaults.outlinedButtonColors(contentColor = if (LocalAtasGelap.current) Color.White else warna, containerColor = if (LocalAtasGelap.current) Color.Transparent else Color.White),
    ) {
        if (ikon != null) Icon(ikon, null, modifier = Modifier.padding(end = 8.dp).size(20.dp))
        Text(teks, style = MaterialTheme.typography.labelLarge, maxLines = 1, overflow = TextOverflow.Ellipsis)
    }
}

@Composable
fun Isian(
    nilai: String,
    ubah: (String) -> Unit,
    label: String,
    modifier: Modifier = Modifier,
    petunjuk: String? = null,
    galat: String? = null,
    baris: Int = 1,
    papanKetik: KeyboardType = KeyboardType.Text,
    rahasia: Boolean = false,
    akhiran: String? = null,
) {
    // Isian salah bergetar kiri-kanan sekali (5 x 50 ms, 9 dp) saat pesan galat muncul atau berganti.
    val getar = remember { androidx.compose.animation.core.Animatable(0f) }
    val dikurangi = LocalGerakDikurangi.current
    androidx.compose.runtime.LaunchedEffect(galat) {
        if (galat != null && !dikurangi) {
            for (x in listOf(9f, -9f, 6f, -6f, 0f)) getar.animateTo(x, tween(50))
        }
    }
    val sumber = remember { MutableInteractionSource() }
    val fokus by sumber.collectIsFocusedAsState()
    val tepi by animateColorAsState(if (galat != null) Warna.Bahaya else if (fokus) Warna.Biru else Color.Transparent, tween(Gerak.CEPAT), label = "tepiIsian")
    TextField(
        value = nilai,
        onValueChange = ubah,
        label = { Text(label, maxLines = 1, overflow = TextOverflow.Ellipsis) },
        placeholder = petunjuk?.let { { Text(it, color = Warna.TeksSamar) } },
        isError = galat != null,
        supportingText = galat?.let { { Text(it) } },
        singleLine = baris == 1,
        minLines = baris,
        suffix = akhiran?.let { { Text(it, color = Warna.TeksSamar) } },
        interactionSource = sumber,
        visualTransformation = if (rahasia) androidx.compose.ui.text.input.PasswordVisualTransformation() else VisualTransformation.None,
        keyboardOptions = if (papanKetik == KeyboardType.Email || papanKetik == KeyboardType.Password || papanKetik == KeyboardType.Uri) {
            // Email/sandi: jangan dikapitalkan atau dikoreksi otomatis ("magflow.co.id" bukan "Co.id").
            KeyboardOptions(keyboardType = papanKetik, capitalization = KeyboardCapitalization.None, autoCorrectEnabled = false)
        } else {
            KeyboardOptions(keyboardType = papanKetik, capitalization = if (papanKetik == KeyboardType.Text) KeyboardCapitalization.Sentences else KeyboardCapitalization.None)
        },
        textStyle = MaterialTheme.typography.bodyLarge,
        shape = SudutTombol,
        colors = TextFieldDefaults.colors(
            unfocusedContainerColor = Warna.Isi, focusedContainerColor = if (fokus) Color.White else Warna.Isi, errorContainerColor = Warna.Isi,
            unfocusedIndicatorColor = Color.Transparent, focusedIndicatorColor = Color.Transparent, errorIndicatorColor = Color.Transparent,
            unfocusedLabelColor = Warna.TeksSamar, focusedLabelColor = Warna.TeksSamar,
        ),
        modifier = modifier.fillMaxWidth().graphicsLayer { translationX = getar.value * density }
            .then(if (galat == null) Modifier.border(1.5.dp, tepi, SudutTombol) else Modifier),
    )
}

/** Dua jawaban berdampingan (Ya/Tidak, Sesuai/Tidak). Jawaban kedua bisa diberi warna bahaya. */
@Composable
fun DuaPilihan(kiri: String, kanan: String, nilai: Boolean?, ubah: (Boolean) -> Unit, modifier: Modifier = Modifier, tidakBahaya: Boolean = false) {
    Row(modifier.fillMaxWidth().padding(top = 5.dp).selectableGroup(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        PilihanKotak(kiri, nilai == true, Modifier.weight(1f)) { ubah(true) }
        PilihanKotak(kanan, nilai == false, Modifier.weight(1f), if (tidakBahaya) Warna.Bahaya else Warna.Biru) { ubah(false) }
    }
}

/** Satu pilihan: abu saat belum dipilih, biru penuh saat dipilih. */
@Composable
fun PilihanKotak(label: String, aktif: Boolean, modifier: Modifier = Modifier, warna: Color = Warna.Biru, pilih: () -> Unit) {
    val latar by animateColorAsState(if (aktif) warna else Warna.Isi, tween(Gerak.CEPAT), label = "pilihan")
    val teks by animateColorAsState(if (aktif) Color.White else Warna.Teks, tween(Gerak.CEPAT), label = "pilihanTeks")
    Box(
        modifier.heightIn(min = 44.dp).clip(RoundedCornerShape(10.dp)).background(latar)
            .selectable(selected = aktif, role = Role.RadioButton, onClick = pilih).padding(horizontal = 14.dp, vertical = 10.dp),
        contentAlignment = Alignment.Center,
    ) { Text(label, style = MaterialTheme.typography.bodyMedium, fontWeight = FontWeight.Medium, color = teks, textAlign = TextAlign.Center) }
}

/** Kontrol segmen untuk 2–4 pilihan singkat. Penanda putih bergeser dengan pegas ke pilihan baru. */
@Composable
fun <T> Segmen(opsi: List<Pair<T, String>>, terpilih: T?, pilih: (T) -> Unit, modifier: Modifier = Modifier) {
    val indeks = opsi.indexOfFirst { it.first == terpilih }
    BoxWithConstraints(modifier.fillMaxWidth().clip(SudutTombol).background(Warna.Isi).padding(4.dp)) {
        val lebar = maxWidth / opsi.size.coerceAtLeast(1)
        val posisi by animateDpAsState(lebar * indeks.coerceAtLeast(0), Gerak.pegas(), label = "segmen")
        if (indeks >= 0) {
            Box(
                Modifier.offset { androidx.compose.ui.unit.IntOffset(posisi.roundToPx(), 0) }.width(lebar).heightIn(min = 44.dp)
                    .shadow(1.5.dp, RoundedCornerShape(9.dp)).clip(RoundedCornerShape(9.dp)).background(Color.White),
            )
        }
        Row(Modifier.fillMaxWidth().selectableGroup()) {
            opsi.forEach { (nilai, label) ->
                val aktif = nilai == terpilih
                val warnaTeks by animateColorAsState(if (aktif) Warna.Navy else Warna.TeksRedup, tween(Gerak.CEPAT), label = "teksSegmen")
                Box(
                    Modifier.weight(1f).heightIn(min = 44.dp).clip(RoundedCornerShape(8.dp))
                        .selectable(selected = aktif, role = Role.Tab) { pilih(nilai) }
                        .padding(horizontal = 6.dp, vertical = 10.dp),
                    contentAlignment = Alignment.Center,
                ) {
                    Text(label, style = MaterialTheme.typography.labelMedium, fontWeight = if (aktif) FontWeight.SemiBold else FontWeight.Medium, color = warnaTeks, maxLines = 1, overflow = TextOverflow.Ellipsis)
                }
            }
        }
    }
}

/**
 * Isi yang berganti mengikuti segmen: bergeser beberapa dp searah perpindahan penanda sambil memudar.
 */
@Composable
fun <T> IsiSegmen(terpilih: T, urutan: (T) -> Int, isi: @Composable (T) -> Unit) {
    AnimatedContent(
        terpilih,
        transitionSpec = {
            val arah = if (urutan(targetState) > urutan(initialState)) 1 else -1
            (fadeIn(tween(Gerak.SEDANG, delayMillis = 40)) + slideInHorizontally(tween(Gerak.SEDANG, easing = Gerak.Masuk)) { arah * it / 12 })
                .togetherWith(fadeOut(tween(Gerak.CEPAT)) + slideOutHorizontally(tween(Gerak.CEPAT, easing = Gerak.Keluar)) { -arah * it / 16 })
                .using(SizeTransform(clip = false))
        },
        label = "isiSegmen",
    ) { t -> Column(verticalArrangement = Arrangement.spacedBy(12.dp)) { isi(t) } }
}

/** Pilihan pendek yang mengalir ke baris berikutnya bila tidak muat. */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun <T> DaftarPilih(opsi: List<Pair<T, String>>, terpilih: T?, pilih: (T) -> Unit, warna: Color = Warna.Biru) {
    FlowRow(Modifier.fillMaxWidth().selectableGroup(), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        opsi.forEach { (nilai, label) -> PilihanKotak(label, nilai == terpilih, warna = warna) { pilih(nilai) } }
    }
}

/** Baris centang: teks di kiri, kotak centang di kanan, garis tipis di bawah. Centang tergambar memantul saat dipilih. */
@Composable
fun BarisCentang(label: String, centang: Boolean, ubah: (Boolean) -> Unit, keterangan: String? = null) {
    val skala by animateFloatAsState(if (centang) 1f else 0f, if (centang) Gerak.pegasLentur() else tween(Gerak.CEPAT), label = "centang")
    Column(Modifier.fillMaxWidth().toggleable(value = centang, role = Role.Checkbox, onValueChange = ubah)) {
        Row(Modifier.fillMaxWidth().heightIn(min = 54.dp).padding(vertical = 8.dp), verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f).padding(end = 14.dp)) {
                Text(label, style = MaterialTheme.typography.bodyLarge, color = Warna.Teks)
                if (keterangan != null) Text(keterangan, style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar)
            }
            Box(Modifier.size(26.dp).border(1.5.dp, if (centang) Warna.Biru else Warna.GarisTegas, RoundedCornerShape(8.dp)), contentAlignment = Alignment.Center) {
                Box(Modifier.size(26.dp).graphicsLayer { scaleX = skala; scaleY = skala; alpha = skala.coerceIn(0f, 1f) }.clip(RoundedCornerShape(8.dp)).background(Warna.Biru), contentAlignment = Alignment.Center) {
                    Icon(Icons.Outlined.Check, null, tint = Color.White, modifier = Modifier.size(18.dp))
                }
            }
        }
        HorizontalDivider(thickness = 1.dp, color = MaterialTheme.colorScheme.outline)
    }
}

/** Baris saklar nyala/mati dengan garis tipis di bawahnya. */
@Composable
fun BarisSaklar(label: String, nyala: Boolean, ubah: (Boolean) -> Unit, keterangan: String? = null, ikon: ImageVector? = null) {
    Column(Modifier.fillMaxWidth().toggleable(value = nyala, role = Role.Switch, onValueChange = ubah)) {
        Row(Modifier.fillMaxWidth().heightIn(min = 58.dp).padding(vertical = 9.dp), verticalAlignment = Alignment.CenterVertically) {
            if (ikon != null) Icon(ikon, null, tint = Warna.Biru, modifier = Modifier.padding(end = 14.dp).size(24.dp))
            Column(Modifier.weight(1f).padding(end = 14.dp)) {
                Text(label, style = MaterialTheme.typography.bodyLarge, fontWeight = FontWeight.Medium, color = Warna.Teks)
                if (keterangan != null) Text(keterangan, style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar)
            }
            Switch(
                nyala, onCheckedChange = null,
                colors = SwitchDefaults.colors(checkedTrackColor = Warna.Biru, uncheckedTrackColor = Color(0xFFD5DCE6), uncheckedThumbColor = Color.White, uncheckedBorderColor = Color.Transparent),
            )
        }
        HorizontalDivider(thickness = 1.dp, color = MaterialTheme.colorScheme.outline)
    }
}

enum class Nada { INFO, WASPADA, BAHAYA, AMAN }

@Composable
fun Pesan(teks: String, nada: Nada = Nada.INFO, judul: String? = null) {
    val (latar, depan, ikon) = when (nada) {
        Nada.INFO -> Triple(Warna.BiruMuda, Warna.Biru, Icons.Outlined.Info)
        Nada.WASPADA -> Triple(Warna.WaspadaMuda, Warna.Waspada, Icons.Outlined.WarningAmber)
        Nada.BAHAYA -> Triple(Warna.BahayaMuda, Warna.Bahaya, Icons.Outlined.ErrorOutline)
        Nada.AMAN -> Triple(Warna.AmanMuda, Warna.Aman, Icons.Outlined.CheckCircle)
    }
    Row(Modifier.fillMaxWidth().clip(SudutTombol).background(latar).padding(horizontal = 14.dp, vertical = 13.dp), horizontalArrangement = Arrangement.spacedBy(11.dp)) {
        Icon(ikon, contentDescription = null, tint = depan, modifier = Modifier.size(20.dp))
        Column {
            if (judul != null) Text(judul, style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.SemiBold, color = lerp(depan, Color.Black, 0.28f))
            Text(teks, style = MaterialTheme.typography.bodyMedium, color = lerp(depan, Color.Black, 0.28f))
        }
    }
}

/** Status sebagai teks berwarna, tanpa kotak. */
@Composable
fun Lencana(teks: String, nada: Nada = Nada.INFO) {
    val warna = when (nada) {
        Nada.INFO -> Warna.Biru
        Nada.WASPADA -> Warna.Waspada
        Nada.BAHAYA -> Warna.Bahaya
        Nada.AMAN -> Warna.Aman
    }
    Text(teks, style = MaterialTheme.typography.labelMedium, color = warna, maxLines = 1, modifier = Modifier.padding(start = 10.dp))
}

/** Lencana status pengajuan/laporan dari server. */
@Composable
fun LencanaStatus(status: String) {
    val (teks, nada) = when (status) {
        "disetujui", "diterima", "selesai", "lulus", "dibayar" -> status.replaceFirstChar { it.uppercase() } to Nada.AMAN
        "ditolak", "dikembalikan", "gagal" -> status.replaceFirstChar { it.uppercase() } to Nada.BAHAYA
        "menunggu", "dikirim", "terbuka", "proses" -> (if (status == "dikirim") "Diperiksa" else status.replaceFirstChar { it.uppercase() }) to Nada.WASPADA
        else -> status.replaceFirstChar { it.uppercase() } to Nada.INFO
    }
    Lencana(teks, nada)
}

@Composable
fun BarisInfo(label: String, nilai: String, modifier: Modifier = Modifier, tebal: Boolean = false) {
    Row(modifier.fillMaxWidth().padding(vertical = 4.dp), verticalAlignment = Alignment.Top) {
        Text(label, style = MaterialTheme.typography.bodyMedium, color = Warna.TeksRedup)
        Text(nilai, textAlign = TextAlign.End, modifier = Modifier.weight(1f).padding(start = 16.dp), style = MaterialTheme.typography.bodyMedium, color = Warna.Teks, fontWeight = if (tebal) FontWeight.SemiBold else FontWeight.Normal)
    }
}

/** Keadaan kosong: ikon garis biru, judul, lalu apa yang bisa dilakukan. */
@Composable
fun Kosong(judul: String, keterangan: String? = null, ikon: ImageVector = Icons.Outlined.CheckCircle, warna: Color = Warna.Biru) {
    Column(Modifier.fillMaxWidth().padding(vertical = 56.dp, horizontal = 20.dp), horizontalAlignment = Alignment.CenterHorizontally) {
        Icon(ikon, null, tint = warna, modifier = Modifier.size(44.dp))
        Text(judul, style = MaterialTheme.typography.titleMedium, color = Warna.Teks, textAlign = TextAlign.Center, modifier = Modifier.padding(top = 16.dp))
        if (keterangan != null) Text(keterangan, style = MaterialTheme.typography.bodyMedium, color = Warna.TeksRedup, textAlign = TextAlign.Center, modifier = Modifier.padding(top = 5.dp))
    }
}

/** Baris menu: ikon garis biru, judul, keterangan, lalu panah atau isi kanan. */
@Composable
fun BarisMenu(ikon: ImageVector?, judul: String, keterangan: String? = null, onClick: (() -> Unit)? = null, warna: Color = Warna.Teks, kanan: (@Composable () -> Unit)? = null) {
    Row(
        Modifier.fillMaxWidth().then(if (onClick != null) Modifier.clickable(role = Role.Button, onClick = onClick) else Modifier).heightIn(min = 58.dp).padding(vertical = 11.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        if (ikon != null) Icon(ikon, null, tint = Warna.Biru, modifier = Modifier.padding(end = 14.dp).size(24.dp))
        Column(Modifier.weight(1f).padding(end = 10.dp)) {
            Text(judul, style = MaterialTheme.typography.bodyLarge, fontWeight = FontWeight.Medium, color = warna)
            if (keterangan != null) Text(keterangan, style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar)
        }
        if (kanan != null) kanan() else if (onClick != null) Panah()
    }
}

@Composable
fun Panah(modifier: Modifier = Modifier) = Icon(Icons.Outlined.ChevronRight, null, tint = Warna.GarisTegas, modifier = modifier.size(20.dp))

@Composable
fun GrupMenu(isi: @Composable ColumnScope.() -> Unit) = Column(Modifier.fillMaxWidth(), content = isi)

/** Status antrean sesuai PRD: Tersimpan di HP / Sedang dikirim / Terkirim. */
@Composable
fun ChipSinkron(menunggu: Int, mengirim: Int, gagal: Int, onClick: () -> Unit) {
    val (teks, ikon, warna) = when {
        gagal > 0 -> Triple("$gagal perlu dicek", Icons.Outlined.ErrorOutline, Warna.Bahaya)
        mengirim > 0 -> Triple("Sedang dikirim", Icons.Outlined.CloudUpload, Warna.Biru)
        menunggu > 0 -> Triple("$menunggu belum terkirim", Icons.Outlined.PhoneAndroid, Warna.Waspada)
        else -> Triple("Terkirim", Icons.Outlined.CloudDone, Warna.Aman)
    }
    Row(
        Modifier.clip(RoundedCornerShape(8.dp)).clickable(onClick = onClick).heightIn(min = 40.dp).padding(horizontal = 6.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(6.dp),
    ) {
        Icon(ikon, contentDescription = null, tint = warna, modifier = Modifier.size(16.dp))
        Text(teks, style = MaterialTheme.typography.labelMedium, color = warna)
    }
}

@Composable
fun Pemisah() = HorizontalDivider(thickness = 1.dp, color = Warna.Garis)

/** Isian tanggal (yyyy-MM-dd) dengan dialog kalender sistem. */
@Composable
fun IsianTanggal(nilai: String, ubah: (String) -> Unit, label: String, modifier: Modifier = Modifier) {
    val ctx = androidx.compose.ui.platform.LocalContext.current
    PemicuDialog(label, if (nilai.isBlank()) "Pilih tanggal" else id.magflow.fieldops.util.Waktu.tanggal(nilai), modifier, Icons.Outlined.CalendarMonth) {
        val awal = runCatching { java.time.LocalDate.parse(nilai) }.getOrDefault(java.time.LocalDate.now())
        android.app.DatePickerDialog(ctx, { _, y, m, d -> ubah("%04d-%02d-%02d".format(y, m + 1, d)) }, awal.year, awal.monthValue - 1, awal.dayOfMonth).show()
    }
}

/** Isian jam (HH:mm) dengan dialog jam sistem 24 jam. */
@Composable
fun IsianJam(nilai: String, ubah: (String) -> Unit, label: String, modifier: Modifier = Modifier) {
    val ctx = androidx.compose.ui.platform.LocalContext.current
    PemicuDialog(label, nilai.ifBlank { "Pilih jam" }.replace(':', '.'), modifier, Icons.Outlined.Schedule) {
        val p = nilai.split(":").mapNotNull { it.toIntOrNull() }
        android.app.TimePickerDialog(ctx, { _, h, m -> ubah("%02d:%02d".format(h, m)) }, p.getOrElse(0) { 8 }, p.getOrElse(1) { 0 }, true).show()
    }
}

@Composable
private fun PemicuDialog(label: String, nilai: String, modifier: Modifier, ikon: ImageVector, onClick: () -> Unit) {
    Row(
        modifier.fillMaxWidth().clip(SudutTombol).background(Warna.Isi).clickable(role = Role.Button, onClick = onClick)
            .heightIn(min = 56.dp).padding(horizontal = 16.dp, vertical = 9.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Column(Modifier.weight(1f)) {
            Text(label, style = MaterialTheme.typography.labelSmall, color = Warna.TeksSamar, maxLines = 1, overflow = TextOverflow.Ellipsis)
            Text(nilai, style = MaterialTheme.typography.bodyLarge, color = Warna.Teks, maxLines = 1, overflow = TextOverflow.Ellipsis)
        }
        Icon(ikon, null, tint = Warna.TeksSamar, modifier = Modifier.padding(start = 6.dp).size(20.dp))
    }
}

/** Penggeser persen: angka besar biru yang ikut berubah, bilah biru tanpa titik langkah, kelipatan 5. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun GeserPersen(nilai: Int, ubah: (Int) -> Unit, label: String, sebelumnya: Int? = null) {
    val sumber = remember { MutableInteractionSource() }
    val ditekan by sumber.collectIsDraggedAsState()
    val skalaJempol by animateFloatAsState(if (ditekan) 1.25f else 1f, Gerak.pegas(), label = "jempol")
    Column {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text(label, style = MaterialTheme.typography.titleMedium, color = Warna.Teks, modifier = Modifier.weight(1f))
            TeksGulir("$nilai%", MaterialTheme.typography.headlineMedium, Warna.Teks)
        }
        Slider(
            value = nilai.toFloat(), onValueChange = { ubah(((it / 5f).roundToInt() * 5).coerceIn(0, 100)) }, valueRange = 0f..100f,
            interactionSource = sumber,
            thumb = {
                Box(
                    Modifier.size(22.dp).graphicsLayer { scaleX = skalaJempol; scaleY = skalaJempol }
                        .shadow(2.dp, CircleShape).clip(CircleShape).background(Color.White).border(5.dp, Warna.Biru, CircleShape),
                )
            },
            track = { st ->
                SliderDefaults.Track(
                    sliderState = st, modifier = Modifier.height(6.dp), drawStopIndicator = null, thumbTrackGapSize = 0.dp,
                    colors = SliderDefaults.colors(activeTrackColor = Warna.Biru, inactiveTrackColor = Warna.Garis),
                )
            },
        )
        if (sebelumnya != null && nilai != sebelumnya) {
            val naik = nilai - sebelumnya
            Text(
                if (naik > 0) "Naik $naik% dari laporan terakhir ($sebelumnya%)" else "Turun ${-naik}% dari laporan terakhir ($sebelumnya%)",
                style = MaterialTheme.typography.labelMedium, color = if (naik > 0) Warna.Aman else Warna.Waspada,
            )
        }
    }
}

/** Bilah progres tipis yang mengisi dari nol saat pertama tampil. */
@Composable
fun BilahProgres(nilai: Float, modifier: Modifier = Modifier, warna: Color = Warna.Biru, latar: Color = Warna.Mati, tinggi: Dp = 6.dp) {
    val isi = isiBerjalan(nilai.coerceIn(0f, 1f))
    Box(modifier.fillMaxWidth().height(tinggi).clip(RoundedCornerShape(3.dp)).background(latar)) {
        Box(Modifier.fillMaxHeight().fillMaxWidth(isi).clip(RoundedCornerShape(3.dp)).background(warna))
    }
}

/** Kerangka pemuatan berkilau dengan bentuk isi yang akan datang. */
fun Modifier.kilau(): Modifier = composed {
    val dikurangi = LocalGerakDikurangi.current
    val t = if (dikurangi) 0f else {
        val tr = rememberInfiniteTransition(label = "kilau")
        tr.animateFloat(0f, 1f, infiniteRepeatable(tween(1100, easing = LinearEasing)), label = "kilauX").value
    }
    drawWithContent {
        drawRect(Warna.Garis.copy(alpha = 0.6f))
        val x = size.width * (t * 1.6f - 0.3f)
        drawRect(
            Brush.linearGradient(listOf(Color.Transparent, Color.White.copy(alpha = 0.6f), Color.Transparent), start = Offset(x - 120f, 0f), end = Offset(x + 120f, size.height)),
        )
    }
}


/** Angka utama layar (sisa kasbon, gaji diterima, progres) dengan label kecil di atasnya. */
@Composable
fun AngkaUtama(label: String, nilai: String, keterangan: String? = null, progres: Float? = null, kanan: (@Composable () -> Unit)? = null) {
    Column(Modifier.fillMaxWidth()) {
        Text(label, style = MaterialTheme.typography.bodyMedium, color = Warna.TeksRedup)
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text(nilai, style = MaterialTheme.typography.displaySmall, color = Warna.Teks, maxLines = 1, modifier = Modifier.weight(1f))
            kanan?.invoke()
        }
        if (progres != null) BilahProgres(progres, Modifier.padding(top = 8.dp))
        if (keterangan != null) Text(keterangan, style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar, modifier = Modifier.padding(top = 7.dp))
    }
}

/** Isian uang besar di tengah; angka diformat rupiah saat diketik. */
@Composable
fun IsianNominal(nilai: String, ubah: (String) -> Unit, label: String = "Nominal") {
    val gaya = MaterialTheme.typography.displaySmall.copy(textAlign = TextAlign.Center)
    Column(Modifier.fillMaxWidth().padding(vertical = 8.dp), horizontalAlignment = Alignment.CenterHorizontally) {
        Text(label, style = MaterialTheme.typography.bodyMedium, color = Warna.TeksRedup)
        androidx.compose.foundation.text.BasicTextField(
            nilai, { ubah(it.filter(Char::isDigit)) }, singleLine = true, textStyle = gaya.copy(color = Warna.Teks),
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number), cursorBrush = androidx.compose.ui.graphics.SolidColor(Warna.Biru),
            visualTransformation = RUPIAH, modifier = Modifier.fillMaxWidth().padding(top = 2.dp).semantics { contentDescription = label },
            decorationBox = { isi ->
                Box(contentAlignment = Alignment.Center) {
                    if (nilai.isEmpty()) Text("Rp0", style = gaya, color = Warna.GarisTegas)
                    isi()
                }
            },
        )
    }
}

/** "185000" tampil "Rp185.000"; kursor mengikuti titik ribuan. */
private val RUPIAH = VisualTransformation { t ->
    val a = t.text
    if (a.isEmpty()) return@VisualTransformation androidx.compose.ui.text.input.TransformedText(t, androidx.compose.ui.text.input.OffsetMapping.Identity)
    val hasil = StringBuilder("Rp")
    val posisi = IntArray(a.length + 1)
    a.forEachIndexed { i, c ->
        if (i > 0 && (a.length - i) % 3 == 0) hasil.append('.')
        posisi[i] = hasil.length
        hasil.append(c)
    }
    posisi[a.length] = hasil.length
    androidx.compose.ui.text.input.TransformedText(
        androidx.compose.ui.text.AnnotatedString(hasil.toString()),
        object : androidx.compose.ui.text.input.OffsetMapping {
            override fun originalToTransformed(offset: Int) = posisi[offset.coerceIn(0, a.length)]
            override fun transformedToOriginal(offset: Int) = posisi.count { it < offset }.coerceIn(0, a.length)
        },
    )
}
