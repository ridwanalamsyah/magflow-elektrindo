package id.magflow.fieldops.ui

import androidx.compose.animation.core.tween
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
        when (status) {
            StatusSesi.KELUAR -> {
                val ctx = LocalContext.current
                LaunchedEffect(Unit) { Sinkron.hentikanSemua(ctx); Kunci.buka() }
                LayarMasuk()
            }
            StatusSesi.PERANGKAT_MENUNGGU -> LayarMenungguHr()
            StatusSesi.AKTIF -> Aktif(w, bukaDari, onAktif)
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
 * Tab bar: dua tab di kiri, tombol Absen menonjol di tengah (alasan utama membuka aplikasi), dua tab di kanan.
 * Tanpa indikator pil; ikon terisi saat aktif dan memantul kecil saat dipilih.
 */
@Composable
private fun BilahTab(rute: String?, pilih: (String) -> Unit, absen: () -> Unit) {
    Row(
        Modifier.fillMaxWidth().background(Color.White)
            .drawBehind { drawLine(Warna.Garis, androidx.compose.ui.geometry.Offset.Zero, androidx.compose.ui.geometry.Offset(size.width, 0f), 1.dp.toPx()) }
            .navigationBarsPadding().height(58.dp).selectableGroup(),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        TAB.take(2).forEach { ItemTab(it, rute == it.rute, Modifier.weight(1f)) { pilih(it.rute) } }
        TombolAbsenTengah(Modifier.weight(1f), absen)
        TAB.drop(2).forEach { ItemTab(it, rute == it.rute, Modifier.weight(1f)) { pilih(it.rute) } }
    }
}

@Composable
private fun ItemTab(t: Tab, aktif: Boolean, modifier: Modifier, onClick: () -> Unit) {
    val dikurangi = LocalGerakDikurangi.current
    val pantul = remember { Animatable(1f) }
    LaunchedEffect(aktif) {
        if (aktif && !dikurangi) { pantul.snapTo(0.82f); pantul.animateTo(1f, spring(dampingRatio = 0.45f, stiffness = Spring.StiffnessMedium)) }
    }
    val warna by animateColorAsState(if (aktif) Warna.Navy else Color(0xFF8E8E93), tween(Gerak.CEPAT), label = "warnaTab")
    Column(
        modifier.fillMaxHeight().selectable(aktif, interactionSource = remember { MutableInteractionSource() }, indication = null, role = Role.Tab, onClick = onClick),
        horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center,
    ) {
        Icon(if (aktif) t.ikonAktif else t.ikon, null, tint = warna, modifier = Modifier.size(23.dp).graphicsLayer { scaleX = pantul.value; scaleY = pantul.value })
        Text(
            t.label, style = MaterialTheme.typography.labelSmall.copy(fontSize = 10.5.sp, lineHeight = 13.sp),
            fontWeight = if (aktif) androidx.compose.ui.text.font.FontWeight.SemiBold else androidx.compose.ui.text.font.FontWeight.Medium,
            color = warna, modifier = Modifier.padding(top = 3.dp),
        )
    }
}

/** Tombol Absen di tengah tab bar: ubin navy dengan ikon sidik jari; mengecil saat ditekan. */
@Composable
private fun TombolAbsenTengah(modifier: Modifier, onClick: () -> Unit) {
    val sumber = remember { MutableInteractionSource() }
    Column(
        modifier.fillMaxHeight().efekTekan(sumber, 0.92f)
            .clickable(interactionSource = sumber, indication = null, role = Role.Button, onClickLabel = "Buka absen", onClick = onClick),
        horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center,
    ) {
        Box(Modifier.size(width = 46.dp, height = 34.dp).clip(RoundedCornerShape(11.dp)).background(Warna.Navy), contentAlignment = Alignment.Center) {
            Icon(Icons.Outlined.Fingerprint, null, tint = Color.White, modifier = Modifier.size(21.dp))
        }
        Text("Absen", style = MaterialTheme.typography.labelSmall.copy(fontSize = 10.5.sp, lineHeight = 13.sp), color = Warna.Navy, modifier = Modifier.padding(top = 2.dp))
    }
}

/** true bila perpindahan terjadi antar-tab (bukan dorong layar baru). */
private fun AnimatedContentTransitionScope<NavBackStackEntry>.antarTab() =
    initialState.destination.route in RUTE_TAB && targetState.destination.route in RUTE_TAB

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
        Column(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background)) {
            Box(Modifier.weight(1f)) {
                val dikurangi = LocalGerakDikurangi.current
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
                    composable("beranda") { LayarBeranda() }
                    composable("laporan_tab") { LayarTabLaporan() }
                    composable("k3") { LayarTabK3() }
                    composable("lainnya") { LayarLainnya() }
                    composable("notifikasi") { LayarNotifikasi() }
                    composable("akun") { LayarAkun() }
                    composable("keluar") { LayarAkun(mulaiKeluar = true) }
                    composable("absen") { LayarAbsen() }
                    composable("laporan") { LayarLaporan(null) }
                    composable("laporan/{id}") { LayarLaporan(it.arguments?.getString("id")) }
                    composable("periksa") { LayarPeriksa() }
                    composable("absen_tim") { LayarAbsenTim() }
                    composable("timesheet") { LayarTimesheet() }
                    composable("temuan") { LayarTemuan() }
                    composable("fit") { LayarFitToWork() }
                    composable("tbm") { LayarTbm() }
                    composable("izin_kerja") { LayarIzinKerja() }
                    composable("sos") { LayarSos() }
                    composable("insiden") { LayarInsiden() }
                    composable("inspeksi") { LayarInspeksi() }
                    composable("uji") { LayarUji() }
                    composable("alat") { LayarAlat() }
                    composable("padam") { LayarPadam() }
                    composable("bast") { LayarBast() }
                    composable("survei") { LayarSurvei() }
                    composable("reimburse") { LayarReimburse() }
                    composable("pengajuan") { LayarPengajuan() }
                    composable("persetujuan") { LayarPersetujuan() }
                    composable("jadwal") { LayarJadwal() }
                    composable("slip") { LayarSlip() }
                    composable("kasbon") { LayarKasbon() }
                    composable("dana") { LayarDanaSite() }
                    composable("kartu") { LayarKartu() }
                    composable("bantuan") { LayarBantuan() }
                    composable("antrean") { LayarAntrean() }
                }
            }
            if (tabAktif) {
                BilahTab(rute, pilih = { navApi.tab(it) }, absen = { navApi.buka("absen") })
            } else {
                Box(Modifier.navigationBarsPadding())
            }
        }
    }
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
