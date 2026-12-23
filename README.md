# Magflow FieldOps — PT. Magflow Elektrindo Persada

Aplikasi kerja lapangan (Android Native), Panel Kantor, Portal Klien, dan website resmi **PT. Magflow Elektrindo Persada**.
Acuan lengkap: [PRD.md](./PRD.md).

**Infrastruktur Produksi (100% Cloudflare):**
- **Web & API Next.js:** **Cloudflare Workers** (`@opennextjs/cloudflare`)
- **Database Relasional:** **Cloudflare D1** (SQLite — 69 tabel, skema di `cloudflare/migrations/0001_skema_penuh.sql`)
- **Penyimpanan Berkas Privat:** **Cloudflare R2** (bucket `fieldops-media`, disajikan terautentikasi lewat `/api/media`)
- **Autentikasi & Sesi:** **D1 Internal Auth** (PBKDF2-SHA256 + JWT HS256 Web Crypto + rotasi refresh token)
- **Retensi Foto Absen 90 Hari (UU PDP):** **Cloudflare Cron Triggers** (`15 3 * * *` di `cloudflare/worker.ts`)

## Ringkasan Rute

- **Website Perusahaan:** `/`, `/tentang`, `/layanan`, `/tc`, `/kalkulator`, `/proyek`, `/karier`, `/kontak`, `/aplikasi`, `/portal-masuk`
- **Portal Klien & Verifikasi QR Publik:** `/portal`, `/kartu/[nik]` (kartu identitas gardu), `/verifikasi/[kode]` (keaslian PDF/laporan uji)
- **Panel Kantor:** `/kantor`, `/kantor/proyek`, `/kantor/tim`, `/kantor/tim/absensi`, `/kantor/akses`, `/kantor/payroll`, `/kantor/rekrutmen`, `/kantor/keuangan`, `/kantor/dana`, `/kantor/penjualan`, `/kantor/layanan`, `/kantor/gudang`, `/kantor/k3`, `/kantor/dokumen`
- **API Aplikasi Android (`id.magflow.fieldops`):** `/api/hp/masuk`, `/api/hp/sesi`, `/api/hp/perangkat`, `/api/hp/beranda`, `/api/hp/kirim`, `/api/hp/foto`, `/api/hp/berkas`

## Pengembangan & Pengujian Lokal

```bash
npm install
npm run db:migrate:local     # terapkan skema D1 lokal (.wrangler/state)
npm run db:seed:local        # isi data contoh operasional ke D1 lokal
npm run dev                  # http://localhost:3000 (terhubung ke D1 & R2 lokal)
npm test                     # jalankan seluruh tes unit & integrasi D1/Auth/R2
npm run lint                 # pemeriksaan ESLint
npm run preview              # build OpenNext & jalankan di runtime Cloudflare workerd lokal
```

## Deploy Produksi ke Cloudflare

1. Masuk ke akun Cloudflare:
   ```bash
   npx wrangler login
   ```
2. Buat database **Cloudflare D1** dan bucket **Cloudflare R2** (cukup sekali):
   ```bash
   npx wrangler d1 create magflow-db
   npx wrangler r2 bucket create fieldops-media
   ```
   Salin `database_id` yang muncul ke `wrangler.jsonc` pada bagian `d1_databases[0].database_id` (dan sesuaikan `vars.NEXT_PUBLIC_SITE_URL` jika memakai custom domain).
3. Simpan kunci rahasia autentikasi produksi:
   ```bash
   npx wrangler secret put AUTH_SECRET
   ```
   Isi dengan teks acak minimal 32 karakter. Bila dilewati, server membuat kunci acaknya sendiri dan menyimpannya di database.
4. Jalankan migrasi skema D1 produksi (dan opsional `db:seed:remote` bila untuk lingkungan demo):
   ```bash
   npm run db:migrate:remote
   ```
5. Build & deploy ke Cloudflare Workers:
   ```bash
   npm run deploy
   ```
6. Bila memakai domain baru untuk Aplikasi Android, build ulang APK dengan `MAGFLOW_API_URL=https://domain-anda.co.id`.
