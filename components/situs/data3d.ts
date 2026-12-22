export type Mode3D = "gardu" | "plts" | "relay";

export interface TitikSpek3D {
  id: string;
  kode: string;
  pos: [number, number, number];
  judul: [string, string];
  metrik: [string, string];
  alat: string;
  isi: [string, string];
  /** Nama dan penjelasan sehari-hari untuk pengunjung umum. */
  awam?: { nama: [string, string]; isi: [string, string] };
}

export const LABEL_MODE_3D: Record<
  Mode3D,
  { id: string; en: string; kode: string; sub: [string, string] }
> = {
  gardu: {
    id: "Gardu 500 kV",
    en: "500 kV Switchyard",
    kode: "EHV-500KV",
    sub: [
      "Bay Trafo Daya, PMT SF6 3-Fasa & Proteksi IEC 61850",
      "Power Transformer Bay, 3-Phase SF6 Breaker & IEC 61850 Relay",
    ],
  },
  plts: {
    id: "PLTS 145 MWac",
    en: "145 MWac Solar",
    kode: "FPV-145MW",
    sub: [
      "Matriks Surya Terapung, Skid Inverter Sentral & Feeder MV",
      "Floating PV Matrix, Central Inverter Skid & MV Export Feeder",
    ],
  },
  relay: {
    id: "Proteksi Relay",
    en: "Protection Rack",
    kode: "IED-61850",
    sub: [
      "Rak Switchgear Multi-Bay X-Ray & Injeksi 6-Fasa CMC 356",
      "Multi-Bay X-Ray Switchgear Rack & 6-Phase CMC 356 Injection",
    ],
  },
};

export const TITIK_3D: Record<Mode3D, TitikSpek3D[]> = {
  gardu: [
    {
      id: "trafo",
      kode: "BAY-01 · 500 kV",
      pos: [-2.15, 2.15, 0.35],
      judul: ["Trafo Daya & Belitan Inti", "Power Transformer & Core"],
      metrik: ["Tan δ ≤ 0,5% · TTR ±0,5%", "Tan δ ≤ 0.5% · TTR ±0.5%"],
      alat: "Omicron CPC 100 + TD1",
      awam: { nama: ["Trafo", "Transformer"], isi: ["Mengubah tegangan listrik yang sangat tinggi menjadi lebih rendah supaya bisa disalurkan ke kota dan pabrik.", "Steps very high voltage down so power can be sent on to cities and factories."] },
      isi: [
        "Uji rasio belitan, faktor disipasi dielektrik bushing, tahanan belitan DC, serta SFRA sebelum energize.",
        "Turns ratio, bushing dielectric dissipation factor, DC winding resistance, and SFRA verified prior to energization.",
      ],
    },
    {
      id: "pmt",
      kode: "SWG-02 · SF6",
      pos: [1.35, 1.95, 1.45],
      judul: ["PMT SF6 & Pemisah 3-Fasa", "3-Phase SF6 Circuit Breaker"],
      metrik: ["Kontak ≤ 50 µΩ · Δt ≤ 2 ms", "Contact ≤ 50 µΩ · Δt ≤ 2 ms"],
      alat: "Kocos ACTAS P260 · DLRO 200",
      awam: { nama: ["Pemutus arus", "Circuit breaker"], isi: ["Sakelar raksasa. Saat ada gangguan, alat ini memutus aliran listrik dalam sekejap.", "A giant switch. When something goes wrong it cuts the power in an instant."] },
      isi: [
        "Keserempakan buka-tutup kutub R-S-T, kurva perjalanan kontak, arus koil trip, dan tahanan kontak mikro-ohm.",
        "R-S-T pole open/close simultaneity, travel curve, trip coil current, and micro-ohm contact resistance.",
      ],
    },
    {
      id: "gantry",
      kode: "BUS-03 · EHV",
      pos: [0.45, 4.45, -1.55],
      judul: ["Gantry, Busbar & Pembumian", "Gantry, Busbar & Earthing"],
      metrik: ["R-Grid 0,42 Ω (Batas ≤ 1 Ω)", "Grid 0.42 Ω (Limit ≤ 1 Ω)"],
      alat: "Earth Tester 4-Pole · IEEE 80",
      awam: { nama: ["Tiang dan kabel utama", "Gantry and main conductors"], isi: ["Menopang kabel yang membawa listrik dari satu alat ke alat lain, jauh dari jangkauan orang.", "Holds the conductors that carry power between equipment, well out of reach."] },
      isi: [
        "Verifikasi sambungan konduktor busbar atas, tegangan sentuh/langkah IEEE 80, dan kontinuitas grid gardu.",
        "Overhead busbar joint verification, IEEE 80 touch/step potential, and switchyard earthing continuity.",
      ],
    },
    {
      id: "kontrol",
      kode: "IED-04 · SCADA",
      pos: [3.75, 1.65, -2.35],
      judul: ["Kabinet Proteksi IEC 61850", "IEC 61850 Protection Bay"],
      metrik: ["GOOSE < 3 ms · 100% Matrix", "GOOSE < 3 ms · 100% Matrix"],
      alat: "Omicron CMC 356",
      awam: { nama: ["Ruang kendali", "Control cabinet"], isi: ["Otaknya gardu. Memantau semua peralatan dan memberi perintah ketika ada yang tidak normal.", "The brain of the substation. It watches every device and acts when something is off."] },
      isi: [
        "Injeksi sekunder proteksi diferensial (87T), jarak (21), interlock bay, dan integrasi sinyal SCADA ke pusat kendali.",
        "Secondary injection for differential (87T), distance (21), bay interlocks, and SCADA point-to-point verification.",
      ],
    },
  ],
  relay: [
    {
      id: "diff",
      kode: "RAK-01 · ANSI 87T",
      pos: [-2.15, 2.1, -0.45],
      judul: ["Proteksi Diferensial Trafo", "Transformer Differential 87T"],
      metrik: ["Trip < 18 ms · Restraint OK", "Trip < 18 ms · Restraint OK"],
      alat: "Omicron CMC 356 (6-Phase)",
      isi: [
        "Karakteristik kemiringan arus diferensial, uji stabilitas through-fault, dan pemblokiran harmonisa ke-2 inrush.",
        "Differential slope characteristic, through-fault stability, and 2nd-harmonic inrush restraint verification.",
      ],
    },
    {
      id: "dist",
      kode: "RAK-02 · ANSI 21",
      pos: [-0.85, 2.35, -0.45],
      judul: ["Relay Jarak Z1/Z2 & Teleproteksi", "Distance Z1/Z2 & Teleprotection"],
      metrik: ["Akurasi Impedansi ±2,5%", "Impedance Accuracy ±2.5%"],
      alat: "Omicron Test Universe",
      isi: [
        "Pemetaan poligon/mho zona 1–3, skema PUTT/POTT antar-gardu, serta deteksi ayunan daya (power swing).",
        "Zone 1–3 mho/quadrilateral reach mapping, PUTT/POTT carrier schemes, and power-swing blocking.",
      ],
    },
    {
      id: "cmc",
      kode: "INJ-03 · CMC 356",
      pos: [2.35, 1.25, 1.35],
      judul: ["Injeksi Sekunder 6-Fasa", "6-Phase Secondary Injection"],
      metrik: ["Injeksi 0–64 A · Presisi 0,05%", "0–64 A Injection · 0.05% Acc."],
      alat: "Omicron CMC 356 Terkalibrasi",
      isi: [
        "Simulasi gelombang gangguan transien 3-fasa nyata ke blok uji terminal tanpa membuka sirkit sekunder CT.",
        "Simulated 3-phase transient fault waveforms injected via test block while keeping CT circuits safely closed.",
      ],
    },
    {
      id: "goose",
      kode: "BUS-04 · QR-VERIF",
      pos: [0.55, 1.75, -0.45],
      judul: ["Busbar Internal & Arsip QR", "Internal Bus & QR Dossier"],
      metrik: ["GOOSE < 3 ms · QR Terkunci", "GOOSE < 3 ms · QR Signed"],
      alat: "IEDScout · Magflow FieldOps",
      isi: [
        "Verifikasi trip matrix ke koil PMT DC 110 V; kurva hasil uji langsung diterbitkan menjadi sertifikat ber-QR.",
        "End-to-end DC 110 V trip coil matrix verified; test curves issued straight to QR-verifiable digital certificates.",
      ],
    },
  ],
  plts: [
    {
      id: "modul",
      kode: "PV-01 · ARRAY",
      pos: [-1.4, 0.9, -0.6],
      judul: ["Matriks Modul Surya Bifacial", "Bifacial Solar PV Matrix"],
      metrik: ["R-Iso ≥ 40 MΩ · PR ≥ 84,6%", "R-Iso ≥ 40 MΩ · PR ≥ 84.6%"],
      alat: "Kurva I-V · Fluke Ti480 IR",
      isi: [
        "Pengukuran Voc, Isc, tahanan isolasi DC 1.500 V tiap string, dan pemindaian hotspot termografi drone/ponton.",
        "String-level 1,500 V DC insulation, Voc/Isc curve tracing, and infrared hotspot thermography.",
      ],
    },
    {
      id: "skid",
      kode: "INV-02 · MV SKID",
      pos: [3.25, 1.35, 1.35],
      judul: ["Skid Inverter Sentral & Trafo MV", "Central Inverter & MV Skid"],
      metrik: ["Efisiensi 98,8% · THD < 2,1%", "98.8% Efficiency · THD < 2.1%"],
      alat: "Power Quality Analyzer · CPC 100",
      isi: [
        "Uji proteksi anti-islanding, sinkronisasi fasa tegangan menengah 20 kV, serta harmonisa kualitas daya.",
        "Anti-islanding trip test, 20 kV medium-voltage grid synchronization, and power quality harmonics.",
      ],
    },
    {
      id: "apung",
      kode: "FLT-03 · HDPE",
      pos: [-3.2, 0.35, 2.1],
      judul: ["Struktur Apung & Tambatan", "HDPE Floats & Mooring"],
      metrik: ["145 MWac · Standar Offshore", "145 MWac · Offshore Rated"],
      alat: "Torsi Mekanis · Megger Earth",
      isi: [
        "Inspeksi pin pengunci pelampung HDPE, jalur baki kabel tahan UV, serta ikatan ekuipotensial pembumian.",
        "HDPE pontoon pin inspection, UV-grade cable tray routing, and equipotential bonding continuity.",
      ],
    },
    {
      id: "ekspor",
      kode: "EXP-04 · 150 kV",
      pos: [1.1, 0.45, 2.65],
      judul: ["Feeder Ekspor & Interkoneksi", "Export Feeder & Grid Tie"],
      metrik: ["VLF Tan δ OK · Zero Trip", "VLF Tan δ OK · Zero Trip"],
      alat: "VLF Sinus 34 kV · CMC 356",
      isi: [
        "Pengujian ketahanan kabel ekspor bawah air/tanah menuju switchyard gardu induk interkoneksi PLN.",
        "Subsea/underground MV export cable VLF withstand testing into the utility interconnection switchyard.",
      ],
    },
  ],
};
