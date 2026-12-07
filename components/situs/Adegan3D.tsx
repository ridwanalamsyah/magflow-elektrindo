"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

export type Mode3D = "gardu" | "plts" | "relay";

interface Titik {
  id: string;
  pos: [number, number, number];
  judul: [string, string];
  isi: [string, string];
}

/** Titik keterangan per adegan: [Indonesia, English]. */
const TITIK: Record<Mode3D, Titik[]> = {
  gardu: [
    {
      id: "trafo",
      pos: [-2.2, 2.3, 0.4],
      judul: ["Trafo daya 60 MVA", "60 MVA power transformer"],
      isi: [
        "Diuji rasio belitan, tahanan isolasi, SFRA dan tan delta sebelum diberi tegangan.",
        "Tested for turns ratio, insulation resistance, SFRA and tan delta before energising.",
      ],
    },
    {
      id: "pmt",
      pos: [1.4, 2.0, 1.8],
      judul: ["Pemutus tenaga 150 kV", "150 kV circuit breaker"],
      isi: [
        "Waktu buka-tutup, keserempakan kutub dan tahanan kontak diukur dengan CB analyzer.",
        "Open/close timing, pole synchronism and contact resistance measured with a CB analyzer.",
      ],
    },
    {
      id: "gantry",
      pos: [0.6, 4.6, -1.6],
      judul: ["Gantry dan busbar", "Gantry and busbar"],
      isi: [
        "Jalur penghantar dari saluran transmisi ke bay. Sambungan diperiksa dengan micro-ohm meter.",
        "Conductor path from the line into the bay. Joints checked with a micro-ohm meter.",
      ],
    },
    {
      id: "kontrol",
      pos: [3.6, 1.6, -2.6],
      judul: ["Gedung kontrol", "Control building"],
      isi: [
        "Panel proteksi dan SCADA. Fungsi interlock dan sinyal ke pusat kendali diuji satu per satu.",
        "Protection and SCADA panels. Interlocks and signals to the control centre are tested point by point.",
      ],
    },
  ],
  plts: [
    {
      id: "modul",
      pos: [-1.6, 1.0, -0.8],
      judul: ["Modul surya", "PV modules"],
      isi: [
        "Setiap string diukur tegangan terbuka, arus hubung singkat dan tahanan isolasinya.",
        "Every string is measured for open-circuit voltage, short-circuit current and insulation.",
      ],
    },
    {
      id: "inverter",
      pos: [3.3, 1.5, 1.4],
      judul: ["Inverter dan combiner", "Inverter and combiner"],
      isi: [
        "Uji fungsi proteksi anti-islanding dan kualitas daya sebelum sinkron ke jaringan.",
        "Anti-islanding protection and power quality tested before grid synchronisation.",
      ],
    },
    {
      id: "apung",
      pos: [-3.4, 0.4, 2.4],
      judul: ["Pelampung HDPE", "HDPE floats"],
      isi: [
        "Rangka apung menahan modul di atas waduk. Jalur kabel dan pembumian ikut diperiksa.",
        "Floating frames hold the modules above the reservoir. Cable routes and earthing are inspected too.",
      ],
    },
    {
      id: "jalur",
      pos: [0.2, 0.5, 2.9],
      judul: ["Jalur inspeksi", "Inspection walkway"],
      isi: [
        "Akses teknisi untuk termografi dan pembersihan modul berkala.",
        "Technician access for thermography and routine module cleaning.",
      ],
    },
  ],
  relay: [
    {
      id: "panel",
      pos: [-1.35, 2.3, -0.5],
      judul: ["Panel proteksi", "Protection panel"],
      isi: [
        "Relay jarak, diferensial dan arus lebih diuji karakteristik serta waktu kerjanya.",
        "Distance, differential and overcurrent relays tested for characteristics and operating time.",
      ],
    },
    {
      id: "cmc",
      pos: [2.4, 1.6, 1.2],
      judul: ["Alat uji injeksi sekunder", "Secondary injection test set"],
      isi: [
        "Menyuntikkan arus dan tegangan buatan untuk meniru gangguan, lalu mencatat respon relay.",
        "Injects simulated current and voltage faults and records the relay response.",
      ],
    },
    {
      id: "kabel",
      pos: [0.6, 1.1, 0.9],
      judul: ["Kabel uji", "Test leads"],
      isi: [
        "Terhubung ke terminal uji panel, sehingga rangkaian trafo arus tidak perlu dibuka.",
        "Connected to the panel test block so current transformer circuits stay closed.",
      ],
    },
    {
      id: "laptop",
      pos: [3.4, 2.4, -0.4],
      judul: ["Laporan uji", "Test report"],
      isi: [
        "Hasil langsung masuk form uji di aplikasi dan diterbitkan dengan kode QR verifikasi.",
        "Results go straight into the test form in the app and are issued with a QR verification code.",
      ],
    },
  ],
};

const WARNA = {
  aksen: 0x15499a,
  navy: 0x0e1a33,
  baja: 0x9aa3b2,
  bajaGelap: 0x5b6474,
  beton: 0xc9ccd2,
  putih: 0xeef0f3,
  merah: 0xd23c3c,
  air: 0x1b3a66,
  panel: 0x1a2d52,
};

function bahan(warna: number, opsi: Partial<THREE.MeshStandardMaterialParameters> = {}) {
  return new THREE.MeshStandardMaterial({ color: warna, roughness: 0.62, metalness: 0.18, ...opsi });
}

function kotak(w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  mesh.position.set(x, y, z);
  return mesh;
}

function tabung(r: number, h: number, m: THREE.Material, x: number, y: number, z: number, seg = 16) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), m);
  mesh.position.set(x, y, z);
  return mesh;
}

/** Isolator bertingkat: tumpukan cakram tipis di atas tiang. */
function isolator(m: THREE.Material, x: number, y: number, z: number, tinggi = 1.1) {
  const g = new THREE.Group();
  const n = 7;
  for (let i = 0; i < n; i++) {
    const c = tabung(0.13, 0.05, m, 0, (i / n) * tinggi, 0, 14);
    g.add(c);
  }
  g.add(tabung(0.05, tinggi, m, 0, tinggi / 2, 0, 8));
  g.position.set(x, y, z);
  return g;
}

function bangunGardu(): THREE.Group {
  const g = new THREE.Group();
  const beton = bahan(WARNA.beton, { roughness: 0.9, metalness: 0 });
  const baja = bahan(WARNA.baja, { metalness: 0.55, roughness: 0.4 });
  const bajaGelap = bahan(WARNA.bajaGelap, { metalness: 0.5, roughness: 0.45 });
  const keramik = bahan(WARNA.putih, { roughness: 0.3 });
  const aksen = bahan(WARNA.aksen, { roughness: 0.5 });

  g.add(kotak(12, 0.2, 9, bahan(0x2a3550, { roughness: 1, metalness: 0 }), 0, -0.1, 0));
  // Kerikil switchyard
  g.add(kotak(10.5, 0.04, 7.5, bahan(0x3a4560, { roughness: 1, metalness: 0 }), 0, 0.02, 0));

  // Trafo daya: badan, radiator, konservator, bushing
  const trafo = new THREE.Group();
  trafo.add(kotak(2.2, 0.3, 1.6, beton, 0, 0.15, 0));
  trafo.add(kotak(1.9, 1.5, 1.3, bajaGelap, 0, 1.05, 0));
  for (let i = 0; i < 6; i++) trafo.add(kotak(0.06, 1.2, 0.5, baja, -0.8 + i * 0.32, 1.0, 0.95));
  const konservator = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 1.4, 18), baja);
  konservator.rotation.z = Math.PI / 2;
  konservator.position.set(0, 2.05, -0.45);
  trafo.add(konservator);
  for (let i = 0; i < 3; i++) trafo.add(isolator(keramik, -0.55 + i * 0.55, 1.8, 0.2, 0.75));
  trafo.position.set(-2.2, 0, 0.4);
  g.add(trafo);

  // Bay: PMT, PMS, CT di tiga fasa
  for (let f = 0; f < 3; f++) {
    const z = 1.2 + f * 0.6;
    g.add(kotak(0.12, 0.9, 0.12, baja, 1.4, 0.45, z));
    g.add(kotak(0.5, 0.35, 0.35, aksen, 1.4, 1.05, z));
    g.add(isolator(keramik, 1.4, 1.22, z, 0.8));
    g.add(kotak(0.1, 1.1, 0.1, baja, -0.2, 0.55, z));
    g.add(isolator(keramik, -0.2, 1.1, z, 0.6));
    g.add(kotak(0.1, 1.2, 0.1, baja, 3.0, 0.6, z));
    g.add(isolator(keramik, 3.0, 1.2, z, 0.7));
  }

  // Gantry rangka
  const tiang = (x: number) => {
    const t = new THREE.Group();
    for (const dx of [-0.18, 0.18])
      for (const dz of [-0.18, 0.18]) t.add(kotak(0.06, 4.6, 0.06, baja, dx, 2.3, dz));
    for (let i = 0; i < 9; i++) {
      const s = kotak(0.42, 0.04, 0.04, baja, 0, 0.3 + i * 0.5, 0.18);
      s.rotation.z = i % 2 ? 0.7 : -0.7;
      t.add(s);
    }
    t.position.set(x, 0, -1.6);
    return t;
  };
  g.add(tiang(-3.6), tiang(4.6));
  g.add(kotak(8.6, 0.28, 0.32, baja, 0.5, 4.5, -1.6));

  // Busbar tiga fasa dan konduktor turun ke bay
  const kawat = bahan(0xc8ccd4, { metalness: 0.8, roughness: 0.3 });
  for (let f = 0; f < 3; f++) {
    const y = 4.2 - f * 0.0;
    const z = -1.9 + f * 0.3;
    const bus = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 8.2, 6), kawat);
    bus.rotation.z = Math.PI / 2;
    bus.position.set(0.5, y, z);
    g.add(bus);
    const turun = new THREE.CatmullRomCurve3([
      new THREE.Vector3(1.4, y, z),
      new THREE.Vector3(1.5, 3.0, z + 1.2),
      new THREE.Vector3(1.4, 2.05, 1.2 + f * 0.6),
    ]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(turun, 20, 0.02, 6), kawat));
  }

  // Gedung kontrol
  g.add(kotak(2.6, 1.8, 1.8, bahan(0xe6e8ec, { roughness: 0.8, metalness: 0 }), 3.6, 0.9, -2.9));
  g.add(kotak(2.8, 0.12, 2.0, bahan(WARNA.navy), 3.6, 1.86, -2.9));
  for (let i = 0; i < 3; i++) g.add(kotak(0.42, 0.5, 0.02, bahan(0x8fb3e6, { roughness: 0.1, metalness: 0.4 }), 2.8 + i * 0.75, 1.05, -1.99));
  g.add(kotak(0.5, 1.0, 0.02, aksen, 4.45, 0.5, -1.99));
  return g;
}

function bangunPlts(): THREE.Group {
  const g = new THREE.Group();
  const air = new THREE.Mesh(
    new THREE.CircleGeometry(16, 64),
    bahan(WARNA.air, { roughness: 0.18, metalness: 0.35, transparent: true, opacity: 0.95 }),
  );
  air.rotation.x = -Math.PI / 2;
  g.add(air);

  const apung = bahan(0xe9ecef, { roughness: 0.7, metalness: 0 });
  const modul = bahan(WARNA.panel, { roughness: 0.22, metalness: 0.55 });
  const bingkai = bahan(0xb7bec9, { metalness: 0.7, roughness: 0.35 });
  const kol = 8;
  const bar = 5;
  const jumlah = kol * bar;
  const geomApung = new THREE.BoxGeometry(0.78, 0.16, 0.9);
  const geomModul = new THREE.BoxGeometry(0.72, 0.03, 0.98);
  const geomBingkai = new THREE.BoxGeometry(0.76, 0.02, 1.02);
  const iApung = new THREE.InstancedMesh(geomApung, apung, jumlah);
  const iModul = new THREE.InstancedMesh(geomModul, modul, jumlah);
  const iBingkai = new THREE.InstancedMesh(geomBingkai, bingkai, jumlah);
  const m = new THREE.Object3D();
  let k = 0;
  for (let r = 0; r < bar; r++) {
    for (let c = 0; c < kol; c++) {
      const x = -3.6 + c * 0.88;
      const z = -2.4 + r * 1.15 + (r >= 3 ? 0.55 : 0);
      m.position.set(x, 0.08, z);
      m.rotation.set(0, 0, 0);
      m.updateMatrix();
      iApung.setMatrixAt(k, m.matrix);
      m.position.set(x, 0.34, z);
      m.rotation.set(-0.21, 0, 0);
      m.updateMatrix();
      iModul.setMatrixAt(k, m.matrix);
      m.position.y = 0.325;
      m.updateMatrix();
      iBingkai.setMatrixAt(k, m.matrix);
      k++;
    }
  }
  g.add(iApung, iBingkai, iModul);

  // Jalur inspeksi di antara baris 3 dan 4
  g.add(kotak(7.2, 0.08, 0.42, apung, -0.52, 0.12, 0.62 + 0.55 + 0.2));
  g.add(kotak(0.5, 0.08, 4.8, apung, 3.4, 0.12, 0.2));

  // Ponton inverter
  g.add(kotak(1.6, 0.22, 1.4, apung, 3.4, 0.12, 1.6));
  g.add(kotak(0.9, 0.9, 0.5, bahan(0xdfe3e8, { roughness: 0.5 }), 3.3, 0.68, 1.5));
  g.add(kotak(0.86, 0.12, 0.02, bahan(WARNA.aksen), 3.3, 0.95, 1.76));
  g.add(kotak(0.4, 0.6, 0.3, bahan(0x9aa3b2, { metalness: 0.5 }), 3.85, 0.53, 1.4));

  // Kabel ke darat
  const kabel = new THREE.CatmullRomCurve3([
    new THREE.Vector3(3.9, 0.25, 2.2),
    new THREE.Vector3(5.2, 0.06, 3.6),
    new THREE.Vector3(7.2, 0.06, 4.6),
  ]);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(kabel, 24, 0.03, 6), bahan(0x20252f)));
  return g;
}

function bangunRelay(): THREE.Group {
  const g = new THREE.Group();
  g.add(kotak(10, 0.1, 7, bahan(0x2a3550, { roughness: 1, metalness: 0 }), 0, -0.05, 0));

  // Deretan panel proteksi
  const badan = bahan(0xe3e6ea, { roughness: 0.55, metalness: 0.15 });
  const muka = bahan(0x1f2735, { roughness: 0.4 });
  for (let p = 0; p < 3; p++) {
    const x = -2.6 + p * 1.25;
    g.add(kotak(1.15, 2.6, 0.9, badan, x, 1.3, -1.0));
    for (let r = 0; r < 4; r++) {
      g.add(kotak(0.8, 0.32, 0.04, muka, x, 2.15 - r * 0.45, -0.53));
      g.add(
        kotak(0.05, 0.05, 0.03, bahan(r === 1 && p === 1 ? WARNA.merah : 0x3ecf8e, { emissive: r === 1 && p === 1 ? WARNA.merah : 0x3ecf8e, emissiveIntensity: 0.9 }), x - 0.3, 2.15 - r * 0.45, -0.5),
      );
    }
    g.add(kotak(0.9, 0.14, 0.05, bahan(WARNA.aksen), x, 0.5, -0.53));
  }

  // Troli dan alat uji
  const troli = bahan(0x3a4150, { metalness: 0.4 });
  g.add(kotak(1.3, 0.06, 0.8, troli, 2.4, 0.75, 1.2));
  for (const dx of [-0.6, 0.6]) for (const dz of [-0.35, 0.35]) g.add(kotak(0.04, 0.75, 0.04, troli, 2.4 + dx, 0.375, 1.2 + dz));
  g.add(kotak(1.0, 0.42, 0.6, bahan(0xd9dde3, { roughness: 0.4 }), 2.4, 1.0, 1.2));
  g.add(kotak(0.98, 0.08, 0.02, bahan(WARNA.aksen), 2.4, 1.16, 1.51));
  for (let i = 0; i < 6; i++)
    g.add(tabung(0.035, 0.04, bahan(i < 3 ? WARNA.merah : 0x1d1f24), 2.05 + i * 0.13, 0.92, 1.52, 10).rotateX(Math.PI / 2));

  // Laptop di meja
  g.add(kotak(1.4, 0.06, 0.8, bahan(0xbfc5cd), 3.4, 1.05, -0.4));
  for (const dx of [-0.6, 0.6]) g.add(kotak(0.06, 1.05, 0.7, bahan(0x9aa3b2), 3.4 + dx, 0.52, -0.4));
  g.add(kotak(0.6, 0.02, 0.42, bahan(0x2b2f36), 3.4, 1.09, -0.3));
  const layar = kotak(0.6, 0.4, 0.02, bahan(0x2b2f36), 3.4, 1.3, -0.52);
  layar.rotation.x = -0.25;
  g.add(layar);
  const isiLayar = kotak(0.54, 0.34, 0.005, bahan(0x10335f, { emissive: 0x15499a, emissiveIntensity: 0.6 }), 3.4, 1.3, -0.505);
  isiLayar.rotation.x = -0.25;
  g.add(isiLayar);

  // Kabel uji dari alat ke panel
  const warnaKabel = [WARNA.merah, 0xe6b422, 0x3b82f6, 0x1d1f24];
  warnaKabel.forEach((w, i) => {
    const c = new THREE.CatmullRomCurve3([
      new THREE.Vector3(2.05 + i * 0.13, 0.92, 1.55),
      new THREE.Vector3(1.4, 0.15, 1.2 + i * 0.05),
      new THREE.Vector3(-0.4, 0.2, 0.1),
      new THREE.Vector3(-1.35, 0.5, -0.5),
    ]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(c, 40, 0.018, 6), bahan(w)));
  });
  return g;
}

const PEMBANGUN: Record<Mode3D, () => THREE.Group> = { gardu: bangunGardu, plts: bangunPlts, relay: bangunRelay };
const KAMERA: Record<Mode3D, { pos: [number, number, number]; target: [number, number, number] }> = {
  gardu: { pos: [8.5, 6.5, 9], target: [0.4, 1.4, 0] },
  plts: { pos: [7.5, 5.5, 8], target: [0, 0.3, 0.2] },
  relay: { pos: [6.5, 4.2, 6.5], target: [0.6, 1.2, 0] },
};

function buangGrup(obj: THREE.Object3D) {
  obj.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.geometry) m.geometry.dispose();
    const mat = m.material as THREE.Material | THREE.Material[] | undefined;
    if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
    else mat?.dispose();
  });
}

/**
 * Adegan WebGL: putar dengan seret, perbesar dengan cubit atau tombol, ketuk titik untuk keterangan.
 * Hanya merender saat terlihat di layar. Tanpa putar otomatis bila pengguna memilih gerak dikurangi.
 */
export default function Adegan3D({ mode, isEn }: { mode: Mode3D; isEn: boolean }) {
  const wadahRef = useRef<HTMLDivElement | null>(null);
  const titikRef = useRef<(HTMLButtonElement | null)[]>([]);
  const apiRef = useRef<{ zoom: (f: number) => void; fokus: (p: [number, number, number] | null) => void } | null>(null);
  const [aktif, setAktif] = useState<string | null>(null);
  const aktifRef = useRef<string | null>(null);
  aktifRef.current = aktif;
  const [gagal, setGagal] = useState(false);
  const daftar = TITIK[mode];
  const L = isEn ? 1 : 0;

  useEffect(() => {
    setAktif(null);
    const wadah = wadahRef.current;
    if (!wadah) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
    } catch {
      setGagal(true);
      return;
    }
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.domElement.className = "block h-full w-full";
    renderer.domElement.setAttribute("aria-hidden", "true");
    wadah.prepend(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x0e1a33, mode === "plts" ? 12 : 18, mode === "plts" ? 26 : 34);
    scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x1a2238, 1.1));
    const matahari = new THREE.DirectionalLight(0xffffff, 1.9);
    matahari.position.set(6, 10, 4);
    scene.add(matahari);
    const isi = new THREE.DirectionalLight(0x9db8e8, 0.5);
    isi.position.set(-6, 4, -5);
    scene.add(isi);

    const model = PEMBANGUN[mode]();
    scene.add(model);

    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 80);
    const awal = KAMERA[mode];
    camera.position.set(...awal.pos);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...awal.target);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.enableZoom = false; // roda mouse tidak membajak gulir halaman; zoom lewat tombol/cubit
    controls.minDistance = 5;
    controls.maxDistance = 24;
    controls.minPolarAngle = 0.25;
    controls.maxPolarAngle = Math.PI / 2 - 0.08;
    controls.autoRotate = !reduced;
    controls.autoRotateSpeed = 0.55;
    controls.update();

    // Cubit dua jari tetap aktif di layar sentuh.
    controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_ROTATE };
    const izinkanZoomSentuh = (e: PointerEvent) => {
      controls.enableZoom = e.pointerType === "touch";
    };
    renderer.domElement.addEventListener("pointerdown", izinkanZoomSentuh);

    let diam: ReturnType<typeof setTimeout> | undefined;
    const mulaiInteraksi = () => {
      controls.autoRotate = false;
      clearTimeout(diam);
    };
    const selesaiInteraksi = () => {
      clearTimeout(diam);
      if (!reduced) diam = setTimeout(() => (controls.autoRotate = true), 6000);
    };
    controls.addEventListener("start", mulaiInteraksi);
    controls.addEventListener("end", selesaiInteraksi);
    // Berhenti berputar selama kursor di atas adegan, supaya angka mudah diklik.
    const masuk = (e: PointerEvent) => e.pointerType === "mouse" && mulaiInteraksi();
    const keluar = (e: PointerEvent) => e.pointerType === "mouse" && !aktifRef.current && selesaiInteraksi();
    wadah.addEventListener("pointerenter", masuk);
    wadah.addEventListener("pointerleave", keluar);

    const targetFokus = new THREE.Vector3().copy(controls.target);
    const jarakAwal = camera.position.distanceTo(controls.target);
    const jarakTujuan = { nilai: jarakAwal };
    apiRef.current = {
      zoom: (f) => {
        jarakTujuan.nilai = THREE.MathUtils.clamp(camera.position.distanceTo(controls.target) * f, controls.minDistance, controls.maxDistance);
        mulaiInteraksi();
        selesaiInteraksi();
      },
      fokus: (p) => {
        if (p) {
          targetFokus.set(p[0] * 0.4 + awal.target[0] * 0.6, p[1] * 0.4 + awal.target[1] * 0.6, p[2] * 0.4 + awal.target[2] * 0.6);
          jarakTujuan.nilai = Math.max(controls.minDistance, jarakAwal * 0.8, camera.position.distanceTo(controls.target) * 0.9);
          mulaiInteraksi();
        } else {
          targetFokus.set(...awal.target);
          selesaiInteraksi();
        }
      },
    };

    const ukur = () => {
      const w = wadah.clientWidth;
      const h = wadah.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      // Layar sempit: mundurkan kamera agar seluruh model tetap masuk bingkai.
      jarakTujuan.nilai = THREE.MathUtils.clamp(jarakAwal * Math.max(1, 1.5 / camera.aspect), controls.minDistance, controls.maxDistance);
    };
    ukur();
    const ro = new ResizeObserver(ukur);
    ro.observe(wadah);

    let terlihat = true;
    const io = new IntersectionObserver(([e]) => {
      terlihat = e.isIntersecting;
      if (terlihat && !raf) raf = requestAnimationFrame(putar);
    });
    io.observe(wadah);

    const v = new THREE.Vector3();
    const arah = new THREE.Vector3();
    let raf = 0;
    const putar = () => {
      raf = 0;
      if (!terlihat || document.hidden) return;
      // Bergerak halus ke titik fokus dan jarak yang diminta.
      const kecepatan = reduced ? 1 : 0.08;
      controls.target.lerp(targetFokus, kecepatan);
      arah.copy(camera.position).sub(controls.target);
      const d = arah.length();
      if (Math.abs(d - jarakTujuan.nilai) > 0.01) {
        arah.setLength(d + (jarakTujuan.nilai - d) * kecepatan);
        camera.position.copy(controls.target).add(arah);
      }
      controls.update();
      renderer.render(scene, camera);
      // Titik keterangan mengikuti proyeksi 3D.
      const w = wadah.clientWidth;
      const h = wadah.clientHeight;
      TITIK[mode].forEach((t, i) => {
        const el = titikRef.current[i];
        if (!el) return;
        v.set(...t.pos).project(camera);
        const di = v.z < 1;
        el.style.transform = `translate(${((v.x + 1) / 2) * w}px, ${((1 - v.y) / 2) * h}px) translate(-50%, -50%)`;
        el.style.opacity = di ? "1" : "0";
      });
      raf = requestAnimationFrame(putar);
    };
    const saatTampil = () => {
      if (!document.hidden && !raf) raf = requestAnimationFrame(putar);
    };
    document.addEventListener("visibilitychange", saatTampil);
    raf = requestAnimationFrame(putar);

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(diam);
      document.removeEventListener("visibilitychange", saatTampil);
      ro.disconnect();
      io.disconnect();
      renderer.domElement.removeEventListener("pointerdown", izinkanZoomSentuh);
      wadah.removeEventListener("pointerenter", masuk);
      wadah.removeEventListener("pointerleave", keluar);
      controls.dispose();
      buangGrup(model);
      renderer.dispose();
      renderer.domElement.remove();
      apiRef.current = null;
    };
  }, [mode]);

  const pilih = (t: Titik | null) => {
    setAktif(t?.id ?? null);
    apiRef.current?.fokus(t ? t.pos : null);
  };
  const terpilih = daftar.find((t) => t.id === aktif) ?? null;

  if (gagal) {
    return (
      <div className="flex h-full items-center justify-center p-6 text-center text-xs text-white/60">
        {isEn ? "3D view is not supported on this browser." : "Tampilan 3D tidak didukung peramban ini."}
      </div>
    );
  }

  return (
    <div ref={wadahRef} className="relative h-full w-full cursor-grab overflow-hidden active:cursor-grabbing">
      {daftar.map((t, i) => (
        <button
          key={t.id}
          ref={(el) => {
            titikRef.current[i] = el;
          }}
          type="button"
          onClick={() => pilih(aktif === t.id ? null : t)}
          aria-pressed={aktif === t.id}
          aria-label={t.judul[L]}
          className="absolute top-0 left-0 grid size-8 place-items-center opacity-0 transition-opacity duration-300"
        >
          <span
            className={`grid size-5 place-items-center rounded-full border text-[10px] font-semibold tabular-nums shadow-md transition ${
              aktif === t.id ? "border-white bg-white text-[#15499A]" : "border-white/70 bg-[#15499A] text-white hover:scale-110"
            }`}
          >
            {i + 1}
          </span>
        </button>
      ))}

      <div className="absolute top-3 right-3 flex flex-col overflow-hidden rounded-lg border border-white/15 bg-[#0E1A33]/70 backdrop-blur-sm">
        <button type="button" onClick={() => apiRef.current?.zoom(0.8)} aria-label={isEn ? "Zoom in" : "Perbesar"} className="grid size-8 place-items-center text-white/80 hover:bg-white/10 hover:text-white">
          <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
            <path d="M8 3v10M3 8h10" />
          </svg>
        </button>
        <span className="h-px bg-white/15" />
        <button type="button" onClick={() => apiRef.current?.zoom(1.25)} aria-label={isEn ? "Zoom out" : "Perkecil"} className="grid size-8 place-items-center text-white/80 hover:bg-white/10 hover:text-white">
          <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
            <path d="M3 8h10" />
          </svg>
        </button>
      </div>

      {terpilih ? (
        <div role="status" className="absolute right-3 bottom-3 left-3 rounded-xl border border-white/15 bg-[#0E1A33]/90 p-3.5 text-left backdrop-blur-sm sm:right-auto sm:max-w-[320px]">
          <div className="flex items-start justify-between gap-3">
            <p className="text-[13px] font-semibold text-white">{terpilih.judul[L]}</p>
            <button type="button" onClick={() => pilih(null)} aria-label={isEn ? "Close" : "Tutup"} className="-mt-1 -mr-1 grid size-6 place-items-center rounded text-white/60 hover:text-white">
              <svg viewBox="0 0 16 16" className="size-3" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
                <path d="M4 4l8 8M12 4l-8 8" />
              </svg>
            </button>
          </div>
          <p className="mt-1 text-[12px] leading-relaxed text-white/70">{terpilih.isi[L]}</p>
        </div>
      ) : (
        <p className="pointer-events-none absolute bottom-3 left-3 text-[11px] text-white/50">
          {isEn ? "Drag to orbit · tap a number for details" : "Seret untuk memutar · ketuk angka untuk keterangan"}
        </p>
      )}
    </div>
  );
}
