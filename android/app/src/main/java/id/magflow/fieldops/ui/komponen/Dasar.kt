package id.magflow.fieldops.ui.komponen

import androidx.compose.animation.core.spring

import androidx.compose.foundation.interaction.collectIsPressedAsState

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
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.automirrored.outlined.ArrowBackIos
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.unit.sp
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
import androidx.compose.material3.CheckboxDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Surface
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

val SudutKartu = RoundedCornerShape(14.dp)
val SudutTombol = RoundedCornerShape(10.dp)

@Composable
fun tinggiTombol(): Dp = if (LocalModeLapangan.current) 60.dp else 52.dp

/**
 * Kerangka satu layar gaya iOS: judul besar di awal isi, lalu saat digulir judul itu
 * pindah mengecil ke tengah bilah atas dan garis tipis muncul. Isi muncul beruntun saat layar dibuka.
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
    CompositionLocalProvider(LocalMulaiLayar provides mulai) {
        Column(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background)) {
            KepalaLayar(judul, kembali, subjudul, aksi, bergulir = daftar.canScrollBackward)
            LazyColumn(
                state = daftar,
                modifier = Modifier.weight(1f).fillMaxWidth(),
                contentPadding = PaddingValues(start = 20.dp, end = 20.dp, top = 12.dp, bottom = 32.dp + id.magflow.fieldops.ui.tema.ruangBawah()),
                verticalArrangement = Arrangement.spacedBy(14.dp),
                content = isi,
            )
            KakiLayar(bawah)
        }
    }
}

/**
 * Layar formulir panjang tanpa daftar malas (dipakai bila isi tetap).
 * [foto]: kepala besar berfoto yang ikut tergulir (layar utama tab); bilah navy ringkas muncul setelah kepala lewat.
 * [gelap]: seluruh layar navy (absen), isi memakai warna terang.
 */
@Composable
fun LayarGulir(
    judul: String,
    kembali: (() -> Unit)?,
    subjudul: String? = null,
    aksi: @Composable RowScope.() -> Unit = {},
    bawah: (@Composable ColumnScope.() -> Unit)? = null,
    foto: Boolean = false,
    gelap: Boolean = false,
    alis: String? = null,
    isi: @Composable ColumnScope.() -> Unit,
) {
    val mulai = rememberMulaiLayar()
    val gulir = rememberScrollState()
    CompositionLocalProvider(LocalMulaiLayar provides mulai) {
        Column(Modifier.fillMaxSize().background(if (gelap) Warna.Navy else MaterialTheme.colorScheme.background)) {
            if (foto) {
                Box(Modifier.weight(1f).fillMaxWidth()) {
                    Column(Modifier.fillMaxSize().verticalScroll(gulir)) {
                        KepalaFoto(judul, alis = alis, keterangan = subjudul, atas = { Spacer(Modifier.weight(1f)); aksi() })
                        Column(
                            Modifier.fillMaxWidth().offset(y = (-34).dp).padding(start = 16.dp, end = 16.dp, bottom = 32.dp + id.magflow.fieldops.ui.tema.ruangBawah())
                                .animateContentSize(tween(Gerak.SEDANG, easing = Gerak.Standar)),
                            verticalArrangement = Arrangement.spacedBy(14.dp),
                            content = isi,
                        )
                    }
                    BilahRingkas(judul, tampil = gulir.value > with(LocalDensity.current) { 150.dp.toPx() })
                }
            } else {
                KepalaLayar(judul, kembali, subjudul, aksi, bergulir = gulir.value > 0)
                CompositionLocalProvider(LocalAtasGelap provides gelap) {
                    Column(
                        Modifier.weight(1f).fillMaxWidth().verticalScroll(gulir).padding(start = 20.dp, end = 20.dp, top = 12.dp, bottom = 32.dp + id.magflow.fieldops.ui.tema.ruangBawah())
                            .animateContentSize(tween(Gerak.SEDANG, easing = Gerak.Standar)),
                        verticalArrangement = Arrangement.spacedBy(14.dp),
                        content = isi,
                    )
                }
            }
            KakiLayar(bawah, gelap)
        }
    }
}

/** Bilah navy ringkas di puncak layar berfoto: selalu menutup bilah status, judul muncul setelah kepala besar tergulir lewat. */
@Composable
fun BilahRingkas(judul: String, tampil: Boolean) {
    val a by animateFloatAsState(if (tampil) 1f else 0f, tween(Gerak.SEDANG), label = "bilahRingkas")
    Column(Modifier.fillMaxWidth()) {
        Spacer(Modifier.fillMaxWidth().background(Warna.Navy.copy(alpha = 0.35f + 0.65f * a)).statusBarsPadding())
        Box(
            Modifier.fillMaxWidth().height(48.dp).graphicsLayer { alpha = a }.background(Warna.Navy).padding(horizontal = 20.dp),
            contentAlignment = Alignment.CenterStart,
        ) { Text(judul, style = MaterialTheme.typography.titleMedium, color = Color.White, maxLines = 1, overflow = TextOverflow.Ellipsis) }
    }
}

@Composable
private fun KakiLayar(bawah: (@Composable ColumnScope.() -> Unit)?, gelap: Boolean = false) {
    if (bawah != null) {
        CompositionLocalProvider(LocalAtasGelap provides gelap) {
            Column(
                Modifier.fillMaxWidth().background(if (gelap) Warna.Navy else Color.White)
                    .drawBehind { if (!gelap) drawLine(Warna.Garis, Offset.Zero, Offset(size.width, 0f), 0.5.dp.toPx()) }
                    .padding(horizontal = 20.dp, vertical = 14.dp).navigationBarsPadding().imePadding().animateContentSize(tween(Gerak.SEDANG, easing = Gerak.Standar)),
                verticalArrangement = Arrangement.spacedBy(8.dp),
                content = bawah,
            )
        }
    } else if (!id.magflow.fieldops.ui.tema.LocalDiTab.current) {
        Spacer(Modifier.navigationBarsPadding())
    }
}

/**
 * Kepala layar ringkas: tombol kembali bulat, judul dan konteks di bawahnya, rata kiri.
 * Menyatu dengan latar di puncak; saat isi digulir berubah putih dengan garis tipis.
 * Layar tab (tanpa kembali) memakai judul sedikit lebih besar.
 */
@Composable
fun KepalaLayar(
    judul: String,
    kembali: (() -> Unit)?,
    subjudul: String? = null,
    aksi: @Composable RowScope.() -> Unit = {},
    bergulir: Boolean = true,
) {
    val garis by animateFloatAsState(if (bergulir) 1f else 0f, tween(Gerak.SEDANG), label = "garisKepala")
    val latar = MaterialTheme.colorScheme.background
    Row(
        Modifier.fillMaxWidth()
            .drawBehind {
                drawRect(androidx.compose.ui.graphics.lerp(latar, Color.White, garis))
                drawLine(Warna.Garis.copy(alpha = garis), Offset(0f, size.height), Offset(size.width, size.height), 1.dp.toPx())
            }
            .statusBarsPadding().heightIn(min = 60.dp).padding(start = if (kembali != null) 12.dp else 18.dp, end = 12.dp, top = 6.dp, bottom = 6.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        if (kembali != null) {
            TombolBulat(Icons.AutoMirrored.Outlined.ArrowBackIos, "Kembali", kembali, ukuranIkon = 15.dp, geserIkon = 2.dp)
            Spacer(Modifier.width(10.dp))
        }
        Column(Modifier.weight(1f).semantics(mergeDescendants = true) { heading() }) {
            Text(
                judul, style = if (kembali == null) MaterialTheme.typography.titleLarge.copy(fontSize = 21.sp) else MaterialTheme.typography.titleMedium.copy(fontSize = 17.sp),
                color = Warna.Teks, maxLines = 1, overflow = TextOverflow.Ellipsis,
            )
            if (subjudul != null) Text(subjudul, style = MaterialTheme.typography.labelSmall, color = Warna.TeksSamar, maxLines = 1, overflow = TextOverflow.Ellipsis)
        }
        aksi()
    }
}

/** Tombol ikon bulat (kembali, kabar): putih bertepi di atas terang, kaca transparan di atas navy. Mengecil saat ditekan. */
@Composable
fun TombolBulat(ikon: ImageVector, label: String, onClick: () -> Unit, ukuranIkon: Dp = 18.dp, geserIkon: Dp = 0.dp, isi: @Composable () -> Unit = {}) {
    val sumber = remember { MutableInteractionSource() }
    val gelap = LocalAtasGelap.current
    Box(
        Modifier.size(44.dp).efekTekan(sumber, 0.9f).clickable(interactionSource = sumber, indication = null, role = Role.Button, onClickLabel = label, onClick = onClick)
            .semantics { contentDescription = label },
        contentAlignment = Alignment.Center,
    ) {
        Box(
            Modifier.size(36.dp).clip(CircleShape)
                .background(if (gelap) Color.White.copy(alpha = 0.12f) else Color.White)
                .border(1.dp, if (gelap) Color.White.copy(alpha = 0.18f) else Warna.Garis, CircleShape),
            contentAlignment = Alignment.Center,
        ) {
            Icon(ikon, null, tint = if (gelap) Color.White else Warna.Teks, modifier = Modifier.size(ukuranIkon).offset(x = geserIkon))
        }
        isi()
    }
}

/** Judul besar di dalam isi layar (mis. "Laporan tim"), dengan keterangan opsional. */
@Composable
fun JudulBesar(judul: String, keterangan: String? = null, modifier: Modifier = Modifier) {
    Column(modifier.fillMaxWidth().padding(top = 4.dp, bottom = 2.dp).muncul(0)) {
        Text(judul, style = MaterialTheme.typography.titleLarge, color = Warna.Teks, modifier = Modifier.semantics { heading() })
        if (keterangan != null) Text(keterangan, style = MaterialTheme.typography.bodyMedium, color = Warna.TeksSamar, modifier = Modifier.padding(top = 2.dp))
    }
}

/** Kartu putih tanpa garis tepi, berbayang lembut kebiruan seperti kartu di website. */
@Composable
fun Kartu(modifier: Modifier = Modifier, onClick: (() -> Unit)? = null, padding: Dp = 20.dp, isi: @Composable ColumnScope.() -> Unit) {
    val sumber = remember { MutableInteractionSource() }
    val dasar = modifier.fillMaxWidth()
        .then(if (onClick != null) Modifier.efekTekan(sumber, 0.985f) else Modifier)
        .bayangKartu().clip(SudutKartu).background(Color.White)
        .then(if (LocalModeLapangan.current) Modifier.border(1.dp, MaterialTheme.colorScheme.outline, SudutKartu) else Modifier)
    Column(
        (if (onClick != null) dasar.clickable(interactionSource = sumber, indication = id.magflow.fieldops.ui.tema.SorotTekan, onClick = onClick) else dasar)
            .padding(padding).animateContentSize(tween(Gerak.SEDANG, easing = Gerak.Standar)),
        verticalArrangement = Arrangement.spacedBy(8.dp),
        content = isi,
    )
}

/** Bayangan kartu khas: lebar dan tipis, sedikit kebiruan. */
fun Modifier.bayangKartu(sudut: androidx.compose.ui.graphics.Shape = SudutKartu): Modifier =
    shadow(10.dp, sudut, clip = false, ambientColor = Warna.Bayang.copy(alpha = 0.10f), spotColor = Warna.Bayang.copy(alpha = 0.22f))

/** Judul bagian: tebal kecil warna tinta, seperti "Hari ini" di website; aksi opsional di kanan. */
@Composable
fun JudulBagian(teks: String, modifier: Modifier = Modifier, aksi: (@Composable () -> Unit)? = null) {
    Row(modifier.fillMaxWidth().padding(top = 10.dp), verticalAlignment = Alignment.CenterVertically) {
        Text(
            teks, style = MaterialTheme.typography.labelLarge.copy(fontSize = 14.sp), fontWeight = FontWeight.SemiBold,
            color = if (LocalAtasGelap.current) Color.White else Warna.Teks,
            modifier = Modifier.weight(1f).padding(start = 2.dp).semantics { heading() },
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
) {
    val sumber = remember { MutableInteractionSource() }
    val latar by animateColorAsState(if (aktif || memuat) warna else Warna.Garis, tween(Gerak.CEPAT), label = "tombol")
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
            disabledContentColor = if (memuat) Color.White else Warna.TeksSamar,
        ),
    ) {
        AnimatedContent(memuat, transitionSpec = { fadeIn(tween(Gerak.CEPAT)) togetherWith fadeOut(tween(Gerak.TEKAN)) }, label = "muatTombol") { m ->
            if (m) {
                Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.semantics { liveRegion = LiveRegionMode.Polite }) {
                    CircularProgressIndicator(Modifier.size(16.dp), color = Color.White, strokeWidth = 2.dp)
                    Text(teksMemuat, style = MaterialTheme.typography.labelLarge, modifier = Modifier.padding(start = 10.dp))
                }
            } else {
                Text(teks, style = MaterialTheme.typography.labelLarge)
            }
        }
    }
}

@Composable
fun TombolKedua(teks: String, onClick: () -> Unit, modifier: Modifier = Modifier, aktif: Boolean = true, warna: Color = Warna.Biru) {
    val sumber = remember { MutableInteractionSource() }
    OutlinedButton(
        onClick = onClick,
        enabled = aktif,
        interactionSource = sumber,
        modifier = modifier.fillMaxWidth().height(tinggiTombol()).efekTekan(sumber),
        shape = SudutTombol,
        border = BorderStroke(1.dp, if (aktif) warna.copy(alpha = 0.45f) else Warna.Garis),
        colors = ButtonDefaults.outlinedButtonColors(contentColor = warna, containerColor = Color.White),
    ) { Text(teks, style = MaterialTheme.typography.labelLarge) }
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
    OutlinedTextField(
        value = nilai,
        onValueChange = ubah,
        label = { Text(label) },
        placeholder = petunjuk?.let { { Text(it, color = Warna.TeksSamar) } },
        isError = galat != null,
        supportingText = galat?.let { { Text(it) } },
        singleLine = baris == 1,
        minLines = baris,
        suffix = akhiran?.let { { Text(it, color = Warna.TeksSamar) } },
        visualTransformation = if (rahasia) androidx.compose.ui.text.input.PasswordVisualTransformation() else VisualTransformation.None,
        keyboardOptions = if (papanKetik == KeyboardType.Email || papanKetik == KeyboardType.Password || papanKetik == KeyboardType.Uri) {
            // Email/sandi: jangan dikapitalkan atau dikoreksi otomatis ("magflow.co.id" bukan "Co.id").
            KeyboardOptions(keyboardType = papanKetik, capitalization = KeyboardCapitalization.None, autoCorrectEnabled = false)
        } else {
            KeyboardOptions(keyboardType = papanKetik)
        },
        shape = SudutTombol,
        colors = OutlinedTextFieldDefaults.colors(
            unfocusedContainerColor = Color.White,
            focusedContainerColor = Color.White,
            unfocusedBorderColor = MaterialTheme.colorScheme.outline,
            focusedBorderColor = Warna.Biru,
        ),
        modifier = modifier.fillMaxWidth().graphicsLayer { translationX = getar.value * density },
    )
}

/** Kontrol segmen untuk 2–4 pilihan singkat. Penanda putih bergeser dengan pegas ke pilihan baru. */
@Composable
fun <T> Segmen(opsi: List<Pair<T, String>>, terpilih: T?, pilih: (T) -> Unit, modifier: Modifier = Modifier) {
    val indeks = opsi.indexOfFirst { it.first == terpilih }
    BoxWithConstraints(modifier.fillMaxWidth().clip(SudutTombol).background(Color(0xFFEBEBED)).padding(3.dp)) {
        val lebar = maxWidth / opsi.size.coerceAtLeast(1)
        val posisi by animateDpAsState(lebar * indeks.coerceAtLeast(0), Gerak.pegas(), label = "segmen")
        if (indeks >= 0) {
            Box(
                Modifier.offset(x = posisi).width(lebar).heightIn(min = 44.dp)
                    .shadow(1.dp, RoundedCornerShape(8.dp)).clip(RoundedCornerShape(8.dp)).background(Color.White),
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
                    Text(label, style = MaterialTheme.typography.labelMedium, color = warnaTeks, maxLines = 1, overflow = TextOverflow.Ellipsis)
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

/** Pilihan dari daftar panjang sebagai deretan baris. */
@Composable
fun <T> DaftarPilih(opsi: List<Pair<T, String>>, terpilih: T?, pilih: (T) -> Unit) {
    Column(Modifier.fillMaxWidth().clip(SudutKartu).background(Color.White).border(1.dp, MaterialTheme.colorScheme.outline, SudutKartu)) {
        opsi.forEachIndexed { i, (nilai, label) ->
            if (i > 0) HorizontalDivider(color = Warna.Garis)
            Row(
                Modifier.fillMaxWidth().heightIn(min = 52.dp).clickable(role = Role.RadioButton) { pilih(nilai) }.padding(horizontal = 16.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(label, style = MaterialTheme.typography.bodyLarge, color = Warna.Teks, modifier = Modifier.weight(1f))
                if (nilai == terpilih) Icon(Icons.Outlined.CheckCircle, contentDescription = "Dipilih", tint = Warna.Biru)
            }
        }
    }
}

@Composable
fun BarisCentang(label: String, centang: Boolean, ubah: (Boolean) -> Unit, keterangan: String? = null) {
    Row(
        Modifier.fillMaxWidth().heightIn(min = 56.dp).clip(SudutTombol)
            .toggleable(value = centang, role = Role.Checkbox, onValueChange = ubah).padding(horizontal = 4.dp, vertical = 4.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Checkbox(checked = centang, onCheckedChange = null, colors = CheckboxDefaults.colors(checkedColor = Warna.Biru), modifier = Modifier.padding(12.dp))
        Column(Modifier.weight(1f)) {
            Text(label, style = MaterialTheme.typography.bodyLarge, color = Warna.Teks)
            if (keterangan != null) Text(keterangan, style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar)
        }
    }
}

enum class Nada { INFO, WASPADA, BAHAYA, AMAN }

@Composable
fun Pesan(teks: String, nada: Nada = Nada.INFO, judul: String? = null) {
    val (latar, depan, ikon) = when (nada) {
        Nada.INFO -> Triple(Warna.BiruMuda, Warna.Navy, Icons.Outlined.Info)
        Nada.WASPADA -> Triple(Warna.WaspadaMuda, Warna.Waspada, Icons.Outlined.WarningAmber)
        Nada.BAHAYA -> Triple(Warna.BahayaMuda, Warna.Bahaya, Icons.Outlined.ErrorOutline)
        Nada.AMAN -> Triple(Warna.AmanMuda, Warna.Aman, Icons.Outlined.CheckCircle)
    }
    Row(Modifier.fillMaxWidth().clip(SudutTombol).background(latar).padding(12.dp), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
        Icon(ikon, contentDescription = null, tint = depan, modifier = Modifier.size(20.dp))
        Column {
            if (judul != null) Text(judul, style = MaterialTheme.typography.titleSmall, color = depan)
            Text(teks, style = MaterialTheme.typography.bodyMedium, color = if (nada == Nada.INFO) Warna.Teks else depan)
        }
    }
}

@Composable
fun Lencana(teks: String, nada: Nada = Nada.INFO) {
    val (latar, depan) = when (nada) {
        Nada.INFO -> Warna.BiruMuda to Warna.Biru
        Nada.WASPADA -> Warna.WaspadaMuda to Warna.Waspada
        Nada.BAHAYA -> Warna.BahayaMuda to Warna.Bahaya
        Nada.AMAN -> Warna.AmanMuda to Warna.Aman
    }
    Text(
        teks,
        style = MaterialTheme.typography.labelSmall,
        color = depan,
        modifier = Modifier.clip(RoundedCornerShape(6.dp)).background(latar).padding(horizontal = 8.dp, vertical = 3.dp),
    )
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
    Row(modifier.fillMaxWidth().padding(vertical = 2.dp), verticalAlignment = Alignment.Top) {
        Text(label, style = MaterialTheme.typography.bodyMedium, color = Warna.TeksRedup, modifier = Modifier.weight(1f))
        Spacer(Modifier.width(12.dp))
        Text(nilai, style = MaterialTheme.typography.bodyMedium, color = Warna.Teks, fontWeight = if (tebal) FontWeight.SemiBold else FontWeight.Normal)
    }
}

@Composable
fun Kosong(judul: String, keterangan: String? = null) {
    Column(Modifier.fillMaxWidth().padding(vertical = 32.dp, horizontal = 24.dp), horizontalAlignment = Alignment.CenterHorizontally) {
        Text(judul, style = MaterialTheme.typography.titleSmall, color = Warna.TeksRedup)
        if (keterangan != null) Text(keterangan, style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar, modifier = Modifier.padding(top = 4.dp))
    }
}

/** Baris menu dengan ikon, judul, keterangan, dan isi kanan opsional. */
@Composable
fun BarisMenu(ikon: ImageVector, judul: String, keterangan: String? = null, onClick: () -> Unit, kanan: (@Composable () -> Unit)? = null) {
    Row(
        Modifier.fillMaxWidth().heightIn(min = 60.dp).clickable(onClick = onClick).padding(horizontal = 16.dp, vertical = 10.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        UbinIkon(ikon)
        Column(Modifier.weight(1f).padding(start = 14.dp)) {
            Text(judul, style = MaterialTheme.typography.bodyLarge, color = Warna.Teks)
            if (keterangan != null) Text(keterangan, style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar, maxLines = 2, overflow = TextOverflow.Ellipsis)
        }
        kanan?.invoke()
    }
}

@Composable
fun GrupMenu(isi: @Composable ColumnScope.() -> Unit) {
    Column(Modifier.fillMaxWidth().clip(SudutKartu).background(Color.White).border(1.dp, MaterialTheme.colorScheme.outline, SudutKartu), content = isi)
}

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
        Modifier.clip(RoundedCornerShape(8.dp)).background(Color.White).border(1.dp, Warna.Garis, RoundedCornerShape(8.dp))
            .clickable(onClick = onClick).heightIn(min = 36.dp).padding(horizontal = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(6.dp),
    ) {
        Icon(ikon, contentDescription = null, tint = warna, modifier = Modifier.size(16.dp))
        Text(teks, style = MaterialTheme.typography.labelMedium, color = warna)
    }
}

@Composable
fun Pemisah() = HorizontalDivider(Modifier.padding(start = 16.dp), thickness = 0.5.dp, color = Warna.Garis)

/** Isian tanggal (yyyy-MM-dd) dengan dialog kalender sistem. */
@Composable
fun IsianTanggal(nilai: String, ubah: (String) -> Unit, label: String, modifier: Modifier = Modifier) {
    val ctx = androidx.compose.ui.platform.LocalContext.current
    PemicuDialog(label, if (nilai.isBlank()) "Pilih tanggal" else id.magflow.fieldops.util.Waktu.tanggal(nilai), modifier) {
        val awal = runCatching { java.time.LocalDate.parse(nilai) }.getOrDefault(java.time.LocalDate.now())
        android.app.DatePickerDialog(ctx, { _, y, m, d -> ubah("%04d-%02d-%02d".format(y, m + 1, d)) }, awal.year, awal.monthValue - 1, awal.dayOfMonth).show()
    }
}

/** Isian jam (HH:mm) dengan dialog jam sistem 24 jam. */
@Composable
fun IsianJam(nilai: String, ubah: (String) -> Unit, label: String, modifier: Modifier = Modifier) {
    val ctx = androidx.compose.ui.platform.LocalContext.current
    PemicuDialog(label, nilai.ifBlank { "Pilih jam" }.replace(':', '.'), modifier) {
        val p = nilai.split(":").mapNotNull { it.toIntOrNull() }
        android.app.TimePickerDialog(ctx, { _, h, m -> ubah("%02d:%02d".format(h, m)) }, p.getOrElse(0) { 8 }, p.getOrElse(1) { 0 }, true).show()
    }
}

@Composable
private fun PemicuDialog(label: String, nilai: String, modifier: Modifier, onClick: () -> Unit) {
    Column(
        modifier.fillMaxWidth().clip(SudutTombol).background(Color.White).border(1.dp, MaterialTheme.colorScheme.outline, SudutTombol)
            .clickable(role = Role.Button, onClick = onClick).padding(horizontal = 16.dp, vertical = 10.dp),
    ) {
        Text(label, style = MaterialTheme.typography.labelSmall, color = Warna.TeksSamar)
        Text(nilai, style = MaterialTheme.typography.bodyLarge, color = Warna.Teks)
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
            Text(label, style = MaterialTheme.typography.titleSmall, color = Warna.TeksRedup, modifier = Modifier.weight(1f))
            TeksGulir("$nilai%", MaterialTheme.typography.headlineSmall, Warna.Biru)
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

/** Ubin ikon biru muda (kotak 36 dp) dipakai di menu, grid fitur, dan aksi cepat. */
@Composable
fun UbinIkon(ikon: ImageVector, ukuran: Dp = 36.dp, warna: Color = Warna.Biru, latar: Color = Warna.BiruMuda) {
    Box(Modifier.size(ukuran).clip(RoundedCornerShape(ukuran / 4)).background(latar), contentAlignment = Alignment.Center) {
        Icon(ikon, contentDescription = null, tint = warna, modifier = Modifier.size(ukuran * 0.55f))
    }
}

/** Bilah progres tipis yang mengisi dari nol saat pertama tampil. */
@Composable
fun BilahProgres(nilai: Float, modifier: Modifier = Modifier, warna: Color = Warna.Biru, latar: Color = Warna.Garis, tinggi: Dp = 4.dp) {
    val isi = isiBerjalan(nilai.coerceIn(0f, 1f))
    Box(modifier.fillMaxWidth().height(tinggi).clip(RoundedCornerShape(2.dp)).background(latar)) {
        Box(Modifier.fillMaxHeight().fillMaxWidth(isi).clip(RoundedCornerShape(2.dp)).background(warna))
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

