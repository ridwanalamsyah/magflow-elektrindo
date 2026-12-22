package id.magflow.fieldops.ui

import androidx.compose.animation.core.tween
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.ExperimentalSharedTransitionApi
import androidx.compose.animation.SharedTransitionLayout
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.rounded.Fingerprint
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Brush
import androidx.navigation.NavGraphBuilder
import id.magflow.fieldops.ui.tema.Kategori
import id.magflow.fieldops.ui.tema.LocalLingkupLayar
import id.magflow.fieldops.ui.tema.LocalRuteLayar
import id.magflow.fieldops.ui.tema.LocalDiTab
import id.magflow.fieldops.ui.komponen.LayarPembuka
import id.magflow.fieldops.ui.komponen.Pembuka
import id.magflow.fieldops.ui.tema.LocalTransisiBersama
import id.magflow.fieldops.ui.tema.ikonBersama
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.material.icons.Icons
import androidx.compose.animation.AnimatedContentTransitionScope
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.material.icons.automirrored.outlined.Assignment
import androidx.compose.material.icons.outlined.Home
import androidx.compose.material.icons.outlined.GridView
import androidx.compose.material.icons.filled.GridView
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Shield
import androidx.compose.material.icons.automirrored.filled.Assignment
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.spring
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.ui.Alignment
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.sp
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.outlined.Fingerprint
import androidx.compose.ui.draw.clip
import id.magflow.fieldops.ui.tema.efekTekan
import androidx.compose.material.icons.outlined.Shield
import androidx.compose.ui.draw.drawBehind
import androidx.navigation.NavBackStackEntry
import id.magflow.fieldops.ui.tema.Gerak
import id.magflow.fieldops.ui.tema.LocalGerakDikurangi
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.launch
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.navigation.NavHostController
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import id.magflow.fieldops.Wadah
import id.magflow.fieldops.data.Sinkron
import id.magflow.fieldops.data.StatusSesi
import id.magflow.fieldops.ui.layar.*
import id.magflow.fieldops.ui.tema.Warna
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

/** Kunci aplikasi: aktif saat dibuka dingin atau ditinggal lebih dari 1 menit. */
object Kunci {
    const val BATAS_MS = 60_000L
    var ditinggal = 0L
    private val _terkunci = MutableStateFlow(true)
    val terkunci: StateFlow<Boolean> = _terkunci.asStateFlow()
    fun kunci() { _terkunci.value = true }
    fun buka() { _terkunci.value = false }
}

@Composable
fun Aplikasi(w: Wadah, bukaDari: MutableStateFlow<String?>, onAktif: () -> Unit) {
    CompositionLocalProvider(LocalWadah provides w) {
        val status by w.sesi.status.collectAsState()
        val dikurangiPembuka = LocalGerakDikurangi.current
        var pembuka by remember { mutableStateOf(!Pembuka.sudah && !dikurangiPembuka) }
        Box(Modifier.fillMaxSize()) {
        when (status) {
            StatusSesi.KELUAR -> {
                val ctx = LocalContext.current
                LaunchedEffect(Unit) { Sinkron.hentikanSemua(ctx); Kunci.buka() }
                LayarMasuk()
            }
            StatusSesi.PERANGKAT_MENUNGGU -> LayarMenungguHr()
            StatusSesi.AKTIF -> Aktif(w, bukaDari, onAktif)
        }
        if (pembuka) LayarPembuka { Pembuka.sudah = true; pembuka = false }
        }
    }
}

@Composable
private fun Aktif(w: Wadah, bukaDari: MutableStateFlow<String?>, onAktif: () -> Unit) {
    var adaPin by remember { mutableStateOf(w.sesi.adaPin) }
    if (!adaPin) {
        LayarBuatPin { adaPin = true; Kunci.buka() }
        return
    }
    val terkunci by Kunci.terkunci.collectAsState()
    if (terkunci) {
        LayarKunci { Kunci.buka() }
        return
    }
    val b by w.repo.beranda.collectAsState()
    val muat by w.repo.status.collectAsState()
    val ctx = LocalContext.current
    val cakupan = rememberCoroutineScope()
    LaunchedEffect(Unit) {
        onAktif()
        Sinkron.jadwalkanBerkala(ctx)
        w.repo.segarkan()
        // Coba kirim langsung; antrean WorkManager tetap jadi cadangan bila gagal.
        if (!Sinkron.kirimLangsung(ctx)) Sinkron.mintaKirim(ctx)
    }
    val data = b
    if (data == null) {
        LayarMuatAwal(if (muat.memuat) null else muat.galat) { cakupan.launch { w.repo.segarkan() } }
        return
    }

    // Persetujuan data pribadi & wajah wajib sebelum memakai fitur lapangan.
    var pdpOk by remember { mutableStateOf(data.profil.pdpDisetujui || w.sesi.pdpDisetujuiLokal) }
    if (!pdpOk) {
        LayarPdp { pdpOk = true }
        return
    }
    // Dihitung ulang saat data server terbaru tiba (data cache bisa belum memuat wajah).
    var wajahOk by remember(data.profil.wajah.size) {
        val lokal = w.sesi.wajahTersimpan()
        if (lokal.size < 3 && data.profil.wajah.size >= 3) {
            // Pasang ulang aplikasi: pulihkan ciri wajah dari server.
            data.profil.wajah.forEach { v -> w.sesi.simpanWajah(v.sudut, v.embedding.toFloatArray()) }
        }
        mutableStateOf(w.sesi.wajahTersimpan().size >= 3)
    }
    if (!wajahOk) {
        LayarDaftarWajah { wajahOk = true }
        return
    }
    Utama(bukaDari)
}

private class Tab(val rute: String, val label: String, val ikon: ImageVector, val ikonAktif: ImageVector)

private val TAB = listOf(
    Tab("beranda", "Beranda", Icons.Outlined.Home, Icons.Filled.Home),
    Tab("laporan_tab", "Laporan", Icons.AutoMirrored.Outlined.Assignment, Icons.AutoMirrored.Filled.Assignment),
    Tab("k3", "K3", Icons.Outlined.Shield, Icons.Filled.Shield),
    Tab("lainnya", "Lainnya", Icons.Outlined.GridView, Icons.Filled.GridView),
)
private val RUTE_TAB = TAB.map { it.rute }.toSet()

/**
 * Tab bar menempel di bawah: sorot biru muda bersudut meluncur dengan pegas ke tab aktif, ikon berganti terisi dan memantul.
 * Tombol Absen di tengah menonjol bulat bergradien dan berdenyut selama belum absen hari ini.
 */
@Composable
private fun BilahTab(rute: String?, perluAbsen: Boolean, pilih: (String) -> Unit, absen: () -> Unit) {
    val slot = listOf(TAB[0].rute, TAB[1].rute, "absen", TAB[2].rute, TAB[3].rute)
    val indeks = slot.indexOf(rute).coerceAtLeast(0)
    val dikurangi = LocalGerakDikurangi.current
    val posisi by animateFloatAsState(indeks.toFloat(), if (dikurangi) tween(0) else spring(dampingRatio = 0.72f, stiffness = Spring.StiffnessMediumLow), label = "pilTab")
    Box(Modifier.fillMaxWidth().background(Color.White).navigationBarsPadding().padding(top = 14.dp)) {
        Box(Modifier.align(Alignment.TopCenter).offset(y = (-14).dp).fillMaxWidth().height(1.dp).background(Warna.Garis))
        BoxWithConstraints(
            Modifier.fillMaxWidth().height(60.dp).background(Color.White),
        ) {
            val lebarSlot = maxWidth / 5
            // Penanda tab aktif: garis biru tipis di puncak tab, meluncur dengan pegas (tanpa kotak/pil).
            Box(
                Modifier.offset(x = lebarSlot * posisi + lebarSlot / 2 - 12.dp, y = 0.dp).size(24.dp, 2.dp)
                    .graphicsLayer { alpha = if (indeks == 2) 0f else 1f }
                    .background(Warna.Biru),
            )
            Row(Modifier.fillMaxSize().selectableGroup(), verticalAlignment = Alignment.CenterVertically) {
                TAB.take(2).forEach { ItemTab(it, rute == it.rute, Modifier.weight(1f)) { pilih(it.rute) } }
                Spacer(Modifier.weight(1f))
                TAB.drop(2).forEach { ItemTab(it, rute == it.rute, Modifier.weight(1f)) { pilih(it.rute) } }
            }
        }
        TombolAbsenTengah(perluAbsen, Modifier.align(Alignment.TopCenter).offset(y = (-30).dp), absen)
    }
}

@Composable
private fun ItemTab(t: Tab, aktif: Boolean, modifier: Modifier, onClick: () -> Unit) {
    val dikurangi = LocalGerakDikurangi.current
    val pantul = remember { Animatable(1f) }
    LaunchedEffect(aktif) {
        if (aktif && !dikurangi) { pantul.snapTo(0.7f); pantul.animateTo(1f, spring(dampingRatio = 0.4f, stiffness = Spring.StiffnessMedium)) }
    }
    val warna by animateColorAsState(if (aktif) Warna.Biru else Color(0xFF8A96A8), tween(Gerak.CEPAT), label = "warnaTab")
    Column(
        modifier.fillMaxHeight().selectable(aktif, interactionSource = remember { MutableInteractionSource() }, indication = null, role = Role.Tab, onClick = onClick),
        horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center,
    ) {
        AnimatedContent(aktif, transitionSpec = { fadeIn(tween(Gerak.CEPAT)) togetherWith fadeOut(tween(Gerak.TEKAN)) }, label = "ikonTab") { a ->
            Icon(if (a) t.ikonAktif else t.ikon, null, tint = warna, modifier = Modifier.size(24.dp).graphicsLayer { scaleX = pantul.value; scaleY = pantul.value })
        }
        Text(
            t.label, style = MaterialTheme.typography.labelSmall.copy(fontSize = 10.5.sp, lineHeight = 13.sp),
            fontWeight = if (aktif) androidx.compose.ui.text.font.FontWeight.SemiBold else androidx.compose.ui.text.font.FontWeight.Medium,
            color = warna, modifier = Modifier.padding(top = 2.dp),
        )
    }
}

/** Tombol Absen bulat bergradien biru di tengah; cincin berdenyut mengajak absen selama belum absen. */
@Composable
private fun TombolAbsenTengah(perluAbsen: Boolean, modifier: Modifier, onClick: () -> Unit) {
    val sumber = remember { MutableInteractionSource() }
    val dikurangi = LocalGerakDikurangi.current
    // Tanpa denyut: tombol cukup menonjol; titik oranye statis menandai belum absen.
    val denyut = 0f
    Column(modifier, horizontalAlignment = Alignment.CenterHorizontally) {
        Box(contentAlignment = Alignment.Center, modifier = Modifier.size(64.dp)) {
            if (denyut > 0f) {
                Box(
                    Modifier.size(58.dp).graphicsLayer { scaleX = 1f + denyut * 0.45f; scaleY = 1f + denyut * 0.45f; alpha = (1f - denyut) * 0.55f }
                        .clip(CircleShape).background(Warna.Biru),
                )
            }
            Box(
                Modifier.size(58.dp).efekTekan(sumber, 0.88f)
                    .shadow(10.dp, CircleShape, ambientColor = Warna.Navy, spotColor = Warna.Navy)
                    .clip(CircleShape).background(Warna.Biru)
                    .border(3.dp, Color.White, CircleShape)
                    .clickable(interactionSource = sumber, indication = null, role = Role.Button, onClickLabel = "Buka absen", onClick = onClick),
                contentAlignment = Alignment.Center,
            ) {
                Icon(Icons.Rounded.Fingerprint, null, tint = Color.White, modifier = Modifier.size(28.dp).ikonBersama("absen"))
            }
            if (perluAbsen) Box(Modifier.align(Alignment.TopEnd).offset(x = (-6).dp, y = 6.dp).size(12.dp).clip(CircleShape).background(Color(0xFFF59E0B)).border(2.dp, Color.White, CircleShape))
        }
        Text("Absen", style = MaterialTheme.typography.labelSmall.copy(fontSize = 10.5.sp, lineHeight = 13.sp), fontWeight = androidx.compose.ui.text.font.FontWeight.SemiBold, color = Warna.Biru)
    }
}

/** true bila perpindahan terjadi antar-tab (bukan dorong layar baru). */
private fun AnimatedContentTransitionScope<NavBackStackEntry>.antarTab() =
    initialState.destination.route in RUTE_TAB && targetState.destination.route in RUTE_TAB

@OptIn(ExperimentalSharedTransitionApi::class)
@Composable
private fun Utama(bukaDari: MutableStateFlow<String?>) {
    val nav = rememberNavController()
    val navApi = remember(nav) { NavApi(nav) }
    val dari by bukaDari.collectAsState()
    LaunchedEffect(dari) {
        dari?.let { navApi.buka(it); bukaDari.value = null }
    }
    val entri by nav.currentBackStackEntryAsState()
    val rute = entri?.destination?.route
    val tabAktif = TAB.any { it.rute == rute }

    CompositionLocalProvider(LocalNav provides navApi) {
        Box(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background)) {
            Box(Modifier.fillMaxSize()) {
                val dikurangi = LocalGerakDikurangi.current
                SharedTransitionLayout { CompositionLocalProvider(LocalTransisiBersama provides this) {
                NavHost(
                    nav, startDestination = "beranda",
                    // Gaya iOS: layar baru masuk penuh dari kanan, layar lama bergeser sepertiga ke kiri (paralaks)
                    // dan sedikit meredup; kembali kebalikannya. Pindah tab cukup pudar singkat seperti tab bar iOS.
                    enterTransition = {
                        when {
                            dikurangi -> fadeIn(tween(Gerak.CEPAT))
                            antarTab() -> fadeIn(tween(Gerak.CEPAT))
                            else -> slideInHorizontally(tween(Gerak.DORONG, easing = Gerak.Ios)) { it }
                        }
                    },
                    exitTransition = {
                        when {
                            dikurangi || antarTab() -> fadeOut(tween(Gerak.TEKAN))
                            else -> slideOutHorizontally(tween(Gerak.DORONG, easing = Gerak.Ios)) { -it / 3 } + fadeOut(tween(Gerak.DORONG), targetAlpha = 0.55f)
                        }
                    },
                    popEnterTransition = {
                        if (dikurangi) fadeIn(tween(Gerak.CEPAT))
                        else slideInHorizontally(tween(Gerak.DORONG, easing = Gerak.Ios)) { -it / 3 } + fadeIn(tween(Gerak.DORONG), initialAlpha = 0.55f)
                    },
                    popExitTransition = {
                        if (dikurangi) fadeOut(tween(Gerak.CEPAT))
                        else slideOutHorizontally(tween(Gerak.DORONG, easing = Gerak.Ios)) { it }
                    },
                ) {
                    layar("beranda") { LayarBeranda() }
                    layar("laporan_tab") { LayarTabLaporan() }
                    layar("k3") { LayarTabK3() }
                    layar("lainnya") { LayarLainnya() }
                    layar("notifikasi") { LayarNotifikasi() }
                    layar("akun") { LayarAkun() }
                    layar("keluar") { LayarAkun(mulaiKeluar = true) }
                    layar("absen") { LayarAbsen() }
                    layar("laporan") { LayarLaporan(null) }
                    layar("laporan/{id}") { LayarLaporan(it.arguments?.getString("id")) }
                    layar("periksa") { LayarPeriksa() }
                    layar("absen_tim") { LayarAbsenTim() }
                    layar("timesheet") { LayarTimesheet() }
                    layar("temuan") { LayarTemuan() }
                    layar("fit") { LayarFitToWork() }
                    layar("tbm") { LayarTbm() }
                    layar("izin_kerja") { LayarIzinKerja() }
                    layar("sos") { LayarSos() }
                    layar("insiden") { LayarInsiden() }
                    layar("inspeksi") { LayarInspeksi() }
                    layar("uji") { LayarUji() }
                    layar("alat") { LayarAlat() }
                    layar("padam") { LayarPadam() }
                    layar("bast") { LayarBast() }
                    layar("survei") { LayarSurvei() }
                    layar("reimburse") { LayarReimburse() }
                    layar("pengajuan") { LayarPengajuan() }
                    layar("persetujuan") { LayarPersetujuan() }
                    layar("jadwal") { LayarJadwal() }
                    layar("slip") { LayarSlip() }
                    layar("kasbon") { LayarKasbon() }
                    layar("dana") { LayarDanaSite() }
                    layar("kartu") { LayarKartu() }
                    layar("bantuan") { LayarBantuan() }
                    layar("antrean") { LayarAntrean() }
                }
                } }
            }
            if (tabAktif) {
                // Tanpa denyut di tombol Absen: ikon tetap polos.
                val perluAbsen = false
                Box(Modifier.align(Alignment.BottomCenter)) {
                    BilahTab(rute, perluAbsen, pilih = { navApi.tab(it) }, absen = { navApi.buka("absen") })
                }
            }
        }
    }
}

@OptIn(ExperimentalSharedTransitionApi::class)
private fun NavGraphBuilder.layar(rute: String, isi: @Composable (NavBackStackEntry) -> Unit) = composable(rute) { e ->
    CompositionLocalProvider(
        LocalLingkupLayar provides this,
        LocalRuteLayar provides rute.substringBefore('/'),
        LocalDiTab provides TAB.any { it.rute == rute },
    ) { isi(e) }
}

private class NavApi(private val nav: NavHostController) : Nav {
    override fun buka(rute: String) { nav.navigate(rute) { launchSingleTop = true } }
    override fun kembali() { if (!nav.popBackStack()) nav.navigate("beranda") }
    override fun keBeranda() { nav.popBackStack("beranda", inclusive = false) }
    fun tab(rute: String) {
        nav.navigate(rute) {
            popUpTo("beranda") { saveState = true }
            launchSingleTop = true
            restoreState = true
        }
    }
}
