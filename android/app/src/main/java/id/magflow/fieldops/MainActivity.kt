package id.magflow.fieldops

import android.Manifest
import android.content.pm.PackageManager
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Scaffold
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.core.content.ContextCompat
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import id.magflow.fieldops.data.remote.ApprovalCardItem
import id.magflow.fieldops.data.remote.ToolItem
import id.magflow.fieldops.data.sync.SyncFieldOpsWorker
import id.magflow.fieldops.ui.components.MagflowBottomNav
import id.magflow.fieldops.ui.screens.AccountScreen
import id.magflow.fieldops.ui.screens.AttendanceScreen
import id.magflow.fieldops.ui.screens.HomeScreen
import id.magflow.fieldops.ui.screens.K3Screen
import id.magflow.fieldops.ui.screens.LoginScreen
import id.magflow.fieldops.ui.screens.MoreMenuScreen
import id.magflow.fieldops.ui.screens.ReportScreen
import id.magflow.fieldops.ui.screens.RequestAndApprovalScreen
import id.magflow.fieldops.ui.screens.TestingToolsScreen
import id.magflow.fieldops.ui.theme.MagflowTheme
import id.magflow.fieldops.util.FieldHardware
import id.magflow.fieldops.util.GpsReading
import kotlinx.coroutines.launch

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val app = application as MagflowApplication
        setContent {
            MagflowTheme {
                MagflowRootApp(app)
            }
        }
    }
}

@Composable
private fun MagflowRootApp(app: MagflowApplication) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val navController = rememberNavController()
    var loggedIn by remember { mutableStateOf(app.api.isLoggedIn()) }

    if (!loggedIn) {
        LoginScreen(
            api = app.api,
            onAuthenticated = { loggedIn = true },
        )
        return
    }

    var profile by remember { mutableStateOf(app.api.cachedProfile()) }
    var approvals by remember { mutableStateOf<List<ApprovalCardItem>>(emptyList()) }
    var tools by remember { mutableStateOf<List<ToolItem>>(emptyList()) }
    var gps by remember { mutableStateOf<GpsReading?>(null) }
    val pendingSync by app.db.dao().observePendingCount().collectAsState(initial = 0)

    var hasLocPerm by remember {
        mutableStateOf(
            ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
        )
    }
    val locLauncher = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
        hasLocPerm = granted
    }

    fun refreshAll() {
        scope.launch {
            SyncFieldOpsWorker.enqueueNow(context)
            app.api.fetchBootstrap().onSuccess { (p, apps, tls) ->
                profile = p
                approvals = apps
                tools = tls
            }
            if (hasLocPerm) {
                gps = FieldHardware.readLiveGps(context, profile.siteLat, profile.siteLng, profile.siteRadiusMeters)
            }
        }
    }

    LaunchedEffect(hasLocPerm) {
        if (!hasLocPerm) {
            locLauncher.launch(Manifest.permission.ACCESS_FINE_LOCATION)
        }
        refreshAll()
    }

    val backStack by navController.currentBackStackEntryAsState()
    val currentRoute = backStack?.destination?.route ?: "beranda"
    val showBottomBar = currentRoute in setOf("beranda", "laporan", "k3", "lainnya")

    Scaffold(
        bottomBar = {
            if (showBottomBar) {
                MagflowBottomNav(
                    currentRoute = currentRoute,
                    onNavigate = { target ->
                        navController.navigate(target) {
                            popUpTo("beranda") { saveState = true }
                            launchSingleTop = true
                            restoreState = true
                        }
                    },
                )
            }
        }
    ) { innerPadding ->
        Box(modifier = Modifier.fillMaxSize().padding(innerPadding)) {
            NavHost(navController = navController, startDestination = "beranda") {
                composable("beranda") {
                    HomeScreen(
                        profile = profile,
                        gps = gps,
                        pendingSyncCount = pendingSync,
                        onRefresh = { refreshAll() },
                        onNavigate = { route -> navController.navigate(route) { launchSingleTop = true } },
                    )
                }
                composable("absen") {
                    AttendanceScreen(
                        profile = profile,
                        gps = gps,
                        db = app.db,
                        onRefreshGps = {
                            scope.launch {
                                if (hasLocPerm) {
                                    gps = FieldHardware.readLiveGps(context, profile.siteLat, profile.siteLng, profile.siteRadiusMeters)
                                } else {
                                    locLauncher.launch(Manifest.permission.ACCESS_FINE_LOCATION)
                                }
                            }
                        },
                        onBack = { navController.popBackStack() },
                    )
                }
                composable("laporan") {
                    ReportScreen(
                        profile = profile,
                        gps = gps,
                        db = app.db,
                        onDoneHome = { navController.navigate("beranda") { popUpTo("beranda") { inclusive = true } } },
                    )
                }
                composable("k3") {
                    K3Screen(
                        profile = profile,
                        gps = gps,
                        db = app.db,
                        onDoneHome = { navController.navigate("beranda") { popUpTo("beranda") { inclusive = true } } },
                    )
                }
                composable("uji") {
                    TestingToolsScreen(
                        profile = profile,
                        tools = tools,
                        db = app.db,
                        onBack = { navController.popBackStack() },
                    )
                }
                composable("pengajuan") {
                    RequestAndApprovalScreen(
                        initialTab = "pengajuan",
                        approvals = approvals,
                        db = app.db,
                        onBack = { navController.popBackStack() },
                    )
                }
                composable("setuju") {
                    RequestAndApprovalScreen(
                        initialTab = "setuju",
                        approvals = approvals,
                        db = app.db,
                        onBack = { navController.popBackStack() },
                    )
                }
                composable("akun") {
                    AccountScreen(
                        profile = profile,
                        pendingSyncCount = pendingSync,
                        onForceSync = { refreshAll() },
                        onLogout = {
                            app.api.logout()
                            loggedIn = false
                        },
                        onBack = { navController.popBackStack() },
                    )
                }
                composable("lainnya") {
                    MoreMenuScreen(
                        pendingSyncCount = pendingSync,
                        onNavigate = { route -> navController.navigate(route) { launchSingleTop = true } },
                        onLogout = {
                            app.api.logout()
                            loggedIn = false
                        },
                    )
                }
            }
        }
    }
}
