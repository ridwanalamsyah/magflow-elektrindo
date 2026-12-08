import java.util.Properties

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("org.jetbrains.kotlin.plugin.compose")
    id("org.jetbrains.kotlin.plugin.serialization")
    id("com.google.devtools.ksp")
}

// Kunci rilis: dari variabel lingkungan (CI) atau android/keystore.properties (lokal). Tidak pernah di-commit.
val keystoreProps = Properties().apply {
    val f = rootProject.file("keystore.properties")
    if (f.exists()) f.inputStream().use { load(it) }
}
fun kunci(nama: String, env: String): String? = System.getenv(env) ?: keystoreProps.getProperty(nama)
val adaKunciRilis = kunci("storeFile", "MAGFLOW_KEYSTORE") != null

android {
    namespace = "id.magflow.fieldops"
    compileSdk = 35

    defaultConfig {
        applicationId = "id.magflow.fieldops"
        minSdk = 26
        targetSdk = 35
        versionCode = (System.getenv("MAGFLOW_VERSION_CODE") ?: "320").toInt()
        versionName = System.getenv("MAGFLOW_VERSION_NAME") ?: "3.2.0"
        buildConfigField("String", "API_BASE_URL", "\"https://magflow-elektrindo.vercel.app\"")
        vectorDrawables { useSupportLibrary = true }
    }

    signingConfigs {
        if (adaKunciRilis) {
            create("release") {
                storeFile = file(kunci("storeFile", "MAGFLOW_KEYSTORE")!!)
                storePassword = kunci("storePassword", "MAGFLOW_KEYSTORE_PASSWORD")
                keyAlias = kunci("keyAlias", "MAGFLOW_KEY_ALIAS")
                keyPassword = kunci("keyPassword", "MAGFLOW_KEY_PASSWORD")
                enableV1Signing = false // minSdk 26 hanya memakai skema v2/v3
                enableV2Signing = true
                enableV3Signing = true
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
            vcsInfo.include = false
            if (adaKunciRilis) signingConfig = signingConfigs.getByName("release")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }

    buildFeatures {
        compose = true
        buildConfig = true
    }

    packaging {
        // Berkas versi pustaka & metadata build tidak dibutuhkan saat berjalan dan tidak tercakup tanda tangan v1.
        resources {
            excludes += setOf(
                "/META-INF/{AL2.0,LGPL2.1}", "/META-INF/*.kotlin_module", "DebugProbesKt.bin",
                "/META-INF/*.version", "/META-INF/com/android/build/gradle/app-metadata.properties",
            )
        }
        // Pustaka native tidak dikompres & diselaraskan 16 KB (wajib Android 15+ halaman 16 KB).
        jniLibs { useLegacyPackaging = false }
    }

    lint {
        abortOnError = true
        checkReleaseBuilds = true
        // ObsoleteSdkInt: aapt2 tetap mewajibkan ikon adaptif di mipmap-anydpi-v26 walau minSdk 26.
        disable += setOf("MissingTranslation", "GradleDependency", "NewerVersionAvailable", "AndroidGradlePluginVersion", "OldTargetApi", "ObsoleteSdkInt")
        warningsAsErrors = true
    }
}

ksp {
    arg("room.schemaLocation", "$projectDir/schemas")
}

dependencies {
    val composeBom = platform("androidx.compose:compose-bom:2024.12.01")
    implementation(composeBom)
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.activity:activity-compose:1.9.3")
    implementation("androidx.fragment:fragment-ktx:1.8.5")
    implementation("androidx.lifecycle:lifecycle-runtime-compose:2.8.7")
    implementation("androidx.lifecycle:lifecycle-process:2.8.7")
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.compose.material:material-icons-extended")
    implementation("androidx.navigation:navigation-compose:2.8.5")

    val cameraX = "1.4.1"
    implementation("androidx.camera:camera-core:$cameraX")
    implementation("androidx.camera:camera-camera2:$cameraX")
    implementation("androidx.camera:camera-lifecycle:$cameraX")
    implementation("androidx.camera:camera-view:$cameraX")
    implementation("androidx.exifinterface:exifinterface:1.3.7")

    // ML Kit lewat Google Play services: model diunduh sistem, APK tanpa pustaka native.
    implementation("com.google.android.gms:play-services-mlkit-face-detection:17.1.0")
    implementation("com.google.android.gms:play-services-mlkit-barcode-scanning:18.3.1")
    implementation("com.google.android.gms:play-services-location:21.3.0")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-play-services:1.9.0")

    val room = "2.6.1"
    implementation("androidx.room:room-runtime:$room")
    implementation("androidx.room:room-ktx:$room")
    ksp("androidx.room:room-compiler:$room")

    implementation("androidx.work:work-runtime-ktx:2.10.0")
    implementation("androidx.biometric:biometric:1.1.0")

    implementation("com.squareup.okhttp3:okhttp:4.12.0")
    implementation("org.jetbrains.kotlinx:kotlinx-serialization-json:1.7.3")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.9.0")
    implementation("com.google.zxing:core:3.5.3")

    testImplementation("junit:junit:4.13.2")
}
