# Audit Forensik Tahap 1 — Ekosistem PT. Magflow Elektrindo Persada

Tanggal audit: 7 Desember 2026 · Cabang: `claude/magflow-forensic-audit-polish-bk50li` · Basis: `01727f3`

Tingkat: **P0** = keamanan/kebocoran data/kehilangan data (blokir rilis) · **P1** = fitur inti rusak atau tidak sesuai PRD · **P2** = gap fitur/polish · **P3** = kebersihan.

## 0. Baseline verifikasi

| Cek | Hasil |
|---|---|
| `npx tsc --noEmit` | Lulus, 0 galat |
| `node --test tests/inti.test.ts` | 6/6 lulus. Hanya fungsi utilitas yang dites; tidak ada tes untuk kontrak API |
| `gradle assembleRelease` | Belum bisa dijalankan: container ini tidak punya Android SDK (`ANDROID_HOME` kosong). `android/` juga tidak punya `gradlew`/wrapper |
| `docs/desain/hal-01..44.png` | **Tidak ada di repo.** Hanya ada di mesin lokal Windows, jadi perbandingan piksel-ke-kanvas belum bisa dilakukan |

---

## 1. P0: keamanan & UU PDP (perbaiki sebelum apa pun)

1. **Pintu belakang OTP `123456` aktif di produksi.** `app/api/auth/verifikasi/route.ts:30-37` menerima `123456` untuk *nomor karyawan aktif mana pun* selama WhatsApp API belum diisi, lalu `app/api/auth/otp/route.ts:20-24` mengirim `kodeDemo: "123456"` ke klien. Siapa pun yang tahu nomor HP teknisi bisa masuk sebagai orang itu dan absen atas namanya.
2. **`/api/db/bootstrap` membocorkan seluruh data perusahaan ke setiap pengguna yang masuk.** Endpoint ini memakai *service role* tanpa filter peran (`bootstrap/route.ts:58-113`): semua karyawan, payroll, invoice, hutang vendor, mutasi bank, dan dokumen. Portal klien (`app/portal/page.tsx` → `lib/fase23/store.ts:283`) dan APK teknisi memanggilnya, jadi klien `lestari@garmencikarang.co.id` menerima data gaji dan keuangan Magflow di respons jaringan.
3. **`/api/db/mutasi` tanpa otorisasi peran.** Semua aksi (`payroll_kunci`, `po_buat`, `bast_ttd`, `subkon_setujui`, `sewa_alat`) memakai *service role* dan hanya mengecek "sudah masuk". Klien atau teknisi bisa mengunci payroll atau menyetujui opname. Bila karyawan tidak ditemukan, aktor jatuh ke UUID tetap `…0005` (`mutasi/route.ts:52`), sehingga jejak audit menunjuk orang yang salah.
4. **`PUT /api/state/[bucket]`**: setiap pengguna yang masuk bisa menimpa snapshot `fase1`/`fase23` milik seluruh perusahaan.
5. **Gerbang `/kantor` hanya bergantung pada cookie `magflow_portal_jenis`** (`lib/supabase/middleware.ts:82,104`) yang bisa dihapus pengguna. Peran (`user_roles`) tidak diperiksa di server untuk halaman kantor.
6. **Foto absen dan laporan bisa dibuka publik.** `media/upload/route.ts:66` memakai `getPublicUrl` pada bucket `fieldops-media`, yang tidak ada di migrasi (dibuat manual). Migrasi menyiapkan bucket privat `foto-absen`/`foto-laporan` beserta RLS, tetapi tidak dipakai. Ini melanggar PRD (foto absen privat, dihapus setelah 90 hari).
7. **Android menyimpan PIN dalam teks polos** di `SharedPreferences` (`MagflowApiClient.kt:143-155`), tanpa `EncryptedSharedPreferences`/Keystore. PIN juga tidak pernah diminta saat aplikasi dibuka.

## 2. P0/P1: kontrak API Android ↔ Next.js (tidak ada satu pun mutasi Android yang benar-benar masuk)

| # | Android (Kotlin) | Server (Next.js) | Akibat |
|---|---|---|---|
| A | `sendMutation` mengirim `{aksi, data}` (`MagflowApiClient.kt:301`) | server membaca `body.payload` (`mutasi/route.ts:56`) | **Semua payload kosong**: laporan tersimpan tanpa uraian, BAST memakai nilai bawaan Rp2,12 M dan proyek `…0101` |
| B | `absen_simpan`, `sos_kirim`, `tbm_simpan`, `insiden_lapor`, `persetujuan_putuskan` | case tidak ada (server memakai `pengajuan_putuskan`) | HTTP 400 → antrean berstatus `FAILED` dan dicoba ulang tanpa batas. **Absen dari APK tidak pernah tercatat di server** |
| C | `fase1.persetujuan[]` dengan `pemohon/rincian/waktu` | server mengirim `pengajuan[]`/`kartuPersetujuan[]` dengan `namaPemohon/detail/dibuatPada` | Layar Setuju di HP selalu kosong |
| D | `sitesRingkas[0].lat/lng/radius_m` | `sites` di-select tanpa `lat,lng,radius_m` (`bootstrap:66`) | **Geofence selalu memakai koordinat cadangan Sukarame** yang ditanam di kode |
| E | `profilAktif.nik` | tidak dikirim | NIK selalu `MEP-0142` |
| F | `alatUji[].kalibrasiSampai/status` | `kalibrasiTeks/kalibrasiStatus/kembali` | Kalibrasi tampil "-" dan blokir kalibrasi di HP tidak berjalan |
| G | `sewa_alat` memfilter kolom `kode` | kolom tabel bernama `kode_aset` (migrasi 05:140) | Pinjam/sewa alat lewat kode selalu 422 "melewati kalibrasi" |
| H | Worker menaruh `fotoUrls` di payload | server tidak membaca `fotoUrls`; `daily_reports` tidak menyimpan foto | 3 foto laporan hilang dari catatan DB |
| I | `/api/waktu` tidak pernah dipanggil | — | Jam absen dari jam HP (`formatWibNow`), padahal PRD mewajibkan jam server; tidak ada `waktu_hp` dan penanda `offline` |
| J | Login HP: cookie Supabase dari `verifyOtp` disimpan `PersistentCookieJar` | sesi berbentuk cookie `sb-…` yang dipotong (chunked) dan harus di-*refresh* | Setelah token habis (±1 jam) semua mutasi 401 dan tidak ada alur refresh/relogin, jadi antrean gagal diam-diam |

**Worker sinkron** (`SyncFieldOpsWorker.kt`): unggah foto yang gagal diabaikan lalu mutasi tetap dikirim tanpa foto; tidak ada batas percobaan, *backoff*, kunci idempoten (berisiko data ganda), maupun pemisahan galat 4xx (permanen) vs 5xx/jaringan. Status UI hanya berupa hitungan antrean, belum tiga keadaan PRD (*Tersimpan di HP / Sedang dikirim / Terkirim*) per item.

**Room**: `fallbackToDestructiveMigration()` di `version = 1` akan **menghapus antrean yang belum terkirim** saat skema berubah. Ini wajib diganti dengan migrasi eksplisit sebelum rilis berikutnya.

## 3. P1: logika lapangan Android yang salah

1. **GPS ditolak atau gagal sama dengan absen sah di dalam area.** `AttendanceAndReportScreens.kt:116-121,359`: `gps == null` menjadi `insideGeofence = true`, koordinat diisi titik site, dan `canHold` bernilai true.
2. Akurasi > 100 m hanya tampil sebagai teks dan tetap bisa absen. Deteksi **loncatan > 150 km/jam belum ada**.
3. **Wajah**: ML Kit hanya mendeteksi satu kedipan (`NativeCameraOverlays.kt:170`). Belum ada pencocokan dengan template terdaftar, belum ada aturan "gagal 3x ditandai untuk HR", dan skor wajah dikarang.
4. Belum ada ringkasan absen pulang (jam kerja, laporan belum dikirim, alat dipinjam).
5. Login: tidak ada konfirmasi PIN, lupa PIN, biometrik, pendaftaran wajah 3 sudut, maupun alur satu HP per akun/pindah HP. Consent PDP tidak bisa ditarik dari Akun.
6. **Data tertanam (melanggar "nol dummy")**: cuaca `29°C Berawan` dan peringatan petir statis (`LoginAndHomeScreens.kt:393,431`), "12 dari 14 sudah absen" dan 7 titik peta tetap (`:486-510`), shift "07.30 sampai 16.30", template uji VT tunggal di kode (`K3AndTestingScreens.kt:519`), saksi "Ir. Bayu Setiawan" sebagai bawaan server, default `EmployeeProfile` (NIK/nama/lembur/cuti palsu), zona waktu dipaksa `Asia/Jakarta` (padahal site WITA/WIT).

## 4. P2: gap layar Android terhadap 28 layar HP PRD

Android hanya punya **9 rute** (`MainActivity.kt`). Rute web `app/(hp)/*` justru lebih lengkap (30 halaman), tetapi menurut keputusan arsitektur semua layar ini harus native.

| Layar PRD | Status di APK |
|---|---|
| M-Masuk, M-Akun | Parsial (lihat §3.5); kartu QR ada, slip gaji ber-PIN belum |
| Main (Beranda) | Parsial; cuaca, salat, peta tim, dan ringkasan bulanan masih statis |
| M-Absen | Parsial (§3) |
| M-TBM, M-SOS, M-Insiden | Parsial, berupa tab. Fit-to-Work hanya 1 centang (PRD: 4 pertanyaan + notifikasi HSE); TBM tanpa daftar peserta dan foto; SOS tanpa penerima |
| M-Laporan | Ada; alasan pengembalian dari site lead belum muncul |
| M-UjiVT | Parsial; 1 template tertanam, belum dari `test_templates`, PDF belum dibuat di HP |
| M-Alat | Parsial; pemindai QR ada, blokir kalibrasi belum berjalan (§2F/G) |
| M-BAST, M-Padam | Parsial; cek 2 orang dan hitung mundur perlu dicek ulang terhadap kanvas |
| M-Pengajuan, M-Setuju | Ada (kartu geser), tetapi data kosong (§2C) dan aksi salah nama (§2B) |
| **M-JSA, M-Inspeksi, M-Periksa, M-AbsenTim, M-Timesheet, M-Temuan, M-Survei, M-Reimburse, M-Shift, M-Notif, M-Bantuan, Mode Lapangan, Pendaftaran wajah, PIN/Biometrik** | **Belum ada sama sekali** |

## 5. P1: build & instalasi APK

1. **Workflow CI salah total**: `docs/github-actions-build-apk.yml` membangun APK dengan **Capacitor** (membungkus web lama `magflow-fieldops.vercel.app`), bukan proyek native `android/`. Workflow itu juga tidak aktif karena tidak berada di `.github/workflows/`.
2. Keystore dibuat ulang setiap build (`keytool -genkeypair` di CI) dengan sandi di file. Setiap rilis bertanda tangan berbeda, jadi **update APK gagal dipasang di atas versi lama** dan pengguna harus uninstall (data offline hilang).
3. Tidak ada `gradlew` atau `gradle-wrapper.properties`; `android/.kotlin/errors/*.log` ikut ter-commit.
4. Tidak ada **adaptive icon** (`mipmap-anydpi-v26`, foreground/background/monochrome). Ikon di Android 8+ akan tampil dalam kotak putih.
5. `jniLibs.useLegacyPackaging = true`: native lib ML Kit diekstrak dan dikompres. Untuk kompatibilitas halaman 16 KB (Android 15+) perlu AGP ≥ 8.5.1 dengan lib tidak dikompres dan selaras 16 KB, serta versi ML Kit yang ELF-nya sudah 16 KB. Ini perlu diverifikasi dengan `zipalign -c -P 16`.
6. `targetSdk = 34` (Android 15/16 sebaiknya 35+; edge-to-edge wajib di 35). `isMinifyEnabled = false` membuat APK besar. Aturan ProGuard untuk kotlinx-serialization, Room, dan ML Kit belum ada.
7. Manifest: `screenOrientation="portrait"` memicu peringatan di Android 16 untuk layar besar; belum ada `POST_NOTIFICATIONS` (notifikasi SOS/persetujuan), `USE_BIOMETRIC`, `FOREGROUND_SERVICE` (sinkron), maupun `data_extraction_rules`.
8. Belum ada penanganan keluarga HP tertentu: optimasi baterai Xiaomi/OPPO/Vivo mematikan WorkManager. Perlu `setExpedited` dan petunjuk pengecualian baterai.

## 6. P1: Zero-PWA dan sisa arsitektur lama

1. `app/(hp)/*` (30 halaman), `components/sinkron-offline.tsx`, `lib/offline/*` (Dexie), `components/pindai-wajah.tsx`, `components/daftar-wajah.tsx`, dan `RUTE_TERLINDUNGI_HP` di middleware **masih ter-deploy**. Staf kantor yang sudah masuk masih bisa membuka `/absen` di browser. Semua ini harus dihapus dan di-redirect agar pekerjaan lapangan 100% lewat APK.
2. `PRD.md` masih menyebut PWA/service worker. Perlu catatan revisi arsitektur (native Android + API Next.js).

## 7. P2: website publik & 3D

1. `Panggung3D.tsx` adalah proyeksi wireframe Canvas 2D buatan sendiri tanpa *depth sorting*, pencahayaan, material, zoom (tidak ada `wheel`/pinch), atau hotspot label, dan tanpa `IntersectionObserver`/`visibilitychange` sehingga RAF tetap berjalan di luar layar dan menguras baterai HP. Rencana: Three.js ringan (impor dinamis, `frameloop="demand"`), geometri prosedural Trafo 60 MVA, bushing, dan gantry; orbit plus zoom terbatas; hotspot HTML; fallback poster statis untuk `prefers-reduced-motion` dan perangkat tanpa WebGL.
2. `CanvasSimulasi.tsx` sudah memakai `IntersectionObserver`. Fasor relay `/tc` dan array Cirata perlu dicek ketajaman dan skalanya di DPR 3.
3. Copy/label: kata "Simulasi" di judul kalkulator dan toggle Cirata (`layanan/page.tsx:185`) perlu diganti istilah pemasaran yang tepat.
4. Inspeksi visual 1440/1024/768/390 di 8 halaman dilakukan di Tahap 3 dengan Playwright, karena perlu `next build` dan render nyata.

## 8. P1/P2: panel kantor & portal

1. Selain §1, setiap mutasi kantor bergantung pada payload bawaan yang tertanam: `nilaiTermin 2122875000`, proyek `…0101`, `payroll_kunci` dengan bulan bawaan `2026-11-01`, PO vendor "Vendor Material", dan sewa "Mitra Eksternal". Kirim nilai kosong memicu catatan palsu dan bukan galat validasi. Perlu validasi skema (zod) per aksi.
2. Nomor dokumen dari `Date.now().slice(-3)` (`INV/…/123`, `PO-2026-123`) berisiko bentrok antar-tagihan. Perlu sequence di Postgres.
3. Portal klien: BAST yang ditandatangani klien tidak terikat ke proyek klien (bawaan `…0101`), dan tiket tanpa `project_id`.
4. Komentar internal masih memuat jargon (`W-Hutang & PostgreSQL` di `kantor/proyek/page.tsx:68`, juga `components/sinkron-cloud.tsx`). Komentar tidak tampil di UI, tetapi pesan galat dari server (`Gagal menyiapkan akun Supabase: …`, `Supabase belum dikonfigurasi.`) **tampil ke pengguna**.
5. Bootstrap mengambil 28 tabel sekaligus pada setiap pembukaan layar (tanpa batas untuk invoice/PO/bank). Target PRD "dashboard < 2 detik" berisiko gagal. Perlu endpoint per-domain dan per-peran.

---

## 9. Urutan perbaikan

**Tahap 2a, fondasi server (dikerjakan sebelum Android karena APK bergantung padanya):**
1. Cabut pintu belakang OTP (§1.1). Sediakan OTP sungguhan (WhatsApp, atau sementara SMS dari Supabase) dengan *rate-limit*.
2. Lapisan otorisasi: `butuhPeran()` dari `user_roles` untuk setiap aksi mutasi; bootstrap dipecah per peran (teknisi: data dirinya dan site-nya; klien: proyeknya; kantor: sesuai peran); `PUT /api/state` khusus admin; gerbang `/kantor` dicek di server.
3. Kontrak API v1 bertipe untuk HP: `POST /api/hp/sesi` (OTP, lalu *bearer token* + refresh, bukan cookie), `GET /api/hp/bootstrap`, dan `POST /api/hp/mutasi` dengan aksi `absen_simpan`, `sos_kirim`, `tbm_simpan`, `insiden_lapor`, `pengajuan_putuskan`, `laporan_kirim` (+foto), `uji_simpan`, `bast_ttd`, `alat_pinjam`, `alat_kembali`, `reimburse`, `timesheet`, `temuan`, `inspeksi`, `fit_to_work`, `padam_siap`. Payload divalidasi zod, memakai `idempotency_key`, dan jam resmi dari server. Tes kontrak ditambahkan ke `tests/`.
4. Storage: pindah ke bucket privat dengan *signed URL*, plus job hapus foto absen setelah 90 hari.

**Tahap 2b, Android:**
1. Wrapper Gradle, AGP/Kotlin terbaru, `targetSdk 35`, 16 KB, adaptive icon, R8 dan aturan keep, workflow CI native dengan keystore tetap dari *GitHub Secrets*, serta verifikasi `apksigner verify --verbose` dan `zipalign -c -P 16`.
2. Lapisan data: `EncryptedSharedPreferences`/Keystore untuk token dan PIN, `ApiClient` bertipe (kotlinx-serialization) sesuai kontrak baru, Room dengan migrasi (tanpa destruktif) dan status per item, serta Worker dengan backoff, idempotensi, dan pemisahan 4xx/5xx.
3. Perbaiki logika absen (§3.1-3.4), PIN lock plus biometrik, daftar wajah 3 sudut, dan satu HP per akun.
4. Lengkapi 14 layar yang hilang (§4) dan Mode Lapangan; buang semua data tertanam.

**Tahap 3:** Hapus `app/(hp)` dan Dexie, upgrade 3D ke Three.js, lalu audit visual 8 halaman di 4 lebar layar.

**Tahap 4:** Bersihkan mutasi kantor dari nilai bawaan, nomor dokumen dari sequence, portal yang terikat proyek, dan pengujian alur ujung-ke-ujung dengan akun uji.

## 10. Yang dibutuhkan dari pemilik proyek

1. **Commit `docs/desain/hal-01..44.png`** ke repo (atau unggah di sini) agar audit kesetiaan kanvas bisa dilakukan.
2. Penyedia OTP: kredensial WhatsApp Business API, atau setuju sementara memakai SMS OTP. Tanpa ini, login HP tidak bisa aman setelah `123456` dicabut.
3. Keystore rilis permanen untuk Secrets GitHub (atau izin membuatnya sekali lalu disimpan sebagai secret). Catatan: APK yang sudah terpasang dengan tanda tangan lama harus di-uninstall satu kali.
4. Izin mengunduh Android SDK ke container ini (dl.google.com) untuk `assembleRelease`, atau build lewat GitHub Actions.
