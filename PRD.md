# PRD Aplikasi PT. Magflow Elektrindo Persada

Dec 2, 2026 · ALAM

Dokumen ini menjelaskan aplikasi kerja lapangan dan kantor untuk PT. Magflow Elektrindo Persada, dibagi ke empat fase, dan ditulis agar bisa langsung dipakai sebagai acuan membangun di Antigravity.

## Ringkasan

Satu aplikasi untuk seluruh pekerjaan Magflow: HP untuk teknisi dan site lead, web untuk kantor dan direktur, portal untuk klien, dan website perusahaan. Kontraktor ini mengerjakan testing dan commissioning gardu induk 70 sampai 500 kV, PLTS, dan pemeliharaan instalasi listrik.

### Masalah yang diselesaikan

- Absen, laporan harian, dan izin masih lewat kertas dan grup WhatsApp, sulit dibuktikan ke klien.
- Gaji, lembur, dan reimburse dihitung ulang di Excel setiap bulan.
- Kantor tidak tahu progres dan biaya proyek sampai rapat mingguan.
- K3 tercatat terpisah, laporan kecelakaan sering terlambat.

### Tujuan

1. Semua teknisi absen dan melapor dari HP, dengan bukti lokasi, wajah, dan foto.
2. Data lapangan langsung menjadi gaji, invoice, dan laporan klien tanpa diketik ulang.
3. Direktur melihat kas, piutang, progres, dan K3 di satu layar setiap hari.

### Ukuran keberhasilan setelah uji coba 6 minggu di satu site

- 95% hari kerja tercatat lewat aplikasi, bukan kertas.
- Laporan harian masuk sebelum 18.00 di 90% hari kerja.
- Rekap payroll bulan pertama selesai kurang dari 1 hari, sebelumnya sekitar 3 hari.
- Nol absen dari lokasi palsu yang lolos.

### Bahan acuan

- Desain layar: kanvas “PT. Magflow Elektrindo Persada, desain aplikasi”, 64 artboard (28 layar HP + 4 layar alur, 32 layar web, 3 halaman website). Lihat `docs/desain/`.
- Daftar fitur: spreadsheet “Daftar fitur lengkap Magflow FieldOps”, 148 fitur dengan prioritas dan fase.
- Video alur: Magflow-motion-v5.mp4.

## Pengguna dan peran

Delapan peran. Satu orang bisa memegang lebih dari satu peran, dan hak akses mengikuti peran per proyek.

| Peran | Perangkat utama | Yang dikerjakan | Hak kunci |
|---|---|---|---|
| Teknisi dan helper | HP | Absen, cek APD, laporan harian, form uji, SOS, pengajuan | Data dirinya sendiri dan proyek yang ditugaskan |
| Site lead | HP | Periksa laporan tim, absen tim saat sinyal lemah, timesheet klien | Menyetujui lembur dan absen luar area timnya |
| HSE | HP dan web | Rapat pagi, inspeksi, insiden, laporan Disnaker | Menutup laporan insiden |
| Project manager | Web dan HP | Jadwal, RAB, progres, persetujuan PR sampai Rp200 jt | Melihat margin proyeknya |
| Finance | Web | Invoice, piutang, hutang vendor, pajak, rekonsiliasi | Menerbitkan tagihan |
| HR | Web | Data karyawan, BPJS, payroll, cuti, hak akses | Mengubah data karyawan dan peran |
| Direktur | Web dan HP | Dashboard, persetujuan di atas batas | Semua data, hak tidak bisa dicabut |
| Klien | Portal web | Melihat progres, hasil uji, tanda tangan serah terima | Hanya proyeknya sendiri, hanya baca kecuali tanda tangan |

## Teknologi dan arsitektur

> **Keputusan arsitektur (Desember 2026):** pekerjaan lapangan 100% di aplikasi Android native (`android/`, paket `id.magflow.fieldops`). Tidak ada PWA. Web hanya untuk website, Panel Kantor, dan Portal Klien; `/masuk` di web adalah login email + kata sandi untuk kantor dan klien.

Dua codebase:

- `android/`: aplikasi Kotlin + Jetpack Compose untuk teknisi, site lead, dan HSE. Dibangun & ditandatangani otomatis oleh GitHub Actions, diterbitkan sebagai `magflow-fieldops.apk` di GitHub Releases dan diunduh dari `/aplikasi`.
- Next.js: `/app/(situs)` website, `/app/(kantor)` Panel Kantor, `/app/portal` portal klien, `/app/api/hp/*` API untuk aplikasi Android.

Aplikasi Android tidak memakai kunci Supabase. Semua kiriman lewat `POST /api/hp/kirim` dengan kontrak zod di `lib/kontrak/hp.ts`; server memakai token pengguna sehingga RLS tetap berlaku.

| Lapisan | Pilihan | Alasan |
|---|---|---|
| Aplikasi HP | Android native: Kotlin, Jetpack Compose, CameraX, ML Kit (Play services), Room, WorkManager; minSdk 26, targetSdk 35 | Kamera, GPS, dan antrean offline andal; APK siap halaman 16 KB |
| Web | Next.js 15 (App Router), TypeScript, Tailwind CSS | Website, Panel Kantor, portal klien, API HP |
| Data dan login | Supabase: Postgres, Auth (nomor HP/email + kata sandi dari HR), Storage privat, Row Level Security | Hak akses per peran di level database; PIN 6 angka & sidik jari di HP |
| Offline | Antrean Room + WorkManager, `idKlien` UUID agar kiriman ulang tidak ganda | Absen dan laporan tetap tersimpan tanpa sinyal |
| Lokasi | Fused Location, geofence radius per site, tolak akurasi > 100 m, lokasi palsu, dan loncatan > 150 km/jam | Absen hanya sah di area kerja |
| Wajah | ML Kit di HP: ciri kontur 3 sudut + tes kedip; foto wajah tidak disimpan | Data wajah tidak dikirim mentah ke server |
| Foto | Kompres di HP sebelum unggah, watermark jam server dan koordinat | Hemat kuota, bukti sah |
| PDF | Dibuat di server (react-pdf), dengan QR keaslian | Laporan uji, slip, invoice, serah terima |
| Pesan | WhatsApp Business API lewat penyedia resmi | Pengingat dan ringkasan harian 18.00 (Fase 2) |
| Hosting | Vercel untuk aplikasi, Supabase region Singapura | Dekat dengan Indonesia |

## Panduan desain

Ikuti kanvas desain apa adanya. Aturan di bawah ini merangkum yang berlaku di semua layar.

### Warna

| Peran | Hex |
|---|---|
| Aksen satu-satunya: tombol utama, pilihan aktif, tautan | `#15499A` |
| Teks utama | `#18181B` |
| Teks kedua | `#52525B` |
| Teks samar dan label | `#71717A` |
| Garis | `#E4E4E7` |
| Latar halaman | `#F4F4F5` |
| Kartu | `#FFFFFF` dengan garis tipis `rgba(24,24,27,.06)` |
| Status baik, peringatan, bahaya (hanya untuk status) | `#15803D`, `#9A5800`, `#B91C1C` |
| Biru gelap pita sukses | `#0E1A33` |

**Huruf:** Inter, ketebalan 400 sampai 600, tidak pernah lebih tebal. Judul besar 28 px, isi 15 sampai 16 px, label 13 px. Tanpa huruf kapital semua.

**Komponen:** daftar berkelompok sudut 12 px, kartu sudut 14 px, tombol tinggi 48 px sudut 10 px, segmented control untuk tab, tombol kembali hanya ikon panah abu-abu. Tanpa ikon warna-warni, tanpa titik dekoratif, tanpa garis warna di tepi kiri.

**Logo:** pakai file asli, terpisah menjadi bagian biru dan merah. Nama selalu ditulis lengkap: PT. Magflow Elektrindo Persada.

### Gerak

- Layar sukses: logo besar terpotong, transparan 10%, muncul dengan gelombang dari kiri ke kanan sambil zoom pelan, lalu tanda centang.
- Garis miring 31 derajat dari logo dipakai untuk indikator memuat, progres, dan hitung mundur.
- Tombol penting ditahan, bukan diketuk: absen, SOS, lapor siap energize.
- Persetujuan dengan menggeser kartu.
- Semua gerak dimatikan bila pengguna memilih kurangi gerak.

## Model data inti

Tabel yang dibutuhkan Fase 1, ditulis untuk Postgres. Tabel fase berikutnya ditambahkan saat fasenya dimulai.

| Tabel | Kolom utama | Catatan |
|---|---|---|
| employees | id, nik, nama, no_hp, jabatan, status_kontrak, kontrak_sampai, bpjs_tk, bpjs_kes, rekening, aktif | Satu baris per karyawan |
| user_roles | employee_id, role, project_id | Peran per proyek; RLS membaca tabel ini |
| devices | employee_id, device_id, didaftarkan, aktif | Satu HP aktif per orang, pindah HP butuh persetujuan HR |
| face_templates | employee_id, embedding, sudut, dibuat | Hanya vektor, bukan foto mentah; butuh persetujuan UU PDP |
| projects | id, kode, nama, klien, nilai_kontrak, mulai, selesai, status | |
| sites | id, project_id, nama, lat, lng, radius_m | Geofence |
| assignments | employee_id, site_id, tanggal_mulai, tanggal_selesai, shift | Penugasan teknisi |
| attendance | id, employee_id, site_id, jenis (masuk atau pulang), waktu_server, waktu_hp, lat, lng, akurasi, jarak_m, dalam_area, wajah_cocok, skor_wajah, foto_url, apd_ok, alasan_luar_area, disetujui_oleh, offline | Waktu resmi selalu dari server |
| apd_checks | attendance_id, item, ok | Helm, rompi, sepatu, sarung tangan, dan lainnya |
| toolbox_meetings | id, site_id, tanggal, topik, pemimpin_id, peserta[] | Rapat pagi |
| work_permits | id, site_id, jenis, pemasang_id, mulai, selesai, status | Izin kerja dan LOTO |
| sos_events | id, employee_id, lat, lng, waktu, penerima[], status | |
| incidents | id, site_id, jenis, cedera, kronologi, foto_url[], pelapor_id, status | |
| daily_reports | id, employee_id, site_id, tanggal, progres_persen, uraian, foto_sebelum[], foto_progres[], foto_sesudah[], status (dikirim, diterima, dikembalikan), alasan, diperiksa_oleh | |
| requests | id, employee_id, jenis (izin, cuti, lembur, sppd), mulai, selesai, jam, alasan, status, penyetuju_id | |
| approvals | id, objek, objek_id, penyetuju_id, keputusan, waktu | Riwayat semua persetujuan |
| payroll_periods | id, bulan, status, dikunci_oleh | Rekap dari attendance dan requests |
| audit_log | id, aktor_id, aksi, tabel, data_lama, data_baru, waktu | Diisi trigger database |

## Fase 1: kerja harian di lapangan

Target: uji coba di satu site, GI 150 kV Sukarame, dengan sekitar 14 orang. Fase 1 selesai bila semua kriteria di bawah lolos selama 2 minggu pemakaian nyata.

### 1.1 Masuk dan akun

Layar: M-Masuk, M-Akun.

- Sebagai teknisi, saya masuk dengan nomor HP dan kata sandi dari HR, lalu membuat PIN 6 angka.
- Pertama kali masuk, saya menyetujui pemakaian data wajah (UU PDP), lalu mendaftarkan wajah dari 3 sudut.

Kriteria selesai:

- Satu akun hanya aktif di satu HP. Masuk dari HP lain membuat permintaan ke HR, HP lama keluar otomatis setelah disetujui.
- Lupa PIN dipulihkan dengan masuk ulang memakai kata sandi; lupa kata sandi diatur ulang oleh HR.
- Kartu identitas QR menampilkan nama, sertifikat aktif, dan proyek hari ini.

### 1.2 Absen masuk dan pulang

Layar: Main, M-Absen.

Sebagai teknisi, saya menahan tombol absen, mencentang APD, dan memindai wajah dalam kurang dari 30 detik.

Kriteria selesai:

- Waktu resmi diambil dari server, bukan jam HP.
- Di dalam radius site: absen langsung sah. Di luar radius: wajib isi alasan, status menunggu persetujuan site lead.
- Lokasi palsu (aplikasi mock, akurasi lebih dari 100 m, loncatan lokasi tidak masuk akal) ditolak dan tercatat.
- Wajah tidak cocok setelah 3 kali: absen ditandai untuk diperiksa HR, bukan diblokir.
- APD belum lengkap: tombol lanjut tidak aktif, item yang kurang bergetar merah.
- Tanpa sinyal: absen disimpan di HP dengan jam HP dan dikirim otomatis saat ada sinyal, ditandai offline.
- Layar sukses memakai pita biru dengan logo bergelombang, sesuai kanvas.
- Absen pulang menampilkan ringkasan: jam kerja, laporan harian belum dikirim, alat yang masih dipinjam.

### 1.3 Beranda

Layar: Main.

- Jam, tanggal, cuaca site, peringatan hujan petir, sisa jam shift, waktu salat.
- Peta site: titik setiap orang yang sudah absen di area kerjanya, bisa diketuk untuk nama dan jam masuk.
- Daftar "Perlu kamu kerjakan" dan pintasan Laporan, Rapat pagi, Reimburse, Pengajuan.

### 1.4 K3 harian

Layar: M-JSA, M-TBM, M-SOS, M-Insiden.

- Fit to work: 4 pertanyaan sebelum rapat pagi. Jawaban tidak sesuai mengirim notifikasi ke HSE, bukan memblokir.
- Rapat pagi: HSE mencentang peserta hadir, mengisi topik, foto. Peserta yang belum absen tidak bisa dicentang.
- Izin kerja dan LOTO: siapa memasang gembok, kapan dicabut. Hanya pemasang yang bisa menandai dicabut.
- SOS: tombol ditahan 2 detik, terkirim ke HSE, site lead, dan PM dengan lokasi. Bisa dibatalkan 5 detik setelahnya.
- Insiden: jenis, ada cedera atau tidak, foto, kronologi. Tersimpan sebagai draf bila tanpa sinyal.

### 1.5 Laporan harian dan pemeriksaan

Layar: M-Laporan, M-Periksa.

- Teknisi mengisi progres dengan penggeser, uraian, dan foto sebelum, progres, sesudah.
- Site lead menerima atau mengembalikan dengan alasan pilihan.

Kriteria selesai:

- Setiap foto diberi watermark jam server, nama site, dan koordinat.
- Foto dikompres di HP, paling besar 400 KB.
- Pengingat WhatsApp pukul 17.00 bagi yang belum mengirim.
- Laporan yang dikembalikan muncul lagi di HP teknisi dengan alasannya.

### 1.6 Pengajuan dan persetujuan

Layar: M-Pengajuan, M-Setuju, M-Notif.

- Izin, cuti, lembur, dan SPPD dari HP. Lembur dihitung otomatis dari jam absen.
- Penyetuju menggeser kartu ke kanan untuk setuju, ke kiri untuk tolak, dan bisa membatalkan dalam 5 detik.
- Setiap keputusan masuk tabel approvals dan audit_log.

### 1.7 Kantor: hari ini, tim, payroll

Layar: A-Admin, W-Tim, W-Karyawan, W-Payroll, W-Akses.

- Antrean tindakan hari ini: absen luar area, wajah tidak cocok, laporan terlambat, sertifikat habis.
- Data karyawan, kontrak, sertifikat. Sertifikat AK3 kedaluwarsa memblokir penugasan ke site.
- Peran dan hak akses dengan riwayat perubahan.
- Rekap payroll bulanan: hari masuk, lembur, potongan, lalu diekspor ke Excel. Periode yang dikunci tidak bisa diubah.

### 1.8 Pondasi

- APK dipasang dari halaman `/aplikasi`; versi baru dibangun otomatis dan bisa menimpa versi lama karena kunci tanda tangan tetap.
- Cadangan database harian, disimpan 30 hari.
- Panduan singkat berupa video 1 menit untuk absen, laporan, dan pindah HP.

## Fase 2: proyek, uang masuk, dan K3 lengkap

Mulai setelah Fase 1 dipakai stabil. Data absen dan laporan dari Fase 1 menjadi bahan utama fase ini.

| Kelompok | Fitur | Layar di kanvas | Kriteria selesai |
|---|---|---|---|
| Pengujian | Form uji digital dari template (VT, CT, trafo, relai, PLTS), hasil dihitung otomatis | M-UjiVT, W-Template | Nilai di luar batas langsung merah; template baru terbit tanpa ubah kode |
| Pengujian | Laporan uji PDF dengan QR keaslian, ITP dan saksi PLN | W-ITP | QR membuka halaman verifikasi publik berisi nomor laporan dan tanggal |
| Serah terima | Tanda tangan serah terima di HP, lalu invoice otomatis | M-BAST, W-Tagihan | Tanda tangan klien langsung membuat draf invoice termin |
| Proyek | Jadwal Gantt, kurva S, RAB vs realisasi, laba rugi berjalan | W-Jadwal, W-Progres, W-Proyek | Realisasi biaya terisi dari reimburse, payroll, dan PO tanpa input ulang |
| Proyek | Notulen rapat, daftar risiko, galeri foto, timesheet ditandatangani klien | W-Rapat, M-Timesheet | Galeri bisa dicari per tanggal dan pekerjaan |
| Proyek | Jendela padam dengan hitung mundur dan cek dua orang | M-Padam | Tombol lapor siap aktif hanya bila dua orang mencentang semua butir |
| Mutu | Catatan perbaikan, pengajuan material dan gambar, pertanyaan teknis ke klien | W-Mutu, M-Temuan | Setiap catatan punya penanggung jawab dan batas waktu |
| Penjualan | Kalkulator PLTS di website, pipeline, survei atap, penawaran dengan margin, versi, persetujuan direktur | P-Beranda, W-Jual, M-Survei, W-Penawaran | Margin di bawah batas otomatis minta persetujuan direktur |
| Keuangan | Invoice termin, piutang, retensi, uang muka, reimburse dengan baca struk, kasbon, arsip e-Faktur | W-Tagihan, M-Reimburse, W-Hutang | Struk terbaca otomatis; tagihan jatuh tempo diingatkan H-7 dan H-1 |
| SDM | Komponen gaji, lembur, tunjangan site, BPJS, PPh 21, slip gaji di HP, jadwal shift, saldo cuti | W-Karyawan, M-Shift, M-Akun | Slip terbuka dengan PIN; gaji cocok dengan hitungan manual bulan uji |
| K3 | Analisis bahaya, inspeksi berkala, sertifikat, statistik, laporan kecelakaan ke Disnaker, peringatan cuaca, batas jam kerja, tamu | M-JSA, M-Inspeksi, W-K3, W-K3Stat | Laporan Disnaker terisi dari data insiden; hitung mundur 2 x 24 jam |
| Manajemen | Dashboard direktur, laporan mingguan otomatis ke klien, verifikasi dua langkah web | W-Direktur, W-LapKlien, W-Sistem | Dashboard terbuka kurang dari 2 detik |
| Website | Profil, layanan, SBU, kontak WhatsApp, masuk portal | P-Beranda, P-Masuk | Skor Lighthouse kinerja di atas 90 di HP |

## Fase 3 dan Fase 4

### Fase 3: belanja, gudang, dokumen, dan klien

| Kelompok | Fitur | Layar di kanvas | Kriteria selesai |
|---|---|---|---|
| Pengadaan | Permintaan barang dari lapangan, PO, penerimaan barang, perbandingan harga vendor | W-Gudang, W-Subkon | PO di atas Rp200 jt wajib persetujuan direktur |
| Gudang | Stok dan mutasi antar proyek, surplus dan retur, label QR, surat jalan | W-Gudang, W-Gudang2 | Surat jalan dibuat otomatis dari mutasi |
| Alat | Alat uji, pengingat kalibrasi, serah terima alat dengan foto, kendaraan | M-Alat, W-Gudang | Alat lewat kalibrasi tidak bisa dipinjam |
| Keuangan | Hutang vendor dan jadwal bayar, potong pajak vendor jasa, arus kas, ekspor ke software akuntansi, alokasi biaya kantor, asuransi | W-Hutang, W-Akuntansi, W-Jaminan | Ekspor jurnal tanpa error ke software akuntansi yang dipakai |
| Proyek | Subkon dan mandor: kontrak, opname, pembayaran; CCO dan adendum; mobilisasi | W-Subkon, W-Legal, M-AbsenTim | Opname disetujui PM langsung jadi tagihan subkon |
| Dokumen | Brankas dokumen dengan pengingat 60 hari, bank garansi, kontrak klien, nomor surat, SLO dan NIDI, prakualifikasi vendor | W-Dokumen, W-Legal | Dokumen habis 60 hari lagi muncul di antrean HR |
| Klien | Portal klien, tiket gangguan dengan batas respons, perawatan terjadwal, garansi dan nomor seri, riwayat uji per aset, as-built | W-Klien, W-Layanan | Tiket melewati batas respons naik otomatis ke PM |
| SDM | Pelatihan dan jadwal sertifikasi, penilaian kinerja, pengumuman | W-SDM, M-Bantuan | Sertifikat habis 30 hari lagi otomatis masuk jadwal pelatihan |
| K3 | Audit SMK3 dan ISO 45001, limbah B3, klaim asuransi kecelakaan | W-K3Stat, M-Inspeksi | Daftar bukti audit terisi dari data inspeksi dan rapat pagi |
| Manajemen | Ringkasan harian 18.00 lewat WhatsApp, tender, kontrak pemeliharaan berulang | W-Sistem, W-Jual | Ringkasan terkirim setiap hari tanpa diklik |

### Fase 4: pelengkap

- Rekonsiliasi mutasi bank otomatis (W-Akuntansi).
- Rekrutmen tenaga harian per proyek dan halaman karier (W-SDM, P-Karier).
- Laporan produksi PLTS bulanan untuk klien (W-LapKlien).
- Penyewaan alat uji ke pihak lain (W-Gudang2).
- Bahasa Inggris dan absen tim oleh site lead saat sinyal sangat lemah.

## Kebutuhan non-fungsional

### Keamanan dan privasi (UU PDP No. 27 Tahun 2022)

- Persetujuan tertulis sebelum data wajah dan lokasi diambil; bisa ditarik dari menu Akun.
- Data wajah disimpan sebagai vektor, bukan foto. Foto absen disimpan 90 hari, lalu dihapus otomatis.
- Row Level Security di setiap tabel. Klien hanya bisa membaca proyeknya sendiri.
- Verifikasi dua langkah wajib untuk web kantor mulai Fase 2.
- Setiap ubah data penting tercatat di audit_log dan tidak bisa dihapus dari aplikasi.

### Offline dan jaringan

- Absen, laporan, foto, insiden, dan SOS bisa dibuat tanpa sinyal dan terkirim otomatis saat sinyal kembali.
- Status sinkron selalu terlihat di HP: tersimpan di HP, sedang dikirim, atau terkirim.
- Konflik: data dari server menang, kecuali waktu absen yang dibuat offline.

### Kinerja

- Layar HP terbuka kurang dari 2 detik di HP kelas menengah dengan 4G.
- Ukuran unduh pertama aplikasi HP di bawah 2 MB.

### Lain-lain

- Bahasa Indonesia; semua tanggal dan jam di zona waktu site (WIB, WITA, atau WIT).
- Format uang Rupiah tanpa desimal, pemisah ribuan titik.
- Bisa dipakai dengan sarung tangan: target ketuk minimal 44 px, tombol penting ditahan.
- Kontras teks memenuhi WCAG AA.

## Urutan kerja di Antigravity

Kerjakan Fase 1 dalam enam langkah. Setiap langkah ditutup dengan uji coba di HP sungguhan sebelum lanjut. Simpan dokumen ini di root proyek sebagai PRD.md, lalu minta agen membacanya di awal setiap langkah.

1. **Pondasi:** proyek Next.js, Tailwind dengan token warna dan huruf dari Panduan desain, Supabase, tabel Model data inti, RLS per peran, aplikasi Android native, audit_log lewat trigger.
2. **Masuk dan akun:** kata sandi dari HR, PIN, satu HP per akun, persetujuan UU PDP, pendaftaran wajah 3 sudut.
3. **Absen:** geofence, deteksi lokasi palsu, cek APD, scan wajah dengan tes kedip, antrean offline, layar sukses dengan gelombang logo, absen pulang.
4. **Beranda dan K3 harian:** jam, cuaca, peta site, fit to work, rapat pagi, izin kerja, SOS, insiden.
5. **Laporan dan persetujuan:** laporan harian dengan foto berwatermark, pemeriksaan site lead, pengajuan, kartu persetujuan geser, notifikasi.
6. **Kantor:** antrean hari ini, data karyawan dan sertifikat, hak akses, rekap payroll ke Excel.

### Prompt pembuka untuk agen

> Baca PRD.md. Kita mengerjakan Fase 1, langkah 1: Pondasi.
> Buat proyek Next.js 15 (App Router, TypeScript, Tailwind) dengan Supabase.
> Terapkan token warna dan huruf dari bagian Panduan desain sebagai tema Tailwind.
> Buat migrasi SQL untuk semua tabel di Model data inti, lengkap dengan Row Level Security per peran dari tabel user_roles, dan trigger audit_log.
> Siapkan struktur folder (kantor), portal, (situs), api/hp, dan proyek Android di android/.
> Jangan membuat layar fitur dulu. Akhiri dengan daftar file yang dibuat dan cara menjalankannya.

Untuk langkah berikutnya, ganti nomor dan nama langkahnya, lalu sebutkan nama layar dari kanvas yang harus ditiru, misalnya "tiru layar M-Absen dan Main". Lampirkan tangkapan layar dari kanvas bila agen perlu melihat tampilannya.

## Pertanyaan terbuka

- Lokasi kantor pusat: Tangerang atau Kabupaten Bandung? Website lama menyebut Bandung, desain aplikasi menyebut Tangerang.
- Batas persetujuan PM Rp200 jt dan batas margin 15% di desain adalah angka contoh. Berapa angka sebenarnya?
- Software akuntansi yang dipakai sekarang, untuk format ekspor jurnal di Fase 3.
