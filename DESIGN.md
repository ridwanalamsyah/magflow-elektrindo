# DESIGN.md — PT. Magflow Elektrindo Persada

Dokumen arah desain resmi situs publik & portal **PT. Magflow Elektrindo Persada** (dibaca otomatis oleh skill `impeccable`, `ryux`, `design-taste-frontend`, `better-*`, dan `antislop-*`).

## 1. Identitas & Arsitektur Visual
- **Nama Resmi**: **PT. Magflow Elektrindo Persada** (lockup wajib menampilkan `MAGFLOW` + `ELEKTRINDO PERSADA`).
- **Arsitektur Ruang**: Adaptasi 1:1 sistem spasial industrial **Antora Energy** (`208px` ritme vertikal antar-seksi desktop, `32px` *gutter* horizontal, sudut `0px` tajam pada permukaan situs publik, tombol *split-box* tinggi `58px` dengan kotak panah `58×58px` bercelah `1px`).
- **Transisi Logo Header**:
  - Di puncak hero (`scrollY <= 48` di atas video latar): seluruh elemen vektor logo + teks `MAGFLOW ELEKTRINDO PERSADA` tampil **putih semua semi-transparan (`opacity: 0.75`)**.
  - Saat digulir ke bawah (`scrollY > 48`, *sticky header* putih) & di halaman dalam: logo langsung kembali ke **warna aslinya** (`#0549A4` tiga batang miring biru + `#B6302A` tiga pita gelombang merah). Di atas *footer* navy gelap, logo tetap tampil dua warna biru-merah (tidak pernah putih polos).

## 2. Palet Warna Resmi
- **Kanvas Utama**: `#FFFFFF`
- **Magflow Logo Blue**: `#0549A4`
- **Magflow Logo Red** *(khusus pita logo & aksen diagram verifikasi, bukan tombol UI)*: `#B6302A`
- **Magflow Royal Blue (Aksen Utama & CTA)**: `#15499A` (hover `#0D3677`)
- **Deep Electrical Navy (Permukaan Gelap, Header Halaman Dalam & Footer)**: `#0B1A33` / `#0A1B38`
- **Tinta Judul & Isi**: `#0B192F` (judul), `#243247` (isi)
- **Kartu Kelompok Layanan**: `#EBF3FC` (Magflow Ice Blue, hover `#D6E7FB`) & `#F6F5F0` (Warm Sand, hover `#ECE9DF`)

## 3. Tipografi
- **Display Industrial**: `Archivo` variabel (`wdth 116`, `font-weight: 600`, *uppercase*, `text-wrap: balance`).
- **Teks Isi & Kontrol**: `Inter` (`400`, `500`, `600`), `1rem` (`16px`), `line-height: 1.45`–`1.55`, `text-wrap: pretty`, `tabular-nums` wajib pada semua angka, harga, tahun, dan kode uji.
- **Input Mobile**: Minimal `16px` (`text-base sm:text-sm`) pada layar ponsel agar iOS Safari tidak melakukan *auto-zoom*.

## 4. Hard Gates Anti-Slop
- **Dilarang**: Gambar buatan AI/CGI palsu, *font* monospace dekoratif untuk label pemasaran, *eyebrow*/*kicker* bernomor (`01 / ...`, `SCOPE 01`, `PROJECT BRIEF`), gradasi teks, warna ungu/violet, *noise* `feTurbulence`, garis dekorasi satu sisi (`border-l-2`), angka/testimoni karangan, serta tanda pisah *em-dash* (`—`) berlebihan pada kalimat.
- **Wajib**: Foto & video proyek nyata, format Rupiah standar Indonesia tanpa spasi (`Rp12.500.000`, `Rp15 jt`), target sentuh minimal `44×44px`, `:focus-visible` jelas, *skip link* keyboard, kontrol jeda pada video berulang, serta pesan galat yang menjelaskan cara memperbaiki input (bukan menghakimi `"tidak valid"`).

## 5. Penyelarasan Seluruh Permukaan (`Persuade` & `Operate`) dan Koreografi Motion
- **Keselarasan Lintas Rute**:
  - **Situs Publik (`app/(situs)/*`)**: Mode *Persuade*, sudut tajam `0px`, ritme vertikal longgar, lockup `MagflowBrandLockup` adaptif putih-transparan di puncak hero dan dua-warna biru-merah saat digulir.
  - **Gerbang Masuk (`/portal-masuk`), Verifikasi QR (`/verifikasi/[kode]`, `/kartu/[nik]`), Portal Klien (`/portal`), & Panel Kantor (`/kantor/*`)**: Mode *Operate*, disatukan oleh permukaan navigasi `#0B1A33` Deep Electrical Navy (`58px` topbar / `232px` sidebar) dengan `MagflowBrandLockup mode="navy-surface"`, latar mineral `#F4F6FA`, garis `#D8E1EE`, dan sudut arsitektural presisi `2px` (`0px` pada dokumen resmi verifikasi QR).
- **Koreografi Motion Mewah Tanpa Bounce (`bounce: 0`)**:
  - **Kurva Presisi**: Masuk & reveal memakai `cubic-bezier(0.22, 1, 0.36, 1)` atau `cubic-bezier(0.16, 1, 0.3, 1)`; transisi kontrol UI memakai `cubic-bezier(0.2, 0, 0, 1)`. Kurva membal/overshoot (`cubic-bezier(0.34, 1.56, 0.64, 1)`), `transition-all`, *glow blob*, dan titik berkedip `animate-ping` dilarang.
  - **Situs Publik**: *Line-masked entrance* (`translateY(105%) -> 0` di dalam mask `overflow: hidden`) pada tajuk Hero & subhalaman, ditambah maksimal dua *dealt moments* di beranda (*scrubbed word illumination* pada pernyataan tesis & *film-develop reveal* pada foto proyek utama) serta *drawn architectural underline* (masuk dari kiri, keluar ke kanan).
  - **Siklus Masuk/Keluar & Pertukaran Ikon**: Semua laci navigasi, modal detail proyek, palet perintah (`Ctrl+K`), dan laci mobile memiliki fase keluar (`140ms–180ms`) yang lebih cepat dari fase masuk (`200ms–300ms`). Pertukaran ikon kontekstual (jeda/putar video, tampil/sembunyi sandi, salin/tersalin) menumpuk dua SVG di grid `1×1` dengan *cross-fade* `scale + opacity + blur(3px)`.
  - **Aksesibilitas Gerak**: Semua animasi menghormati `@media (prefers-reduced-motion: reduce)` dan tidak pernah menyembunyikan konten di luar blok `from {}` keyframe.
