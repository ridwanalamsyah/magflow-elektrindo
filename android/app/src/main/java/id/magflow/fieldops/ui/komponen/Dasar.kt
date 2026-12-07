package id.magflow.fieldops.ui.komponen

import androidx.compose.foundation.BorderStroke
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
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import id.magflow.fieldops.ui.tema.LocalModeLapangan
import id.magflow.fieldops.ui.tema.Warna

val SudutKartu = RoundedCornerShape(12.dp)
val SudutTombol = RoundedCornerShape(10.dp)

@Composable
fun tinggiTombol(): Dp = if (LocalModeLapangan.current) 60.dp else 52.dp

/** Kerangka satu layar: kepala dengan tombol kembali + isi bergulir. */
@Composable
fun Layar(
    judul: String,
    kembali: (() -> Unit)?,
    subjudul: String? = null,
    aksi: @Composable RowScope.() -> Unit = {},
    bawah: (@Composable ColumnScope.() -> Unit)? = null,
    isi: LazyListScope.() -> Unit,
) {
    Column(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background)) {
        KepalaLayar(judul, kembali, subjudul, aksi)
        LazyColumn(
            modifier = Modifier.weight(1f).fillMaxWidth(),
            contentPadding = PaddingValues(start = 16.dp, end = 16.dp, top = 8.dp, bottom = 24.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
            content = isi,
        )
        if (bawah != null) {
            Surface(color = Color.White, shadowElevation = 0.dp) {
                Column(
                    Modifier.fillMaxWidth().border(BorderStroke(1.dp, Warna.Garis)).padding(16.dp).navigationBarsPadding().imePadding(),
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                    content = bawah,
                )
            }
        } else {
            Spacer(Modifier.navigationBarsPadding())
        }
    }
}

/** Layar formulir panjang tanpa daftar malas (dipakai bila isi tetap). */
@Composable
fun LayarGulir(
    judul: String,
    kembali: (() -> Unit)?,
    subjudul: String? = null,
    bawah: (@Composable ColumnScope.() -> Unit)? = null,
    isi: @Composable ColumnScope.() -> Unit,
) {
    Column(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background)) {
        KepalaLayar(judul, kembali, subjudul) {}
        Column(
            Modifier.weight(1f).fillMaxWidth().verticalScroll(rememberScrollState()).padding(horizontal = 16.dp, vertical = 8.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
            content = isi,
        )
        if (bawah != null) {
            Column(
                Modifier.fillMaxWidth().background(Color.White).border(BorderStroke(1.dp, Warna.Garis)).padding(16.dp).navigationBarsPadding().imePadding(),
                verticalArrangement = Arrangement.spacedBy(8.dp),
                content = bawah,
            )
        } else {
            Spacer(Modifier.navigationBarsPadding())
        }
    }
}

@Composable
fun KepalaLayar(judul: String, kembali: (() -> Unit)?, subjudul: String? = null, aksi: @Composable RowScope.() -> Unit = {}) {
    Row(
        Modifier.fillMaxWidth().statusBarsPadding().heightIn(min = 60.dp).padding(start = if (kembali != null) 4.dp else 16.dp, end = 8.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        if (kembali != null) {
            IconButton(onClick = kembali, modifier = Modifier.size(48.dp)) {
                Icon(Icons.AutoMirrored.Outlined.ArrowBack, contentDescription = "Kembali", tint = Warna.Navy)
            }
        }
        Column(Modifier.weight(1f).padding(vertical = 8.dp)) {
            Text(judul, style = MaterialTheme.typography.titleLarge, color = Warna.Navy, maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.semantics { heading() })
            if (subjudul != null) Text(subjudul, style = MaterialTheme.typography.bodySmall, color = Warna.TeksSamar, maxLines = 1, overflow = TextOverflow.Ellipsis)
        }
        aksi()
    }
}

@Composable
fun Kartu(modifier: Modifier = Modifier, onClick: (() -> Unit)? = null, padding: Dp = 16.dp, isi: @Composable ColumnScope.() -> Unit) {
    val dasar = modifier.fillMaxWidth().clip(SudutKartu).background(Color.White).border(1.dp, MaterialTheme.colorScheme.outline, SudutKartu)
    Column(
        (if (onClick != null) dasar.clickable(onClick = onClick) else dasar).padding(padding),
        verticalArrangement = Arrangement.spacedBy(8.dp),
        content = isi,
    )
}

@Composable
fun JudulBagian(teks: String, modifier: Modifier = Modifier, aksi: (@Composable () -> Unit)? = null) {
    Row(modifier.fillMaxWidth().padding(top = 8.dp), verticalAlignment = Alignment.CenterVertically) {
        Text(teks, style = MaterialTheme.typography.titleSmall, color = Warna.TeksRedup, modifier = Modifier.weight(1f).semantics { heading() })
        aksi?.invoke()
    }
}

@Composable
fun TombolUtama(teks: String, onClick: () -> Unit, modifier: Modifier = Modifier, aktif: Boolean = true, memuat: Boolean = false, warna: Color = Warna.Biru) {
    Button(
        onClick = onClick,
        enabled = aktif && !memuat,
        modifier = modifier.fillMaxWidth().height(tinggiTombol()),
        shape = SudutTombol,
        colors = ButtonDefaults.buttonColors(containerColor = warna, disabledContainerColor = Warna.Garis, disabledContentColor = Warna.TeksSamar),
    ) {
        if (memuat) CircularProgressIndicator(Modifier.size(20.dp), color = Color.White, strokeWidth = 2.dp)
        else Text(teks, style = MaterialTheme.typography.labelLarge)
    }
}

@Composable
fun TombolKedua(teks: String, onClick: () -> Unit, modifier: Modifier = Modifier, aktif: Boolean = true, warna: Color = Warna.Navy) {
    OutlinedButton(
        onClick = onClick,
        enabled = aktif,
        modifier = modifier.fillMaxWidth().height(tinggiTombol()),
        shape = SudutTombol,
        border = BorderStroke(1.dp, if (aktif) Warna.GarisTegas else Warna.Garis),
        colors = ButtonDefaults.outlinedButtonColors(contentColor = warna),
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
        keyboardOptions = KeyboardOptions(keyboardType = papanKetik),
        shape = SudutTombol,
        colors = OutlinedTextFieldDefaults.colors(
            unfocusedContainerColor = Color.White,
            focusedContainerColor = Color.White,
            unfocusedBorderColor = MaterialTheme.colorScheme.outline,
            focusedBorderColor = Warna.Biru,
        ),
        modifier = modifier.fillMaxWidth(),
    )
}

/** Kontrol segmen untuk 2–4 pilihan singkat. */
@Composable
fun <T> Segmen(opsi: List<Pair<T, String>>, terpilih: T?, pilih: (T) -> Unit, modifier: Modifier = Modifier) {
    Row(
        modifier.fillMaxWidth().clip(SudutTombol).background(Warna.Latar).border(1.dp, Warna.Garis, SudutTombol).padding(3.dp),
        horizontalArrangement = Arrangement.spacedBy(3.dp),
    ) {
        opsi.forEach { (nilai, label) ->
            val aktif = nilai == terpilih
            Box(
                Modifier.weight(1f).heightIn(min = 44.dp).clip(RoundedCornerShape(8.dp))
                    .background(if (aktif) Color.White else Color.Transparent)
                    .then(if (aktif) Modifier.border(1.dp, Warna.Garis, RoundedCornerShape(8.dp)) else Modifier)
                    .clickable(role = Role.RadioButton) { pilih(nilai) }
                    .padding(horizontal = 6.dp, vertical = 10.dp),
                contentAlignment = Alignment.Center,
            ) {
                Text(label, style = MaterialTheme.typography.labelMedium, color = if (aktif) Warna.Navy else Warna.TeksRedup, maxLines = 1, overflow = TextOverflow.Ellipsis)
            }
        }
    }
}

/** Pilihan dari daftar panjang sebagai deretan baris. */
@Composable
fun <T> DaftarPilih(opsi: List<Pair<T, String>>, terpilih: T?, pilih: (T) -> Unit) {
    Column(Modifier.fillMaxWidth().clip(SudutKartu).background(Color.White).border(1.dp, Warna.Garis, SudutKartu)) {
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
        Box(Modifier.size(36.dp).clip(RoundedCornerShape(9.dp)).background(Warna.BiruMuda), contentAlignment = Alignment.Center) {
            Icon(ikon, contentDescription = null, tint = Warna.Biru, modifier = Modifier.size(20.dp))
        }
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
        menunggu > 0 -> Triple("$menunggu tersimpan di HP", Icons.Outlined.PhoneAndroid, Warna.Waspada)
        else -> Triple("Terkirim", Icons.Outlined.CloudDone, Warna.Aman)
    }
    Row(
        Modifier.clip(RoundedCornerShape(50)).background(Color.White).border(1.dp, Warna.Garis, RoundedCornerShape(50))
            .clickable(onClick = onClick).heightIn(min = 36.dp).padding(horizontal = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(6.dp),
    ) {
        Icon(ikon, contentDescription = null, tint = warna, modifier = Modifier.size(16.dp))
        Text(teks, style = MaterialTheme.typography.labelMedium, color = warna)
    }
}

@Composable
fun Pemisah() = HorizontalDivider(color = Warna.Garis)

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

/** Penggeser persen dengan label nilai. */
@Composable
fun GeserPersen(nilai: Int, ubah: (Int) -> Unit, label: String) {
    Column {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text(label, style = MaterialTheme.typography.titleSmall, color = Warna.TeksRedup, modifier = Modifier.weight(1f))
            Text("$nilai%", style = MaterialTheme.typography.titleMedium, color = Warna.Navy)
        }
        androidx.compose.material3.Slider(
            value = nilai.toFloat(), onValueChange = { ubah((it / 5).toInt() * 5) }, valueRange = 0f..100f, steps = 19,
            colors = androidx.compose.material3.SliderDefaults.colors(thumbColor = Warna.Biru, activeTrackColor = Warna.Biru),
        )
    }
}
