export type Lang = "id" | "en";

export interface LayananItem {
  no: string;
  img: string;
  href: string;
  id: { judul: string; deskripsi: string; cta: string };
  en: { judul: string; deskripsi: string; cta: string };
}

export interface ProyekItem {
  id: string;
  cat: "hv" | "solar" | "maint" | "install" | "ongoing";
  badge: string;
  year: string;
  client: string;
  img: string;
  ratio: "tall" | "mid" | "short";
  tags: string[];
  idText: { title: string; desc: string };
  enText: { title: string; desc: string };
}

export interface PeralatanItem {
  brand: string;
  img: string;
  id: { title: string; specs: string[]; avail: string };
  en: { title: string; specs: string[]; avail: string };
}

export interface MitraItem {
  name: string;
  img: string;
}

export const WA_NUMBER = "6281210616143";
/** APK aplikasi lapangan, disajikan dari situs ini (versi 3.0.0). */
export const APK_DOWNLOAD_URL = "/unduh/magflow-fieldops.apk";

export const ISO_CHIPS = [
  { color: "#60a5fa", id: "ISO 9001:2015 Sistem Mutu", en: "ISO 9001:2015 Quality Management" },
  { color: "#86efac", id: "ISO 14001 Lingkungan", en: "ISO 14001 Environmental" },
  { color: "#fbbf24", id: "ISO 45001 Keselamatan K3", en: "ISO 45001 Occupational Safety" },
  { color: "#f87171", id: "SBU Transmisi Tenaga Listrik", en: "SBU Power Transmission" },
  { color: "#f87171", id: "IUJK Konstruksi Elektrikal", en: "IUJK Electrical Construction" },
  { color: "#60a5fa", id: "65+ Proyek Selesai", en: "65+ Projects Completed" },
  { color: "#f87171", id: "Berdiri Sejak 2020", en: "Established 2020" },
  { color: "#60a5fa", id: "Jawa, Sumatera, Kalimantan & NTT", en: "Nationwide Indonesia Coverage" },
  { color: "#fbbf24", id: "K3 Zero Accident", en: "Zero-Accident HSE Record" },
];

export const LAYANAN_LIST: LayananItem[] = [
  {
    no: "01",
    img: "/assets/generated/img-c5772c64764fdec8.jpg",
    href: "#contact-sec",
    id: {
      judul: "Instalasi Listrik & Mekanikal",
      deskripsi:
        "Pemasangan panel MV/LV, bus duct, dan jaringan kabel daya sesuai PUIL 2011, SNI, serta ketentuan teknis PLN untuk pabrik dan fasilitas industri.",
      cta: "Konsultasi Instalasi",
    },
    en: {
      judul: "Electrical & Mechanical Installation",
      deskripsi:
        "MV/LV switchgear, bus duct, and power cable installations compliant with PUIL 2011, SNI, and PLN technical standards for industrial plants.",
      cta: "Discuss Installation",
    },
  },
  {
    no: "02",
    img: "/assets/generated/img-a1d165ce8da3f975.jpg",
    href: "#tc-section",
    id: {
      judul: "Testing & Commissioning",
      deskripsi:
        "Pengujian primer dan sekunder sistem LV, MV, HV hingga GITET 500 kV: uji relay proteksi, timing PMT, rasio CT/PT, dan laporan ber-QR sesuai IEC & SPLN.",
      cta: "Lihat Alur Pengujian",
    },
    en: {
      judul: "Testing & Commissioning",
      deskripsi:
        "Primary and secondary LV, MV, HV, and 500 kV EHV testing: protection relays, CB timing, CT/PT ratio, and QR-verified reports per IEC & SPLN.",
      cta: "Inspect T&C Workflow",
    },
  },
  {
    no: "03",
    img: "/assets/generated/img-13f06096ee3641a2.jpg",
    href: "#contact-sec",
    id: {
      judul: "Gardu Induk & GIS 70–500 kV",
      deskripsi:
        "Ereksi bay, instalasi trafo daya, GIS 150 kV perkotaan, dan pembumian grid IEEE 80 pada gardu induk 70 kV, 150 kV, 275 kV, hingga GITET 500 kV.",
      cta: "Konsultasi Gardu Induk",
    },
    en: {
      judul: "70–500 kV Substations & GIS",
      deskripsi:
        "Bay erection, power transformer installation, 150 kV GIS, and IEEE 80 earthing grids across 70 kV, 150 kV, 275 kV, and 500 kV switchyards.",
      cta: "Discuss Substation Scope",
    },
  },
  {
    no: "04",
    img: "/assets/generated/img-5272f6841272ec39.jpg",
    href: "#kalkulator-plts",
    id: {
      judul: "Pembangkit Surya & PLTS",
      deskripsi:
        "Instalasi dan komisioning PLTS on-grid, off-grid, hybrid stasiun terpencil, atap pabrik 500 kWp, serta pemeliharaan prediktif PLTS Terapung Cirata 145 MWac.",
      cta: "Hitung Estimasi PLTS",
    },
    en: {
      judul: "Solar PV & Floating Arrays",
      deskripsi:
        "On-grid, off-grid, and remote hybrid PV installations, 500 kWp factory rooftops, and predictive maintenance at Cirata 145 MWac floating solar.",
      cta: "Open Solar Calculator",
    },
  },
  {
    no: "05",
    img: "/assets/generated/img-95ea868c93ba0fbe.jpg",
    href: "#contact-sec",
    id: {
      judul: "Pemeliharaan Preventif & Overhaul",
      deskripsi:
        "Kontrak pemeliharaan berkala gardu induk dan overhaul trafo daya hingga 60 MVA: purifikasi oli, penggantian gasket, uji BDV/Tan Delta, dan kalibrasi relay.",
      cta: "Jadwalkan Pemeliharaan",
    },
    en: {
      judul: "Preventive Maintenance & Overhaul",
      deskripsi:
        "Scheduled substation maintenance and 60 MVA transformer overhauls: oil purification, gasket replacement, BDV/Tan Delta testing, and relay calibration.",
      cta: "Schedule Maintenance",
    },
  },
  {
    no: "06",
    img: "/assets/generated/img-347402af3b67d3ea.jpg",
    href: "#contact-sec",
    id: {
      judul: "SCADA, RTU & Otomasi Gardu",
      deskripsi:
        "Upgrade SCADA dan RTU gardu induk, integrasi GOOSE/MMS IEC 61850, teleproteksi antar-GI, serta pengadaan perangkat proteksi kelistrikan.",
      cta: "Konsultasi SCADA",
    },
    en: {
      judul: "SCADA, RTU & Substation Automation",
      deskripsi:
        "Substation SCADA and RTU upgrades, IEC 61850 GOOSE/MMS integration, line teleprotection, and protection hardware procurement.",
      cta: "Discuss SCADA Upgrade",
    },
  },
];

export const TC_STEPS = [
  {
    no: "1",
    id: {
      title: "Inspeksi Pra-Komisioning",
      desc: "Pemeriksaan fisik instalasi, terminasi kabel, dan panel terhadap gambar SLD serta spesifikasi teknis sebelum pengujian bertegangan.",
    },
    en: {
      title: "Pre-Commissioning Inspection",
      desc: "Physical verification of installation, cable terminations, and switchgear against SLD drawings before energized testing.",
    },
  },
  {
    no: "2",
    id: {
      title: "Pengujian Primer & Sekunder",
      desc: "Uji tahanan isolasi, tahanan kontak 200 A DC, rasio trafo/CT/PT, Tan Delta, dan timing PMT menggunakan Omicron, Kocos, serta Megger.",
    },
    en: {
      title: "Primary & Secondary Testing",
      desc: "Insulation resistance, 200 A DC micro-ohm contact testing, CT/PT/TTR ratio, Tan Delta, and CB timing using Omicron, Kocos, and Megger.",
    },
  },
  {
    no: "3",
    id: {
      title: "Uji Proteksi & Energize Saksi PLN",
      desc: "Injeksi relay proteksi, verifikasi trip matrix serta GOOSE IEC 61850, dan pengaliran daya bertahap bersama pengawas Hold-Point PLN.",
    },
    en: {
      title: "Protection Test & Witnessed Energization",
      desc: "Relay injection, trip matrix and IEC 61850 GOOSE checks, followed by staged energization witnessed by PLN supervisors.",
    },
  },
  {
    no: "4",
    id: {
      title: "Laporan Ber-QR & BAST",
      desc: "Penerbitan laporan hasil uji berstempel QR resmi, gambar as-built, berita acara serah terima (BAST), dan pengarsipan di Portal Klien.",
    },
    en: {
      title: "QR Test Dossier & Handover",
      desc: "Delivery of QR-verified commissioning test sheets, as-built drawings, official handover (BAST), and permanent Client Portal archive.",
    },
  },
];

export const TC_SCOPE = [
  "Uji tahanan isolasi & indeks polarisasi (Megger 5 kV)",
  "Pengukuran tahanan pembumian grid IEEE 80",
  "Uji tahanan kontak utama 200 A DC (Megger DLRO 200)",
  "Injeksi sekunder & koordinasi relay proteksi (Omicron CMC 356)",
  "Uji rasio, beban & kurva eksitasi CT/PT (Omicron CT Analyzer)",
  "Uji waktu buka-tutup & keserempakan PMT (Kocos ACTAS P260)",
  "Injeksi primer 2.000 A & Tan Delta trafo (Omicron CPC 100 + TD1)",
  "Verifikasi GOOSE, MMS & interlock SCADA IEC 61850",
  "Analisis kemurnian, titik embun & pengisian gas SF6",
  "Rekam kualitas daya & harmonisa jaringan industri",
];

export const PROYEK_LIST: ProyekItem[] = [
  {
    id: "cirata",
    cat: "solar",
    badge: "Solar PV",
    year: "2025",
    client: "PT. PowerChina International Indonesia",
    img: "/assets/generated/img-69238ca7f2343e93.jpg",
    ratio: "tall",
    tags: ["145 MWac", "Floating Solar", "Jawa Barat"],
    idText: {
      title: "PLTS Terapung Cirata 145 MWac",
      desc: "Pemeliharaan prediktif onshore dan offshore pada PLTS terapung skala utilitas terbesar di Asia Tenggara, mencakup termografi dan uji kurva I-V.",
    },
    enText: {
      title: "Cirata 145 MWac Floating Solar Power Plant",
      desc: "Onshore and offshore predictive maintenance for Southeast Asia's largest floating solar plant, including thermography and I-V curve diagnostics.",
    },
  },
  {
    id: "sukarame",
    cat: "hv",
    badge: "T&C",
    year: "2016",
    client: "PT. Siemens Indonesia",
    img: "/assets/generated/img-1442c51ec5df0d6a.jpg",
    ratio: "mid",
    tags: ["150 kV", "Lampung"],
    idText: {
      title: "GI 150 kV PLN Sukarame, Lampung",
      desc: "Testing & Commissioning 1 bay transformator daya 150 kV beserta pengujian relay proteksi dan uji fungsi.",
    },
    enText: {
      title: "150 kV PLN Sukarame Substation, Lampung",
      desc: "Testing and commissioning of one 150 kV power transformer bay including relay protection and functional tests.",
    },
  },
  {
    id: "tanjung-sauh",
    cat: "ongoing",
    badge: "Berjalan",
    year: "2026",
    client: "PT. Siemens Energy Indonesia",
    img: "/assets/generated/img-13f06096ee3641a2.jpg",
    ratio: "tall",
    tags: ["150 kV", "Batam", "2026"],
    idText: {
      title: "GI 150 kV Tanjung Sauh, Batam",
      desc: "Instalasi dan komisioning peralatan tegangan tinggi 150 kV untuk kawasan industri Batam pada jadwal proyek aktif 2026.",
    },
    enText: {
      title: "150 kV Tanjung Sauh Substation, Batam",
      desc: "High-voltage 150 kV installation and commissioning for Batam industrial zone under active 2026 execution.",
    },
  },
  {
    id: "payakumbuh",
    cat: "hv",
    badge: "T&C",
    year: "2018",
    client: "PT. Siemens Indonesia",
    img: "/assets/generated/img-e58d3287bac51485.jpg",
    ratio: "short",
    tags: ["275 kV", "Sumbar"],
    idText: {
      title: "GITET PLN 275 kV Payakumbuh",
      desc: "Testing & Commissioning relay proteksi jarak dan teleproteksi pada gardu induk tegangan ekstra tinggi 275 kV.",
    },
    enText: {
      title: "275 kV PLN Payakumbuh EHV Substation",
      desc: "Extra-high-voltage 275 kV distance relay and teleprotection testing and commissioning.",
    },
  },
  {
    id: "bekaert",
    cat: "maint",
    badge: "Pemeliharaan",
    year: "2022",
    client: "PT. Bekaert Indonesia",
    img: "/assets/generated/img-b4a8a1cfeaf7b707.jpg",
    ratio: "mid",
    tags: ["5 Tahun", "Karawang"],
    idText: {
      title: "Pemeliharaan 5 Tahun GI 150/20 kV Karawang",
      desc: "Kontrak pemeliharaan preventif lima tahun pada gardu induk pabrik PT. Bekaert dan bay penghubung GI PLN Teluk Jambe.",
    },
    enText: {
      title: "5-Year Preventive Maintenance 150/20 kV Karawang",
      desc: "Five-year preventive maintenance contract covering Bekaert plant substation and PLN Teluk Jambe feeder bay.",
    },
  },
  {
    id: "deltamas",
    cat: "hv",
    badge: "500 kV",
    year: "2018",
    client: "PT. Siemens Indonesia",
    img: "/assets/generated/img-32ae3cdc287f6d2e.jpg",
    ratio: "short",
    tags: ["500 kV", "Jawa Barat"],
    idText: {
      title: "GITET 500 kV Deltamas, Jawa Barat",
      desc: "Instalasi dan pengujian jaringan pembumian (earthing grid) tegangan ekstra tinggi 500 kV sesuai ambang IEEE 80.",
    },
    enText: {
      title: "500 kV Deltamas EHV Substation, West Java",
      desc: "Extra-high-voltage 500 kV earthing grid installation and step-touch impedance verification per IEEE 80.",
    },
  },
  {
    id: "indofood",
    cat: "solar",
    badge: "Solar PV",
    year: "2023",
    client: "PT. Indofood Sukses Makmur",
    img: "/assets/generated/img-5272f6841272ec39.jpg",
    ratio: "mid",
    tags: ["500 kWp", "Rooftop", "Bekasi"],
    idText: {
      title: "PLTS Atap Industri 500 kWp, Bekasi",
      desc: "Pemasangan panel surya atap pabrik 500 kWp, sinkronisasi inverter on-grid, dan sistem pemantauan produksi harian.",
    },
    enText: {
      title: "500 kWp Industrial Rooftop Solar, Bekasi",
      desc: "500 kWp factory rooftop PV array installation, grid-tied inverter synchronization, and daily yield telemetry.",
    },
  },
  {
    id: "gandaria",
    cat: "hv",
    badge: "T&C",
    year: "2017",
    client: "PT. Siemens Indonesia",
    img: "/assets/generated/img-c5772c64764fdec8.jpg",
    ratio: "short",
    tags: ["150 kV", "Jakarta"],
    idText: {
      title: "GIS PLN 150 kV Gandaria, Jakarta Timur",
      desc: "Testing & Commissioning 7 bay Gas Insulated Switchgear (GIS) 150 kV di gardu perkotaan padat beban.",
    },
    enText: {
      title: "150 kV PLN Gandaria GIS, East Jakarta",
      desc: "Testing and commissioning of 7 bays of 150 kV Gas Insulated Switchgear in a high-density urban substation.",
    },
  },
  {
    id: "krakatau-steel",
    cat: "install",
    badge: "Instalasi",
    year: "2021",
    client: "PT. Krakatau Steel",
    img: "/assets/generated/img-c5772c64764fdec8.jpg",
    ratio: "mid",
    tags: ["MV/LV", "Panel", "Cilegon"],
    idText: {
      title: "Instalasi Panel MV/LV & Bus Duct, Cilegon",
      desc: "Pemasangan panel distribusi tegangan menengah dan rendah beserta jalur bus duct dan penarikan kabel daya pabrik baja.",
    },
    enText: {
      title: "MV/LV Switchgear & Bus Duct, Cilegon",
      desc: "Medium and low-voltage switchgear installation with bus duct routing and heavy power cabling.",
    },
  },
  {
    id: "siantan",
    cat: "hv",
    badge: "T&C",
    year: "2018",
    client: "PT. Mitratek",
    img: "/assets/generated/img-32ae3cdc287f6d2e.jpg",
    ratio: "short",
    tags: ["150 kV", "Kalimantan"],
    idText: {
      title: "GI PLN 150 kV Siantan, Kalimantan",
      desc: "Pengujian peralatan primer dan komisioning bay tegangan tinggi 150 kV sebelum energize jaringan.",
    },
    enText: {
      title: "150 kV PLN Siantan Substation, Kalimantan",
      desc: "Primary high-voltage equipment testing and 150 kV bay commissioning prior to grid energization.",
    },
  },
  {
    id: "pln-upt-jabar",
    cat: "maint",
    badge: "Pemeliharaan",
    year: "2023",
    client: "PT. PLN (Persero) UPT Jawa Barat",
    img: "/assets/generated/img-347402af3b67d3ea.jpg",
    ratio: "mid",
    tags: ["Relay", "Jawa Barat", "8 GI"],
    idText: {
      title: "Pemeliharaan Relay Proteksi 8 GI 150 kV, Jabar",
      desc: "Kalibrasi ulang dan uji injeksi sekunder relay diferensial serta REF pada 8 gardu induk wilayah Jawa Barat.",
    },
    enText: {
      title: "150 kV Relay Maintenance Across 8 Substations",
      desc: "Recalibration and secondary injection of differential and REF protection relays across 8 West Java substations.",
    },
  },
  {
    id: "krakatau-relay",
    cat: "hv",
    badge: "T&C",
    year: "2025",
    client: "PT. Siemens Energy Indonesia",
    img: "/assets/generated/img-1442c51ec5df0d6a.jpg",
    ratio: "short",
    tags: ["HV", "Cilegon", "2025"],
    idText: {
      title: "Komisioning & Uji Relay Proteksi, Krakatau",
      desc: "Pengujian komisioning peralatan tegangan tinggi serta verifikasi koordinasi relay jarak dan diferensial.",
    },
    enText: {
      title: "HV Commissioning & Relay Testing, Krakatau",
      desc: "High-voltage equipment commissioning with distance and differential relay protection verification.",
    },
  },
  {
    id: "pertamina-ep",
    cat: "solar",
    badge: "Solar PV",
    year: "2024",
    client: "PT. Pertamina EP",
    img: "/assets/generated/img-2d5e8b343abf1b48.jpg",
    ratio: "mid",
    tags: ["200 kWp", "Hybrid", "Off-Grid"],
    idText: {
      title: "PLTS Hybrid 200 kWp + Baterai, Stasiun Migas",
      desc: "Integrasi pembangkit surya hybrid 200 kWp dan penyimpanan baterai dengan genset eksisting pada fasilitas migas terpencil.",
    },
    enText: {
      title: "200 kWp Solar-Diesel Hybrid, Remote Oil & Gas Site",
      desc: "200 kWp hybrid solar PV and battery bank integrated with diesel generators at a remote oil and gas station.",
    },
  },
  {
    id: "schneider-20kv",
    cat: "install",
    badge: "Instalasi",
    year: "2020",
    client: "PT. Schneider Electric Indonesia",
    img: "/assets/generated/img-0c741ceb1104c2c8.jpg",
    ratio: "short",
    tags: ["20 kV", "Underground", "Tangerang"],
    idText: {
      title: "Kabel Tanah 20 kV Sepanjang 4,2 km, Tangerang",
      desc: "Penarikan, penyambungan jointing, terminasi, dan uji withstand kabel bawah tanah 20 kV sepanjang 4,2 km.",
    },
    enText: {
      title: "4.2 km 20 kV Underground Cable, Tangerang",
      desc: "Pulling, jointing, termination, and withstand testing of 4.2 km medium-voltage 20 kV underground cable.",
    },
  },
  {
    id: "scada-jabar",
    cat: "ongoing",
    badge: "Berjalan",
    year: "2026",
    client: "PT. PLN (Persero) UIW Jawa Barat",
    img: "/assets/generated/img-347402af3b67d3ea.jpg",
    ratio: "mid",
    tags: ["SCADA", "RTU", "Jawa Barat"],
    idText: {
      title: "Upgrade SCADA & RTU 5 GI 150 kV, Jawa Barat",
      desc: "Pengadaan, pemasangan, dan uji point-to-point RTU serta gateway SCADA pada 5 gardu induk 150 kV Jawa Barat.",
    },
    enText: {
      title: "150 kV SCADA & RTU Upgrade Across 5 Substations",
      desc: "Supply, installation, and point-to-point telemetry testing of RTU and SCADA gateways at 5 West Java substations.",
    },
  },
  {
    id: "abb-grounding",
    cat: "install",
    badge: "Instalasi",
    year: "2019",
    client: "PT. ABB Sakti Industri",
    img: "/assets/generated/img-32ae3cdc287f6d2e.jpg",
    ratio: "short",
    tags: ["Grounding", "IEC 61936"],
    idText: {
      title: "Jaringan Pembumian Gardu Induk IEC 61936",
      desc: "Pemasangan konduktor grid tembaga, las eksotermik, dan verifikasi tahanan tanah gardu induk sesuai IEC 61936.",
    },
    enText: {
      title: "Substation Copper Earthing Grid, IEC 61936",
      desc: "Copper grid conductor installation, exothermic welding, and soil impedance verification per IEC 61936.",
    },
  },
  {
    id: "unilever-trafo",
    cat: "maint",
    badge: "Pemeliharaan",
    year: "2024",
    client: "PT. Unilever Indonesia",
    img: "/assets/generated/img-95ea868c93ba0fbe.jpg",
    ratio: "short",
    tags: ["60 MVA", "Cikarang"],
    idText: {
      title: "Major Overhaul Trafo Daya 60 MVA, Cikarang",
      desc: "Inspeksi inti belitan, penggantian paking, purifikasi vakum oli, serta uji dielektrik trafo utama 60 MVA.",
    },
    enText: {
      title: "60 MVA Power Transformer Overhaul, Cikarang",
      desc: "Active-part inspection, gasket replacement, vacuum oil purification, and dielectric testing on a 60 MVA unit.",
    },
  },
];

export const MITRA_LIST: MitraItem[] = [
  { name: "Siemens Energy", img: "/assets/generated/img-66ed2deadfdb9e42.jpg" },
  { name: "PLN (Persero)", img: "/assets/generated/img-c502caf4ac8f5b6a.jpg" },
  { name: "PowerChina International", img: "/assets/generated/img-885cd6dd2e693925.jpg" },
  { name: "Doosan", img: "/assets/generated/img-c25db541ad06fdb6.png" },
  { name: "Bekaert", img: "/assets/generated/img-31bf5befcc775ddc.jpg" },
  { name: "Huawei", img: "/assets/generated/img-ef3515515cc63cf3.jpg" },
  { name: "MedcoEnergi", img: "/assets/generated/img-d36d873981dc9ba5.jpg" },
  { name: "PLN Indonesia Power", img: "/assets/generated/img-71d156377e42cc5e.jpg" },
  { name: "Krakatau Steel", img: "/assets/generated/img-6daf2323d3d96e6f.jpg" },
  { name: "Pertamina", img: "/assets/generated/img-d52538d0ec118e5c.jpg" },
  { name: "Pelindo", img: "/assets/generated/img-7368ab1369167b21.png" },
];

export const PERALATAN_LIST: PeralatanItem[] = [
  {
    brand: "OMICRON",
    img: "/assets/generated/img-c9f374f45fde6a76.jpg",
    id: {
      title: "CMC 356 · Secondary Relay Tester",
      specs: [
        "Arus keluaran hingga 3×64 A dan tegangan 3×300 V",
        "Pengujian relay jarak (21), diferensial (87), dan arus lebih (50/51)",
        "Rentang frekuensi 10 Hz – 3 kHz dengan resolusi waktu 0,1 µs",
        "Mendukung simulasi GOOSE, MMS, dan Sampled Values IEC 61850",
      ],
      avail: "Siap sewa & mobilisasi",
    },
    en: {
      title: "CMC 356 · Secondary Relay Tester",
      specs: [
        "Output current up to 3×64 A and voltage 3×300 V",
        "Tests distance (21), differential (87), and overcurrent (50/51) relays",
        "Frequency 10 Hz – 3 kHz with 0.1 µs time resolution",
        "Supports IEC 61850 GOOSE, MMS, and Sampled Values",
      ],
      avail: "Ready for rental & dispatch",
    },
  },
  {
    brand: "KOCOS",
    img: "/assets/generated/img-3229bd945e39ad83.jpg",
    id: {
      title: "ACTAS P260 · Circuit Breaker Analyzer",
      specs: [
        "Ukur waktu buka-tutup PMT dengan ketelitian ±0,1 ms",
        "Rekam profil arus kumparan trip/close dan waktu pantul kontak",
        "Pengujian serentak 3–4 kutub hingga 16 kanal pengukuran",
        "Perekaman kurva kecepatan dan perjalanan gerak kontak PMT",
      ],
      avail: "Siap sewa & mobilisasi",
    },
    en: {
      title: "ACTAS P260 · Circuit Breaker Analyzer",
      specs: [
        "Measures CB open/close timing with ±0.1 ms accuracy",
        "Records trip/close coil current profiles and contact bounce",
        "Simultaneous 3–4 pole testing across 16 input channels",
        "Captures contact velocity and travel stroke curves",
      ],
      avail: "Ready for rental & dispatch",
    },
  },
  {
    brand: "MEGGER",
    img: "/assets/generated/img-6952340e03fcdee8.jpg",
    id: {
      title: "DLRO 200 · Micro-Ohm Meter 200 A",
      specs: [
        "Injeksi arus searah hingga 200 A DC dengan akurasi ±0,2%",
        "Rentang pengukuran 0,1 µΩ hingga 100 mΩ",
        "Uji tahanan kontak utama PMT, sambungan busbar, dan terminasi HV",
        "Ekspor rekaman hasil ukur langsung ke lembar laporan",
      ],
      avail: "Siap sewa & mobilisasi",
    },
    en: {
      title: "DLRO 200 · 200 A Micro-Ohm Meter",
      specs: [
        "Direct current injection up to 200 A DC with ±0.2% accuracy",
        "Measurement range from 0.1 µΩ to 100 mΩ",
        "Verifies CB main contacts, busbar joints, and HV terminations",
        "Direct USB measurement export to commissioning sheets",
      ],
      avail: "Ready for rental & dispatch",
    },
  },
  {
    brand: "UJI TEGANGAN TINGGI",
    img: "/assets/generated/img-af254109e96f6a79.jpg",
    id: {
      title: "HV Withstand & Insulation Diagnostics",
      specs: [
        "Pengujian AC/DC withstand dan VLF 6,6 kV hingga 500 kV",
        "Tahanan isolasi (IR) dan indeks polarisasi (PI) hingga 10 kV",
        "Pengukuran peluahan sebagian (PD) serta faktor disipasi Tan δ",
        "Diagnostik lapangan untuk trafo daya, kabel XLPE, dan kompartemen GIS",
      ],
      avail: "Mobilisasi tim ke lokasi",
    },
    en: {
      title: "HV Withstand & Insulation Diagnostics",
      specs: [
        "AC/DC withstand and VLF testing from 6.6 kV to 500 kV",
        "Insulation resistance (IR) and polarization index (PI) up to 10 kV",
        "Partial discharge (PD) and Tan δ dissipation factor measurement",
        "On-site diagnostics for power transformers, XLPE cables, and GIS",
      ],
      avail: "Crew mobilization to site",
    },
  },
  {
    brand: "OMICRON",
    img: "/assets/generated/img-a1d165ce8da3f975.jpg",
    id: {
      title: "CPC 100 + CP TD1 · Primary Injection",
      specs: [
        "Injeksi arus primer hingga 2.000 A dan tegangan uji 2 kV",
        "Uji rasio belitan trafo, beban CT, serta titik jenuh eksitasi",
        "Modul CP TD1 untuk kapasitansi dan Tan δ bushing maupun trafo",
        "Pengukuran impedansi langkah dan sentuh jaringan pembumian",
      ],
      avail: "Siap sewa & mobilisasi",
    },
    en: {
      title: "CPC 100 + CP TD1 · Primary Injection",
      specs: [
        "Primary current injection up to 2,000 A and 2 kV test output",
        "Transformer turns ratio, CT burden, and knee-point excitation",
        "CP TD1 module for transformer and bushing capacitance & Tan δ",
        "Step and touch potential verification on substation earthing grids",
      ],
      avail: "Ready for rental & dispatch",
    },
  },
  {
    brand: "PROTEKSI & OTOMASI",
    img: "/assets/generated/img-0814ae070b6a2ae6.jpg",
    id: {
      title: "Konfigurasi Relay & Integrasi IEC 61850",
      specs: [
        "Parameterisasi relay Siemens SIPROTEC, SEL, ABB, GE, dan Schneider",
        "Uji koordinasi proteksi jaringan industri 20 kV hingga GITET 500 kV",
        "Unggah/unduh setting resmi menggunakan perangkat lunak pabrikan",
        "Validasi pesan GOOSE, interlock bay, dan pelaporan SCADA/SAS",
      ],
      avail: "Mobilisasi engineer ke lokasi",
    },
    en: {
      title: "Relay Setting & IEC 61850 Integration",
      specs: [
        "Parameterization for Siemens SIPROTEC, SEL, ABB, GE, and Schneider IEDs",
        "Protection coordination across 20 kV plants up to 500 kV switchyards",
        "Official vendor software upload/download and setting backup",
        "GOOSE messaging, bay interlocking, and SCADA/SAS validation",
      ],
      avail: "Engineer dispatch to site",
    },
  },
];

export const SEKTOR_LIST = [
  {
    id: { title: "Pembangkit Listrik", desc: "Instalasi dan komisioning sistem kelistrikan pembangkit termal, hidro, dan surya." },
    en: { title: "Power Generation", desc: "Electrical installation and commissioning for thermal, hydro, and solar plants." },
  },
  {
    id: { title: "Gardu Induk 70–500 kV", desc: "Ereksi bay, pengujian primer-sekunder, GIS, dan pemeliharaan gardu induk tegangan tinggi." },
    en: { title: "70–500 kV Substations", desc: "Bay erection, primary-secondary testing, GIS, and high-voltage switchyard maintenance." },
  },
  {
    id: { title: "Minyak, Gas & Petrokimia", desc: "Kelistrikan area berbahaya dan sistem PLTS hybrid berpenyimpanan baterai di stasiun terpencil." },
    en: { title: "Oil, Gas & Petrochemical", desc: "Hazardous-area electrical systems and battery-backed solar hybrids for remote stations." },
  },
  {
    id: { title: "Manufaktur & Kawasan Industri", desc: "Panel distribusi MV/LV, overhaul trafo 60 MVA, dan PLTS atap pabrik." },
    en: { title: "Industrial Manufacturing", desc: "MV/LV switchgear, 60 MVA transformer overhauls, and factory rooftop solar." },
  },
  {
    id: { title: "Utilitas & BUMN Strategis", desc: "Mitra pelaksana lapangan untuk PLN, Pertamina, Pelindo, dan kontraktor EPC global." },
    en: { title: "Utilities & Strategic SOEs", desc: "Field execution partner for PLN, Pertamina, Pelindo, and global EPC contractors." },
  },
];

export const WILAYAH_PSH = [
  { labelId: "Jabar / Jabodetabek", labelEn: "West Java / Greater Jakarta", psh: 4.5 },
  { labelId: "Jateng / DIY", labelEn: "Central Java / Yogyakarta", psh: 4.8 },
  { labelId: "Jawa Timur", labelEn: "East Java", psh: 4.6 },
  { labelId: "Sumut / Riau", labelEn: "North Sumatra / Riau", psh: 5.2 },
  { labelId: "Sumsel / Lampung", labelEn: "South Sumatra / Lampung", psh: 5.5 },
  { labelId: "Kalimantan", labelEn: "Kalimantan", psh: 5.8 },
  { labelId: "Sulawesi", labelEn: "Sulawesi", psh: 5.9 },
  { labelId: "Bali / NTB / NTT", labelEn: "Bali / Nusa Tenggara", psh: 6.2 },
  { labelId: "Papua", labelEn: "Papua", psh: 5.0 },
];
