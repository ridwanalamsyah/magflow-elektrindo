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

## 5. Pemisahan Tegas Mode `Persuade` vs `Operate` (Anti-Slop Product UI)
- **Situs Publik (`app/(situs)/*`, kecuali `/portal-masuk`) — Mode `Persuade`**:
  - Sudut tajam `0px`, ritme vertikal longgar, tipografi display `Archivo` variabel (`wdth 116`) + `Inter`, *line-masked entrance* pada Hero, dan dua *dealt moments* di beranda.
- **Gerbang Masuk (`/portal-masuk`), Panel Kantor (`/kantor/*`), & Portal Klien (`/portal`) — Mode `Operate`**:
  - Satu keluarga huruf **`Inter`** untuk judul halaman (`20px–21px`), tabel (`13.5px`), label (`12.5px–13px`), dan angka (`tabular-nums` langsung tanpa animasi *count-up* `900ms`).
  - Kanvas batu-netral tenang (`#F5F6F8` latar, `#F4F5F8` sidebar `228px`, `#FFFFFF` lembar kerja, `#DCE1EA` / `#E2E6EE` garis `1px`), sudut seragam **`4px`** pada seluruh kartu, input, *select*, tombol (`36px`), dan dialog, serta logo asli dua warna `MagflowBrandLockup`.
  - **Larangan Khusus Mode `Operate`**: Dilarang memasang brosur pemasaran 2 kolom atau tab peran semu pada halaman login, *banner* sapaan gelap (`.sambutan` *"Selamat siang..."*), kotak ikon warna-warni pastel pada kartu angka KPI, avatar inisial warna-warni pelangi pada daftar persetujuan, animasi *odometer* angka saat pindah menu, maupun grid ubin pintasan yang menduplikasi menu *sidebar*.
