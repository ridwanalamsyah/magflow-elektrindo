export type Mode3D = "gardu" | "plts" | "relay" | "trafo";

/** Satu bidikan kamera per bab cerita: titik pusat, ukuran yang harus muat, serta sudut putar dan naik (radian). */
export interface Bidikan {
  pusat: [number, number, number];
  lebar: number;
  tinggi: number;
  putar: number;
  naik: number;
}

export const BIDIKAN: Record<Mode3D, Bidikan[]> = {
  gardu: [
    { pusat: [-1.95, 1.35, 0.3], lebar: 4.2, tinggi: 3.5, putar: 0.55, naik: 0.3 },
    { pusat: [1.2, 1.35, 1.6], lebar: 5, tinggi: 3.4, putar: 0.3, naik: 0.26 },
    { pusat: [0.35, 1.9, -0.3], lebar: 10.4, tinggi: 6, putar: 0.72, naik: 0.42 },
  ],
  relay: [
    { pusat: [-0.85, 1.55, -0.5], lebar: 5.9, tinggi: 4, putar: 0.35, naik: 0.16 },
    { pusat: [1.6, 1.15, 0.9], lebar: 4.2, tinggi: 3.2, putar: 0.62, naik: 0.42 },
    { pusat: [0.2, 1.5, 0.1], lebar: 6.6, tinggi: 4.4, putar: 0.7, naik: 0.32 },
  ],
  plts: [
    { pusat: [-1, 0.4, -0.2], lebar: 6.2, tinggi: 3.6, putar: 0.35, naik: 0.5 },
    { pusat: [3.3, 0.75, 1.4], lebar: 3.4, tinggi: 2.6, putar: 0.7, naik: 0.32 },
    { pusat: [0.4, 0.4, 0.3], lebar: 9.6, tinggi: 5, putar: 0.62, naik: 0.62 },
  ],
  trafo: [
    { pusat: [0, 1.75, 0], lebar: 5.5, tinggi: 4.4, putar: 0.6, naik: 0.2 },
    { pusat: [0, 2.6, 0], lebar: 6.9, tinggi: 6.6, putar: 0.42, naik: 0.2 },
    { pusat: [0, 1.95, 0], lebar: 6.1, tinggi: 5.2, putar: 0.16, naik: 0.12 },
    { pusat: [0, 1.75, 0], lebar: 5.8, tinggi: 4.6, putar: -0.55, naik: 0.26 },
  ],
};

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
        "Uji rasio belitan, faktor disipasi dielektrik bushing, tahanan belitan DC, serta SFRA sebelum penyalaan.",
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
      awam: { nama: ["Pemutus arus", "Circuit breaker"], isi: ["Memutus aliran listrik dalam hitungan milidetik saat terjadi gangguan.", "A giant switch. When something goes wrong it cuts the power in an instant."] },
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
      awam: { nama: ["Ruang kendali", "Control cabinet"], isi: ["Pusat kendali gardu. Memantau seluruh peralatan dan memberi perintah saat terjadi kondisi tidak normal.", "The brain of the substation. It watches every device and acts when something is off."] },
      isi: [
        "Injeksi sekunder proteksi diferensial (87T), jarak (21), interlock bay, dan integrasi sinyal SCADA ke pusat kendali.",
        "Secondary injection for differential (87T), distance (21), bay interlocks, and SCADA point-to-point verification.",
      ],
    },
  ],
  relay: [
    {
      id: "diff",
      awam: { nama: ["Pelindung trafo", "Transformer protection"], isi: ["Membandingkan arus yang masuk dan keluar trafo. Begitu tidak sama, listrik diputus dalam sekejap.", "Compares the current going in and out of the transformer. The moment they differ, power is cut."] },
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
      awam: { nama: ["Pelindung saluran", "Line protection"], isi: ["Memperkirakan letak gangguan di jaringan, lalu memutus bagian yang bermasalah saja.", "Estimates where a fault is on the line, then disconnects only the affected part."] },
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
      awam: { nama: ["Alat uji", "Test set"], isi: ["Menyimulasikan kondisi gangguan dengan arus kecil yang aman untuk memastikan proteksi bekerja dengan benar.", "Imitates a fault with a small, safe current to prove the protection reacts correctly."] },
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
      awam: { nama: ["Jalur perintah", "Trip signal"], isi: ["Lewat jalur ini perintah putus dikirim dari pelindung ke pemutus listrik.", "This is the path the trip command takes from the protection to the breaker."] },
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
      awam: { nama: ["Panel surya", "Solar panels"], isi: ["Mengubah cahaya matahari menjadi listrik arus searah, tanpa bagian yang bergerak.", "Turn sunlight into direct-current electricity. There are no moving parts."] },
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
      awam: { nama: ["Inverter dan trafo", "Inverter and transformer"], isi: ["Mengubah listrik panel menjadi listrik yang bisa dipakai pabrik, lalu menaikkan tegangannya.", "Converts panel output into power your plant can use, then steps up the voltage."] },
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
      awam: { nama: ["Pelampung", "Floats"], isi: ["Menahan panel di atas air. Untuk atap pabrik, bagian ini diganti rangka penyangga.", "Hold the panels on water. On a factory roof, this part is a mounting frame instead."] },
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
      awam: { nama: ["Kabel ke jaringan", "Cable to the grid"], isi: ["Menyalurkan listrik dari panel ke jaringan atau langsung ke fasilitas Anda.", "Carries power from the array to the grid or straight to your facility."] },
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
  ],  trafo: [
    {
      id: "isolator",
      kode: "",
      pos: [-1.05, 3.4, 0.5],
      judul: ["Isolator", "Bushing"],
      metrik: ["", ""],
      alat: "",
      isi: ["", ""],
      awam: { nama: ["Isolator", "Bushing"], isi: ["Jalan masuk kabel bertegangan tinggi. Piringannya menjaga listrik tidak melompat ke badan trafo.", "The way in for the high-voltage cable. The discs keep electricity from jumping to the tank."] },
    },
    {
      id: "sirip",
      kode: "",
      pos: [2.05, 1.5, 0.6],
      judul: ["Sirip pendingin", "Radiator"],
      metrik: ["", ""],
      alat: "",
      isi: ["", ""],
      awam: { nama: ["Sirip pendingin", "Radiator"], isi: ["Minyak panas lewat di sini dan didinginkan udara, dibantu kipas saat beban tinggi.", "Hot oil passes through here and is cooled by air, with fans helping at high load."] },
    },
    {
      id: "konservator",
      kode: "",
      pos: [1.25, 3.5, 0.3],
      judul: ["Tangki cadangan minyak", "Conservator"],
      metrik: ["", ""],
      alat: "",
      isi: ["", ""],
      awam: { nama: ["Tangki cadangan minyak", "Oil conservator"], isi: ["Minyak memuai saat panas. Tangki kecil ini memberinya ruang supaya tangki utama selalu penuh.", "Oil expands when hot. This small tank gives it room so the main tank always stays full."] },
    },
  ],
};
