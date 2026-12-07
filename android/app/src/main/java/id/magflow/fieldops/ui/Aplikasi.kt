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
import androidx.compose.material.icons.outlined.AccountCircle
import androidx.compose.material.icons.outlined.Home
import androidx.compose.material.icons.outlined.Notifications
import androidx.compose.material.icons.outlined.Widgets
import androidx.compose.material3.Badge
import androidx.compose.material3.BadgedBox
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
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
        Sinkron.mintaKirim(ctx)
        w.repo.segarkan()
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
    var wajahOk by remember {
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

private val TAB = listOf(
    Triple("beranda", "Beranda", Icons.Outlined.Home),
    Triple("kerja", "Kerja", Icons.Outlined.Widgets),
    Triple("notifikasi", "Kabar", Icons.Outlined.Notifications),
    Triple("akun", "Akun", Icons.Outlined.AccountCircle),
)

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
    val tabAktif = TAB.any { it.first == rute }
    val belumDibaca = beranda()?.notifikasi?.count { !it.dibaca } ?: 0

    CompositionLocalProvider(LocalNav provides navApi) {
        Column(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background)) {
            Box(Modifier.weight(1f)) {
                NavHost(
                    nav, startDestination = "beranda",
                    enterTransition = { fadeIn(tween(160)) }, exitTransition = { fadeOut(tween(120)) },
                    popEnterTransition = { fadeIn(tween(160)) }, popExitTransition = { fadeOut(tween(120)) },
                ) {
                    composable("beranda") { LayarBeranda() }
                    composable("kerja") { LayarKerja() }
                    composable("notifikasi") { LayarNotifikasi() }
                    composable("akun") { LayarAkun() }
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
                    composable("kartu") { LayarKartu() }
                    composable("bantuan") { LayarBantuan() }
                    composable("antrean") { LayarAntrean() }
                }
            }
            if (tabAktif) {
                NavigationBar(containerColor = Color.White, tonalElevation = 0.dp) {
                    TAB.forEach { (r, label, ikon) ->
                        NavigationBarItem(
                            selected = rute == r,
                            onClick = { navApi.tab(r) },
                            icon = {
                                if (r == "notifikasi" && belumDibaca > 0) BadgedBox(badge = { Badge(containerColor = Warna.Bahaya) { Text("$belumDibaca") } }) { Icon(ikon, null) }
                                else Icon(ikon, null)
                            },
                            label = { Text(label, style = MaterialTheme.typography.labelSmall) },
                            colors = NavigationBarItemDefaults.colors(
                                selectedIconColor = Warna.Biru, selectedTextColor = Warna.Biru,
                                indicatorColor = Warna.BiruMuda, unselectedIconColor = Warna.TeksSamar, unselectedTextColor = Warna.TeksSamar,
                            ),
                        )
                    }
                }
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
