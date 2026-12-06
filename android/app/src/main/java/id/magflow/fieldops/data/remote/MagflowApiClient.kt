package id.magflow.fieldops.data.remote

import android.content.Context
import id.magflow.fieldops.BuildConfig
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.Cookie
import okhttp3.CookieJar
import okhttp3.HttpUrl
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.MultipartBody
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.asRequestBody
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.util.concurrent.TimeUnit

data class EmployeeProfile(
    val id: String = "",
    val nik: String = "MEP-0142",
    val nama: String = "Teknisi Lapangan",
    val jabatan: String = "Teknisi Testing & Commissioning",
    val noHp: String = "",
    val siteNama: String = "GI 150 kV Sukarame",
    val siteBay: String = "Bay trafo 2 · Shift 07.30 sampai 16.30",
    val siteLat: Double = -5.3794,
    val siteLng: Double = 105.2953,
    val siteRadiusMeters: Int = 200,
    val hariMasukBulanIni: Int = 20,
    val jamLemburBulanIni: Int = 18,
    val sisaCuti: Int = 8,
    val sertifikatAktif: String = "AK3 Listrik · Berlaku",
)

data class ApprovalCardItem(
    val id: String,
    val jenis: String,
    val pemohon: String,
    val rincian: String,
    val waktu: String,
)

data class ToolItem(
    val kode: String,
    val nama: String,
    val kalibrasiSampai: String,
    val status: String,
)

class PersistentCookieJar(context: Context) : CookieJar {
    private val prefs = context.getSharedPreferences("magflow_cookies_v2", Context.MODE_PRIVATE)
    private val cache = mutableMapOf<String, MutableList<Cookie>>()

    init {
        prefs.all.forEach { (host, raw) ->
            val str = raw as? String ?: return@forEach
            val arr = runCatching { JSONArray(str) }.getOrNull() ?: return@forEach
            val list = mutableListOf<Cookie>()
            for (i in 0 until arr.length()) {
                val obj = arr.optJSONObject(i) ?: continue
                val c = Cookie.Builder()
                    .name(obj.optString("name"))
                    .value(obj.optString("value"))
                    .domain(obj.optString("domain", host))
                    .path(obj.optString("path", "/"))
                    .apply {
                        if (obj.optBoolean("secure", true)) secure()
                        if (obj.optBoolean("httpOnly", true)) httpOnly()
                    }
                    .build()
                list.add(c)
            }
            cache[host] = list
        }
    }

    @Synchronized
    override fun saveFromResponse(url: HttpUrl, cookies: List<Cookie>) {
        val host = url.host
        val existing = cache.getOrPut(host) { mutableListOf() }
        cookies.forEach { incoming ->
            existing.removeAll { it.name == incoming.name && it.path == incoming.path }
            if (incoming.value.isNotEmpty()) {
                existing.add(incoming)
            }
        }
        val arr = JSONArray()
        existing.forEach { c ->
            arr.put(
                JSONObject()
                    .put("name", c.name)
                    .put("value", c.value)
                    .put("domain", c.domain)
                    .put("path", c.path)
                    .put("secure", c.secure)
                    .put("httpOnly", c.httpOnly)
            )
        }
        prefs.edit().putString(host, arr.toString()).apply()
    }

    @Synchronized
    override fun loadForRequest(url: HttpUrl): List<Cookie> {
        return cache[url.host]?.toList() ?: emptyList()
    }

    @Synchronized
    fun clear() {
        cache.clear()
        prefs.edit().clear().apply()
    }
}

class MagflowApiClient(context: Context) {
    private val cookieJar = PersistentCookieJar(context)
    private val prefs = context.getSharedPreferences("magflow_session_v2", Context.MODE_PRIVATE)
    private val jsonType = "application/json; charset=utf-8".toMediaType()
    private val baseUrl = BuildConfig.API_BASE_URL.trimEnd('/')

    private val client = OkHttpClient.Builder()
        .cookieJar(cookieJar)
        .connectTimeout(20, TimeUnit.SECONDS)
        .readTimeout(25, TimeUnit.SECONDS)
        .writeTimeout(30, TimeUnit.SECONDS)
        .build()

    fun isLoggedIn(): Boolean = prefs.getBoolean("logged_in", false)
    fun savedPin(): String = prefs.getString("pin", "") ?: ""
    fun hasFaceConsent(): Boolean = prefs.getBoolean("face_consent", false)
    fun savedPhone(): String = prefs.getString("no_hp", "") ?: ""

    fun saveSession(noHp: String, nama: String, pin: String? = null) {
        prefs.edit()
            .putBoolean("logged_in", true)
            .putString("no_hp", noHp)
            .putString("nama", nama)
            .apply { if (!pin.isNullOrEmpty()) putString("pin", pin) }
            .apply()
    }

    fun savePinAndConsent(pin: String, consent: Boolean) {
        prefs.edit()
            .putString("pin", pin)
            .putBoolean("face_consent", consent)
            .apply()
    }

    fun logout() {
        cookieJar.clear()
        prefs.edit().clear().apply()
    }

    fun cachedProfile(): EmployeeProfile {
        return EmployeeProfile(
            id = prefs.getString("emp_id", "") ?: "",
            nik = prefs.getString("emp_nik", "MEP-0142") ?: "MEP-0142",
            nama = prefs.getString("nama", "Teknisi Lapangan") ?: "Teknisi Lapangan",
            jabatan = prefs.getString("jabatan", "Teknisi Testing & Commissioning") ?: "Teknisi Testing & Commissioning",
            noHp = prefs.getString("no_hp", "") ?: "",
            siteNama = prefs.getString("site_nama", "GI 150 kV Sukarame") ?: "GI 150 kV Sukarame",
            siteLat = prefs.getFloat("site_lat", -5.3794f).toDouble(),
            siteLng = prefs.getFloat("site_lng", 105.2953f).toDouble(),
            siteRadiusMeters = prefs.getInt("site_radius", 200),
        )
    }

    suspend fun requestOtp(noHp: String): Result<String> = withContext(Dispatchers.IO) {
        runCatching {
            val body = JSONObject().put("noHp", noHp).toString().toRequestBody(jsonType)
            val req = Request.Builder().url("$baseUrl/api/auth/otp").post(body).build()
            client.newCall(req).execute().use { resp ->
                val text = resp.body?.string().orEmpty()
                val obj = runCatching { JSONObject(text) }.getOrNull()
                if (!resp.isSuccessful) {
                    throw IllegalStateException(obj?.optString("galat").orEmpty().ifBlank { "Gagal mengirim kode OTP." })
                }
                "Kode verifikasi terkirim ke WhatsApp Anda."
            }
        }
    }

    suspend fun verifyOtp(noHp: String, kode: String): Result<String> = withContext(Dispatchers.IO) {
        runCatching {
            val body = JSONObject().put("noHp", noHp).put("kode", kode).toString().toRequestBody(jsonType)
            val req = Request.Builder().url("$baseUrl/api/auth/verifikasi").post(body).build()
            client.newCall(req).execute().use { resp ->
                val text = resp.body?.string().orEmpty()
                val obj = runCatching { JSONObject(text) }.getOrNull()
                if (!resp.isSuccessful || obj?.optBoolean("ok") != true) {
                    throw IllegalStateException(obj?.optString("galat").orEmpty().ifBlank { "Verifikasi gagal." })
                }
                val nama = obj.optString("nama", "Teknisi Lapangan")
                saveSession(noHp, nama)
                nama
            }
        }
    }

    suspend fun fetchBootstrap(): Result<Triple<EmployeeProfile, List<ApprovalCardItem>, List<ToolItem>>> =
        withContext(Dispatchers.IO) {
            runCatching {
                val req = Request.Builder().url("$baseUrl/api/db/bootstrap").get().build()
                client.newCall(req).execute().use { resp ->
                    val text = resp.body?.string().orEmpty()
                    if (!resp.isSuccessful) {
                        throw IllegalStateException("Sesi perlu diperbarui (HTTP ${resp.code})")
                    }
                    val root = JSONObject(text)
                    val f1 = root.optJSONObject("fase1")
                    val profilObj = f1?.optJSONObject("profilAktif")
                    val sitesArr = f1?.optJSONArray("sitesRingkas")
                    val firstSite = if (sitesArr != null && sitesArr.length() > 0) sitesArr.optJSONObject(0) else null

                    val profile = EmployeeProfile(
                        id = profilObj?.optString("id").orEmpty(),
                        nik = profilObj?.optString("nik").orEmpty().ifBlank { "MEP-0142" },
                        nama = profilObj?.optString("nama").orEmpty().ifBlank { cachedProfile().nama },
                        jabatan = profilObj?.optString("jabatan").orEmpty().ifBlank { "Teknisi Testing & Commissioning" },
                        noHp = cachedProfile().noHp,
                        siteNama = firstSite?.optString("nama").orEmpty().ifBlank { "GI 150 kV Sukarame" },
                        siteLat = firstSite?.optDouble("lat", -5.3794) ?: -5.3794,
                        siteLng = firstSite?.optDouble("lng", 105.2953) ?: 105.2953,
                        siteRadiusMeters = firstSite?.optInt("radius_m", 200) ?: 200,
                    )

                    prefs.edit()
                        .putString("emp_id", profile.id)
                        .putString("emp_nik", profile.nik)
                        .putString("nama", profile.nama)
                        .putString("jabatan", profile.jabatan)
                        .putString("site_nama", profile.siteNama)
                        .putFloat("site_lat", profile.siteLat.toFloat())
                        .putFloat("site_lng", profile.siteLng.toFloat())
                        .putInt("site_radius", profile.siteRadiusMeters)
                        .apply()

                    val approvals = mutableListOf<ApprovalCardItem>()
                    val appArr = f1?.optJSONArray("persetujuan")
                    if (appArr != null) {
                        for (i in 0 until appArr.length()) {
                            val a = appArr.optJSONObject(i) ?: continue
                            if (a.optString("status") == "menunggu") {
                                approvals.add(
                                    ApprovalCardItem(
                                        id = a.optString("id"),
                                        jenis = a.optString("jenis", "Pengajuan"),
                                        pemohon = a.optString("pemohon", "Tim Lapangan"),
                                        rincian = a.optString("rincian", "-"),
                                        waktu = a.optString("waktu", "Hari ini"),
                                    )
                                )
                            }
                        }
                    }

                    val tools = mutableListOf<ToolItem>()
                    val f23 = root.optJSONObject("fase23")
                    val eqArr = f23?.optJSONArray("alatUji")
                    if (eqArr != null) {
                        for (i in 0 until eqArr.length()) {
                            val t = eqArr.optJSONObject(i) ?: continue
                            tools.add(
                                ToolItem(
                                    kode = t.optString("kode", "MEP-AU-00${i + 1}"),
                                    nama = t.optString("nama", "Alat Uji"),
                                    kalibrasiSampai = t.optString("kalibrasiSampai", "-"),
                                    status = t.optString("status", "Tersedia"),
                                )
                            )
                        }
                    }
                    Triple(profile, approvals, tools)
                }
            }
        }

    suspend fun uploadPhoto(file: File, folder: String): Result<String> = withContext(Dispatchers.IO) {
        runCatching {
            val body = MultipartBody.Builder()
                .setType(MultipartBody.FORM)
                .addFormDataPart("folder", folder)
                .addFormDataPart("file", file.name, file.asRequestBody("image/jpeg".toMediaType()))
                .build()
            val req = Request.Builder().url("$baseUrl/api/media/upload").post(body).build()
            client.newCall(req).execute().use { resp ->
                val text = resp.body?.string().orEmpty()
                val obj = runCatching { JSONObject(text) }.getOrNull()
                if (!resp.isSuccessful || obj?.optBoolean("ok") != true) {
                    throw IllegalStateException(obj?.optString("galat").orEmpty().ifBlank { "Gagal unggah foto." })
                }
                obj.optString("url")
            }
        }
    }

    suspend fun sendMutation(aksi: String, payload: JSONObject): Result<JSONObject> = withContext(Dispatchers.IO) {
        runCatching {
            val reqJson = JSONObject().put("aksi", aksi).put("data", payload)
            val req = Request.Builder()
                .url("$baseUrl/api/db/mutasi")
                .post(reqJson.toString().toRequestBody(jsonType))
                .build()
            client.newCall(req).execute().use { resp ->
                val text = resp.body?.string().orEmpty()
                val obj = runCatching { JSONObject(text) }.getOrNull() ?: JSONObject()
                if (!resp.isSuccessful || obj.optBoolean("ok", true).not()) {
                    throw IllegalStateException(obj.optString("galat").orEmpty().ifBlank { "Mutasi ditolak (HTTP ${resp.code})" })
                }
                obj
            }
        }
    }
}
