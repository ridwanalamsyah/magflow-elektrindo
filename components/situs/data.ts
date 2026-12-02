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
export const APK_DOWNLOAD_URL =
  "https://github.com/ridwanalamsyah/magflow-elektrindo/releases/download/v1.0.0/magflow-fieldops.apk";

export const ISO_CHIPS = [
  { color: "#60a5fa", id: "ISO 9001:2015 Quality Management", en: "ISO 9001:2015 Quality Management" },
  { color: "#86efac", id: "ISO 14001 Environmental", en: "ISO 14001 Environmental" },
  { color: "#fbbf24", id: "ISO 45001 Occupational Safety", en: "ISO 45001 Occupational Safety" },
  { color: "#f87171", id: "SBU Transmisi Tenaga Listrik", en: "SBU Power Transmission" },
  { color: "#f87171", id: "IUJK — Konstruksi Elektrikal", en: "IUJK — Electrical Construction" },
  { color: "#60a5fa", id: "65+ Proyek Selesai", en: "65+ Projects Completed" },
  { color: "#f87171", id: "5+ Tahun Pengalaman", en: "5+ Years Experience" },
  { color: "#60a5fa", id: "Jawa, Sumatera, Kalimantan & NTT", en: "Nationwide Indonesia Coverage" },
  { color: "#fbbf24", id: "K3 Zero Accident", en: "K3 Zero Accident" },
];

export const LAYANAN_LIST: LayananItem[] = [
  {
    no: "01",
    img: "/assets/generated/img-55f1d0b21cf73983.jpg",
    href: "#contact-sec",
    id: {
      judul: "Instalasi Listrik & Mekanikal",
      deskripsi:
        "Pemasangan instalasi listrik dan mekanikal sesuai PUIL 2011, SNI, dan regulasi PLN untuk skala komersial hingga industri berat.",
      cta: "Konsultasi",
    },
    en: {
      judul: "Electrical & Mechanical Installation",
      deskripsi:
        "Industrial electrical and mechanical installations compliant with PUIL 2011, SNI, and PLN technical standards from commercial to heavy industry.",
      cta: "Consult Now",
    },
  },
  {
    no: "02",
    img: "/assets/generated/img-234512407d2ac9d8.jpg",
    href: "#tc-section",
    id: {
      judul: "Testing & Commissioning",
      deskripsi:
        "Pengujian sistem LV, MV, HV hingga EHV 500 kV. Relay protection testing, power quality analysis, dan functional test standar IEC & IEEE.",
      cta: "Lihat Detail T&C",
    },
    en: {
      judul: "Testing & Commissioning",
      deskripsi:
        "Comprehensive LV, MV, HV up to 500 kV EHV testing. Relay protection testing, power quality analysis, and functional tests per IEC & IEEE.",
      cta: "View T&C Scope",
    },
  },
  {
    no: "03",
    img: "/assets/generated/img-a4d525f55e8b626f.jpg",
    href: "#contact-sec",
    id: {
      judul: "Gardu Induk & Substation",
      deskripsi:
        "Erection, instalasi, testing, dan komisioning gardu induk 70 kV, 150 kV, 275 kV, hingga GITET 500 kV di seluruh Indonesia.",
      cta: "Konsultasi",
    },
    en: {
      judul: "Substation Engineering",
      deskripsi:
        "Erection, installation, testing, and commissioning of 70 kV, 150 kV, 275 kV substations up to 500 kV extra-high-voltage switchyards.",
      cta: "Consult Now",
    },
  },
  {
    no: "04",
    img: "/assets/generated/img-0814ae070b6a2ae6.jpg",
    href: "#kalkulator-plts",
    id: {
      judul: "Solar Panel & PLTS",
      deskripsi:
        "Instalasi dan komisioning sistem solar PV on-grid, off-grid, hybrid, rooftop industri, hingga PdM floating solar (Cirata 145 MWac).",
      cta: "Hitung Estimasi PLTS",
    },
    en: {
      judul: "Solar Panel & PV Systems",
      deskripsi:
        "On-grid, off-grid, hybrid, industrial rooftop PV, and large-scale floating solar predictive maintenance (Cirata 145 MWac).",
      cta: "Open PV Calculator",
    },
  },
  {
    no: "05",
    img: "/assets/generated/img-bea35a2579d50b8d.jpg",
    href: "#contact-sec",
    id: {
      judul: "Preventive Maintenance",
      deskripsi:
        "Pemeliharaan preventif jangka panjang transformator, GI, dan kelistrikan industri: oil purification, gasket replacement, dan assessment.",
      cta: "Konsultasi",
    },
    en: {
      judul: "Preventive Maintenance",
      deskripsi:
        "Long-term preventive maintenance for power transformers, substations, and industrial grids including oil purification and diagnostics.",
      cta: "Consult Now",
    },
  },
  {
    no: "06",
    img: "/assets/generated/img-f29702fb2aa15ea5.jpg",
    href: "#contact-sec",
    id: {
      judul: "Telekomunikasi & Konsultansi",
      deskripsi:
        "Konstruksi jaringan telekomunikasi, integrasi SCADA/SAS IEC 61850, konsultansi teknis engineering, dan pengadaan material kelistrikan.",
      cta: "Konsultasi",
    },
    en: {
      judul: "Telecom & Engineering Consulting",
      deskripsi:
        "Telecom network construction, SCADA/SAS IEC 61850 integration, technical engineering consulting, and electrical material procurement.",
      cta: "Consult Now",
    },
  },
];

export const TC_STEPS = [
  {
    no: "1",
    id: {
      title: "Inspeksi Pre-Commissioning",
      desc: "Verifikasi instalasi fisik, koneksi kabel, dan komponen terhadap SLD, spesifikasi teknis, dan dokumen desain sebelum sistem dienergize.",
    },
    en: {
      title: "Pre-Commissioning Inspection",
      desc: "Physical verification of installation, cabling, and switchgear against SLD and design drawings before energization.",
    },
  },
  {
    no: "2",
    id: {
      title: "Pengujian & Pengukuran Listrik",
      desc: "Insulation resistance (Megger), earth resistance, contact resistance (Micro Ohm), dan power quality analysis memakai Omicron, Kocos, & Megger.",
    },
    en: {
      title: "Electrical Testing & Measurement",
      desc: "Insulation resistance (Megger), earth resistance, micro-ohm contact testing, and power quality analysis using Omicron, Kocos, and Megger.",
    },
  },
  {
    no: "3",
    id: {
      title: "Energizing & Functional Test",
      desc: "Pengaliran daya bertahap, pengujian relay proteksi, konfigurasi setting IEC 61850, dan functional test real-time bersama pengawas PLN.",
    },
    en: {
      title: "Energizing & Functional Test",
      desc: "Staged energization, protection relay testing, IEC 61850 setting configuration, and witnessed functional verification.",
    },
  },
  {
    no: "4",
    id: {
      title: "Acceptance & Serah Terima",
      desc: "Berita acara komisioning (BAST), dokumen as-built, laporan T&C lengkap teraudit, serta pelatihan operator lokasi.",
    },
    en: {
      title: "Acceptance & Handover",
      desc: "Official commissioning handover (BAST), as-built drawings, audited T&C reports, and operator training.",
    },
  },
];

export const TC_SCOPE = [
  "Insulation Resistance Test (Megger)",
  "Earth / Ground Resistance Testing",
  "Contact Resistance (Micro Ohm Meter)",
  "Relay Protection Testing & Setting",
  "CT/PT Ratio Test (CTAnalyzer Omicron)",
  "Circuit Breaker Timing Test (Kocos)",
  "Primary Injection (CPC 100 Omicron)",
  "Secondary Injection (CMC 356 Omicron)",
  "SF6 Gas Handling & Filling",
  "Power Quality Analysis",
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
      title: "Cirata 145 MWac Floating Solar Power Plant",
      desc: "PdM PLTS Cirata Onshore & Offshore — terbesar di Asia Tenggara. Predictive Maintenance sistem panel surya terapung skala utilitas.",
    },
    enText: {
      title: "Cirata 145 MWac Floating Solar Power Plant",
      desc: "Onshore & offshore predictive maintenance for Southeast Asia's largest floating solar power plant including thermography and IV-curve checks.",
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
      title: "GI 150 kV PLN Sukarame — Lampung",
      desc: "Testing and Commissioning 1 Bay Transformer 150 kV beserta proteksi dan uji fungsi.",
    },
    enText: {
      title: "150 kV PLN Sukarame Substation — Lampung",
      desc: "Testing and commissioning of 150 kV transformer bay including relay protection and functional verification.",
    },
  },
  {
    id: "tanjung-sauh",
    cat: "ongoing",
    badge: "Ongoing",
    year: "2026",
    client: "PT. Siemens Energy Indonesia",
    img: "/assets/generated/img-90a3ead39b922445.jpg",
    ratio: "tall",
    tags: ["150 kV", "Batam", "Ongoing"],
    idText: {
      title: "GI 150 kV Tanjung Sauh — Batam",
      desc: "Installation & Commissioning Service sistem tegangan tinggi di kawasan industri Batam — proyek aktif 2026.",
    },
    enText: {
      title: "150 kV Tanjung Sauh Substation — Batam",
      desc: "High-voltage installation and commissioning services in Batam industrial estate — active 2026 project.",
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
      desc: "Testing & Commissioning Relay Protection tegangan ekstra tinggi 275 kV.",
    },
    enText: {
      title: "275 kV PLN Payakumbuh EHV Substation",
      desc: "Extra-high-voltage 275 kV relay protection testing and commissioning.",
    },
  },
  {
    id: "bekaert",
    cat: "maint",
    badge: "Maintenance",
    year: "2022",
    client: "PT. Bekaert",
    img: "/assets/generated/img-b4a8a1cfeaf7b707.jpg",
    ratio: "mid",
    tags: ["5 Tahun", "Karawang"],
    idText: {
      title: "5 Years Preventive Maintenance GI 150/20 kV",
      desc: "Kontrak pemeliharaan preventif jangka panjang GI Bekaert & GI PLN Teluk Jambe.",
    },
    enText: {
      title: "5-Year Preventive Maintenance 150/20 kV GI",
      desc: "Long-term preventive maintenance contract for Bekaert and PLN Teluk Jambe substations.",
    },
  },
  {
    id: "deltamas",
    cat: "hv",
    badge: "500 kV",
    year: "2018",
    client: "PT. Siemens Indonesia",
    img: "/assets/generated/img-05ba4fef9b197a50.jpg",
    ratio: "short",
    tags: ["500 kV", "Jawa Barat"],
    idText: {
      title: "GITET 500 kV Deltamas — Jawa Barat",
      desc: "Installation Grounding System GITET 500 kV tegangan ekstra tinggi.",
    },
    enText: {
      title: "500 kV Deltamas EHV Substation — West Java",
      desc: "Grounding grid installation for 500 kV extra-high-voltage substation.",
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
      title: "Instalasi PLTS Atap Industri — Bekasi",
      desc: "Pemasangan sistem solar rooftop 500 kWp, integrasi inverter, & monitoring real-time.",
    },
    enText: {
      title: "500 kWp Industrial Rooftop Solar — Bekasi",
      desc: "500 kWp rooftop PV installation, inverter integration, and real-time yield monitoring.",
    },
  },
  {
    id: "gandaria",
    cat: "hv",
    badge: "T&C",
    year: "2017",
    client: "PT. Siemens Indonesia",
    img: "/assets/generated/img-659dbd39553eb0e8.jpg",
    ratio: "short",
    tags: ["150 kV", "Jakarta"],
    idText: {
      title: "GIS PLN 150 kV Gandaria — Jakarta Timur",
      desc: "Testing and Commissioning 7 Bay 150 kV GIS (Gas Insulated Switchgear).",
    },
    enText: {
      title: "150 kV PLN Gandaria GIS — East Jakarta",
      desc: "Testing and commissioning of 7 bays of 150 kV Gas Insulated Switchgear.",
    },
  },
  {
    id: "krakatau-steel",
    cat: "install",
    badge: "Instalasi",
    year: "2021",
    client: "PT. Krakatau Steel",
    img: "/assets/generated/img-01f0c7cccb30951f.jpg",
    ratio: "mid",
    tags: ["MV/LV", "Panel", "Cilegon"],
    idText: {
      title: "Instalasi Panel MV/LV & Bus Duct — Cilegon",
      desc: "Pemasangan lengkap panel distribusi tegangan menengah & rendah, termasuk bus duct dan kabel daya.",
    },
    enText: {
      title: "MV/LV Switchgear & Bus Duct — Cilegon",
      desc: "Complete MV/LV distribution panel installation including bus duct and power cabling.",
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
    tags: ["150 kV", "Kaltim"],
    idText: {
      title: "GI PLN 150 kV Siantan — Kalimantan",
      desc: "Testing and Commissioning HV Equipment gardu induk 150 kV.",
    },
    enText: {
      title: "150 kV PLN Siantan Substation — Kalimantan",
      desc: "High-voltage equipment testing and commissioning for 150 kV substation.",
    },
  },
  {
    id: "pln-upt-jabar",
    cat: "maint",
    badge: "Maintenance",
    year: "2023",
    client: "PT. PLN (Persero) UPT Jawa Barat",
    img: "/assets/generated/img-ec67210d7e29e080.jpg",
    ratio: "mid",
    tags: ["Relay", "Jawa Barat", "8 GI"],
    idText: {
      title: "Pemeliharaan Relay Proteksi GI 150 kV — Jabar",
      desc: "Overhaul & kalibrasi relay proteksi digital di 8 GI wilayah Jawa Barat, termasuk pengujian diferensial & REF.",
    },
    enText: {
      title: "150 kV Relay Protection Maintenance — West Java",
      desc: "Digital protection relay overhaul and calibration across 8 substations including differential & REF tests.",
    },
  },
  {
    id: "krakatau-relay",
    cat: "hv",
    badge: "T&C",
    year: "2025",
    client: "PT. Siemens Energy Indonesia",
    img: "/assets/generated/img-801d46d8de86bcec.jpg",
    ratio: "short",
    tags: ["HV", "Krakatau", "2025"],
    idText: {
      title: "Testing Commissioning & Relay Testing — Krakatau",
      desc: "TC & Relay Testing sistem tegangan tinggi, uji proteksi jarak & diferensial.",
    },
    enText: {
      title: "HV T&C and Relay Testing — Krakatau",
      desc: "High-voltage commissioning including distance and differential protection relay tests.",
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
      title: "Sistem Hybrid Solar + Diesel — Remote Station",
      desc: "Integrasi PLTS Hybrid dengan genset diesel untuk stasiun terpencil, 200 kWp + storage baterai.",
    },
    enText: {
      title: "200 kWp Solar-Diesel Hybrid — Remote Station",
      desc: "Hybrid PV integration with diesel genset and battery storage for remote oil & gas station.",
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
      title: "Instalasi Kabel Daya 20 kV Underground — Tangerang",
      desc: "Penarikan & terminasi kabel tanah tegangan menengah 20 kV sepanjang 4,2 km.",
    },
    enText: {
      title: "20 kV Underground Power Cable — Tangerang",
      desc: "Pulling, jointing, and termination of 4.2 km medium-voltage 20 kV underground cable.",
    },
  },
  {
    id: "scada-jabar",
    cat: "ongoing",
    badge: "Ongoing",
    year: "2026",
    client: "PT. PLN (Persero) UIW Jawa Barat",
    img: "/assets/generated/img-347402af3b67d3ea.jpg",
    ratio: "mid",
    tags: ["SCADA", "RTU", "Jawa Barat"],
    idText: {
      title: "Upgrade SCADA & RTU GI 150 kV — Jabar",
      desc: "Pengadaan, instalasi & konfigurasi sistem SCADA baru beserta RTU di 5 GI wilayah Jawa Barat.",
    },
    enText: {
      title: "150 kV SCADA & RTU Upgrade — West Java",
      desc: "Supply, installation, and configuration of modern SCADA & RTU systems across 5 substations.",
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
      title: "Grounding System & Earthing Grid — Substation",
      desc: "Perancangan & instalasi sistem pembumian gardu induk sesuai standar IEC 61936.",
    },
    enText: {
      title: "Substation Earthing Grid — IEC 61936",
      desc: "Design and installation of substation grounding system per IEC 61936 standards.",
    },
  },
  {
    id: "unilever-trafo",
    cat: "maint",
    badge: "Maintenance",
    year: "2024",
    client: "PT. Unilever Indonesia",
    img: "/assets/generated/img-95ea868c93ba0fbe.jpg",
    ratio: "short",
    tags: ["60 MVA", "Cikarang"],
    idText: {
      title: "Major Overhaul Trafo 60/20 kV — Cikarang",
      desc: "Pembongkaran, inspeksi, penggantian komponen & uji dielektrik trafo daya 60 MVA.",
    },
    enText: {
      title: "60 MVA Transformer Major Overhaul — Cikarang",
      desc: "Disassembly, internal inspection, component replacement, and dielectric testing of 60 MVA transformer.",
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
      title: "CMC 356 — Secondary Relay Tester",
      specs: [
        "Arus output hingga 3×64 A / tegangan 3×300 V",
        "Uji semua jenis relay proteksi (distance, differential, overcurrent)",
        "Frekuensi 10 Hz – 3 kHz, resolusi waktu 0.1 µs",
        "Kompatibel IEC 61850, DNP3, GOOSE",
      ],
      avail: "Tersedia — Sewa / Mobilisasi",
    },
    en: {
      title: "CMC 356 — Secondary Relay Tester",
      specs: [
        "Output current up to 3×64 A / voltage 3×300 V",
        "Tests all relay types (distance, differential, overcurrent)",
        "Frequency 10 Hz – 3 kHz, time resolution 0.1 µs",
        "IEC 61850, DNP3, and GOOSE compatible",
      ],
      avail: "Available — Rental / Mobilization",
    },
  },
  {
    brand: "KOCOS",
    img: "/assets/generated/img-3229bd945e39ad83.jpg",
    id: {
      title: "ACTAS P260 — Circuit Breaker Analyzer",
      specs: [
        "Analisis waktu buka/tutup CB dengan akurasi ±0.1 ms",
        "Pengukuran arus coil (trip & close) dan bounce time",
        "Uji 3 hingga 4 kutub serentak, hingga 16 input channel",
        "Perekaman kecepatan kontak CB (sensor gerak)",
      ],
      avail: "Tersedia — Sewa / Mobilisasi",
    },
    en: {
      title: "ACTAS P260 — Circuit Breaker Analyzer",
      specs: [
        "CB open/close timing with ±0.1 ms accuracy",
        "Trip & close coil current and bounce time measurement",
        "Simultaneous 3–4 pole testing, up to 16 input channels",
        "Contact velocity & travel curve recording",
      ],
      avail: "Available — Rental / Mobilization",
    },
  },
  {
    brand: "MEGGER",
    img: "/assets/generated/img-6952340e03fcdee8.jpg",
    id: {
      title: "DLRO 200 — Contact Resistance Meter",
      specs: [
        "Arus injeksi DC hingga 200 A dengan akurasi ±0.2%",
        "Rentang ukur 0.1 µΩ – 100 mΩ",
        "Uji kontak CB, busbar joint, sambungan kabel MV/HV",
        "Simpan & ekspor data via USB / PowerDB",
      ],
      avail: "Tersedia — Sewa / Mobilisasi",
    },
    en: {
      title: "DLRO 200 — Contact Resistance Meter",
      specs: [
        "DC injection up to 200 A with ±0.2% accuracy",
        "Measurement range 0.1 µΩ – 100 mΩ",
        "Tests CB contacts, busbar joints, and MV/HV terminations",
        "Data export via USB / PowerDB software",
      ],
      avail: "Available — Rental / Mobilization",
    },
  },
  {
    brand: "FIELD HV",
    img: "/assets/generated/img-af254109e96f6a79.jpg",
    id: {
      title: "High Voltage Equipment Testing",
      specs: [
        "Withstand & hipot test 6.6 kV – 500 kV",
        "Insulation resistance (IR) & polarization index (PI)",
        "Partial discharge measurement & tan δ (dissipation factor)",
        "Pengujian transformator, kabel, dan GIS di lapangan",
      ],
      avail: "Tersedia — Mobilisasi ke Lokasi",
    },
    en: {
      title: "High Voltage Equipment Testing",
      specs: [
        "Withstand & hipot testing 6.6 kV – 500 kV",
        "Insulation resistance (IR) & polarization index (PI)",
        "Partial discharge & tan δ dissipation factor",
        "On-site transformer, power cable, and GIS diagnostics",
      ],
      avail: "Available — On-Site Mobilization",
    },
  },
  {
    brand: "OMICRON",
    img: "/assets/generated/img-a1d165ce8da3f975.jpg",
    id: {
      title: "Primary Injection — CPC 100",
      specs: [
        "Output arus primer hingga 2.000 A (AC/DC)",
        "Tegangan output 2 kV, daya hingga 10 kVA",
        "Uji CT ratio, burden, saturasi CT, & transformer turns ratio",
        "Integrasi modul CP TD1 untuk impedansi & kapasitansi",
      ],
      avail: "Tersedia — Sewa / Mobilisasi",
    },
    en: {
      title: "Primary Injection — CPC 100",
      specs: [
        "Primary current output up to 2,000 A (AC/DC)",
        "Output voltage 2 kV, power up to 10 kVA",
        "CT ratio, burden, saturation, and transformer turns ratio",
        "CP TD1 integration for tan δ & capacitance testing",
      ],
      avail: "Available — Rental / Mobilization",
    },
  },
  {
    brand: "FIELD OPERATIONS",
    img: "/assets/generated/img-0814ae070b6a2ae6.jpg",
    id: {
      title: "Relay Protection Configuration",
      specs: [
        "Setting & konfigurasi relay Siemens, SEL, ABB, GE, Schneider",
        "Koordinasi proteksi sistem distribusi 20 kV – 500 kV",
        "Upload / download setting via software vendor resmi",
        "Verifikasi logic, GOOSE, & integrasi SAS (IEC 61850)",
      ],
      avail: "Tersedia — Mobilisasi ke Lokasi",
    },
    en: {
      title: "Relay Protection Configuration",
      specs: [
        "Configuration for Siemens, SEL, ABB, GE, & Schneider relays",
        "Protection coordination across 20 kV – 500 kV networks",
        "Official vendor software upload/download & documentation",
        "Logic verification, GOOSE, and SAS IEC 61850 integration",
      ],
      avail: "Available — On-Site Mobilization",
    },
  },
];

export const SEKTOR_LIST = [
  {
    id: { title: "Power Plant", desc: "Instalasi & testing sistem kelistrikan pembangkit listrik nasional." },
    en: { title: "Power Plant", desc: "Electrical installation and commissioning for utility power plants." },
  },
  {
    id: { title: "Electrical Substation", desc: "Desain, erection, komisioning, dan pemeliharaan gardu induk 70–500 kV." },
    en: { title: "Electrical Substation", desc: "Design, erection, T&C, and maintenance for 70–500 kV substations." },
  },
  {
    id: { title: "Oil & Gas", desc: "Sistem kelistrikan explosion-proof & PLTS hybrid untuk fasilitas migas." },
    en: { title: "Oil & Gas", desc: "Explosion-proof electrical & hybrid solar systems for oil & gas facilities." },
  },
  {
    id: { title: "Industrial Manufacturing", desc: "Layanan panel MV/LV, trafo, dan PLTS atap pabrik manufaktur." },
    en: { title: "Industrial Manufacturing", desc: "MV/LV switchgear, transformers, and rooftop solar for factories." },
  },
  {
    id: { title: "Pemerintahan & BUMN", desc: "Infrastruktur kelistrikan PLN, Pertamina, Pelindo, dan instansi strategis." },
    en: { title: "Government & SOEs", desc: "Grid infrastructure for PLN, Pertamina, Pelindo, and public agencies." },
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
