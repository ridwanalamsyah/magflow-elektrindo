# Magflow FieldOps — PT. Magflow Elektrindo Persada

Aplikasi kerja lapangan, web kantor, portal klien, dan website perusahaan **PT. Magflow Elektrindo Persada**.
Acuan lengkap: [PRD.md](./PRD.md) · Kanvas desain: [docs/desain](./docs/desain).

**Status:** Seluruh **Fase 1, Fase 2, Fase 3, dan Fase 4** selesai dibangun dan terverifikasi.

## Ringkasan Rute

- **Website Perusahaan:** `/` (`P-Beranda` + Kalkulator PLTS), `/karier` (`P-Karier` + lamaran tenaga harian), `/portal-masuk` (`P-Masuk` + 2FA)
- **Portal Klien & Verifikasi QR Publik:** `/portal` (`W-Klien`), `/kartu/[nik]` (kartu identitas gardu), `/verifikasi/[kode]` (keaslian PDF/laporan uji)
- **Aplikasi HP Teknisi & Site Lead (PWA):** `/masuk`, `/beranda`, `/absen`, `/absen-tim`, `/mode-lapangan`, `/laporan`, `/periksa`, `/pengajuan`, `/persetujuan`, `/notifikasi`, `/akun`, `/k3`, `/k3/jsa`, `/k3/tbm`, `/k3/sos`, `/k3/insiden`, `/k3/inspeksi`, `/uji`, `/bast`, `/timesheet`, `/padam`, `/reimburse`, `/jadwal`, `/temuan`, `/survei`, `/alat`, `/bantuan`, `/menu`, `/offline`
- **Web Kantor:** `/kantor` (`A-Admin`), `/kantor/ringkasan` (`W-Direktur`), `/kantor/proyek` (`W-Proyek`, `B-Admin`, `W-Jadwal`, `W-Progres`, `W-Rapat`, `W-ITP`, `W-Mutu`, `W-Subkon`), `/kantor/penjualan`, `/kantor/penjualan/penawaran`, `/kantor/layanan`, `/kantor/tim`, `/kantor/karyawan`, `/kantor/payroll`, `/kantor/pengembangan`, `/kantor/keuangan`, `/kantor/gudang`, `/kantor/dokumen`, `/kantor/k3`, `/kantor/akses`, `/kantor/sistem`

## Cara Menjalankan & Menguji

```bash
npm install
npm run dev          # http://localhost:3000 (berjalan langsung di mode uji lokal)
node --test tests/inti.test.ts   # uji unit logika inti (geofence, anti-mock, rekonsiliasi, PIN, wajah)
npm run lint         # pemeriksaan ESLint
npm run build        # build produksi & PWA
npm start            # jalankan produksi (service worker aktif)
```

## Koneksi Produksi (Supabase + Vercel)

1. Salin `.env.example` ke `.env.local` lalu isi kredensial Supabase (region Singapura `ap-southeast-1`) dan WhatsApp Business API.
2. Jalankan berurutan seluruh 6 migrasi di `supabase/migrations/20261202000001_pondasi.sql` s.d. `20261202000006_fase4_pelengkap.sql`.
3. Jadwalkan `hapus_foto_absen_lama()` via `pg_cron` (retensi 90 hari UU PDP) dan deploy ke Vercel.
