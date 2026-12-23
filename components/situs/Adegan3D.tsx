"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

import { BIDIKAN, TITIK_3D, type Mode3D, type TitikSpek3D } from "./data3d";

import { bangunTrafo } from "./trafo3d";

export { TITIK_3D, type Mode3D, type TitikSpek3D };

interface JalurPulsa {
  kurva: THREE.CatmullRomCurve3;
  meshInti: THREE.Mesh;
  meshHalo: THREE.Mesh;
  kecepatan: number;
  offset: number;
}

/** Membuat environment map studio prosedural (tanpa aset luar) agar logam & kaca X-Ray memantulkan cahaya realistis ala ON.Energy. */
function buatLingkunganStudio(renderer: THREE.WebGLRenderer): THREE.WebGLRenderTarget {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const studio = new THREE.Scene();
  studio.background = new THREE.Color(0x061020);

  const panel = (w: number, h: number, hex: number, intensitas: number, x: number, y: number, z: number, rx = 0, ry = 0) => {
    const c = new THREE.Color(hex).multiplyScalar(intensitas);
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }),
    );
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, 0);
    studio.add(m);
  };

  // Softbox atas, rim biru kobalt kiri, strip putih tajam kanan, dan pantulan tembaga hangat
  panel(18, 12, 0xe8f1ff, 2.6, 0, 10, 0, Math.PI / 2, 0);
  panel(14, 9, 0x3b82f6, 2.2, -11, 4, 3, 0, Math.PI / 2);
  panel(14, 8, 0xffffff, 2.4, 11, 5, -2, 0, -Math.PI / 2);
  panel(12, 5, 0xf59e0b, 0.9, -4, 1.5, -10, 0, 0);
  panel(24, 24, 0x0b1f3f, 0.8, 0, -6, 0, -Math.PI / 2, 0);

  const rt = pmrem.fromScene(studio, 0.045);
  studio.traverse((o) => {
    const m = o as THREE.Mesh;
    m.geometry?.dispose();
    (m.material as THREE.Material | undefined)?.dispose();
  });
  pmrem.dispose();
  return rt;
}

function tambahGarisCad(induk: THREE.Object3D, geom: THREE.BufferGeometry, hex = 0x7fb3ff, opacity = 0.45, sudut = 22) {
  const edges = new THREE.EdgesGeometry(geom, sudut);
  const garis = new THREE.LineSegments(
    edges,
    new THREE.LineBasicMaterial({ color: hex, transparent: true, opacity }),
  );
  induk.add(garis);
  return garis;
}

function buatLantaiCad(ukuran = 15): THREE.Group {
  const g = new THREE.Group();
  const grid = new THREE.GridHelper(ukuran, 20, 0x3b82f6, 0x1e3a6d);
  const matArr = Array.isArray(grid.material) ? grid.material : [grid.material];
  matArr.forEach((m, idx) => {
    m.transparent = true;
    m.opacity = idx === 0 ? 0.34 : 0.16;
  });
  grid.position.y = 0.01;
  g.add(grid);

  // Cincin skala radar CAD tipis
  for (const r of [3.4, 5.8]) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(r - 0.018, r, 72),
      new THREE.MeshBasicMaterial({ color: 0x60a5fa, transparent: true, opacity: 0.2, side: THREE.DoubleSide }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.015;
    g.add(ring);
  }
  return g;
}

function tambahPulsa(
  induk: THREE.Group,
  daftar: JalurPulsa[],
  titik: THREE.Vector3[],
  warnaInti: number,
  warnaHalo: number,
  kecepatan: number,
  jumlahPaket = 2,
) {
  const kurva = new THREE.CatmullRomCurve3(titik);
  // Pipa konduktor bercahaya tipis
  const pipa = new THREE.Mesh(
    new THREE.TubeGeometry(kurva, 36, 0.022, 8, false),
    new THREE.MeshStandardMaterial({
      color: warnaHalo,
      emissive: warnaHalo,
      emissiveIntensity: 0.45,
      metalness: 0.6,
      roughness: 0.25,
    }),
  );
  induk.add(pipa);

  for (let i = 0; i < jumlahPaket; i++) {
    const meshInti = new THREE.Mesh(
      new THREE.SphereGeometry(0.068, 12, 12),
      new THREE.MeshBasicMaterial({ color: warnaInti }),
    );
    const meshHalo = new THREE.Mesh(
      new THREE.SphereGeometry(0.155, 12, 12),
      new THREE.MeshBasicMaterial({ color: warnaHalo, transparent: true, opacity: 0.36 }),
    );
    induk.add(meshInti, meshHalo);
    daftar.push({
      kurva,
      meshInti,
      meshHalo,
      kecepatan,
      offset: i / jumlahPaket,
    });
  }
}

function isolatorShed(keramik: THREE.Material, intiBaja: THREE.Material, x: number, y: number, z: number, tinggi = 1.05, miringZ = 0) {
  const g = new THREE.Group();
  const n = 9;
  for (let i = 0; i < n; i++) {
    const r = i % 2 === 0 ? 0.135 : 0.105;
    const cakram = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.86, r, 0.042, 16), keramik);
    cakram.position.y = 0.08 + (i / n) * (tinggi - 0.12);
    g.add(cakram);
  }
  const batang = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.055, tinggi, 12), intiBaja);
  batang.position.y = tinggi / 2;
  g.add(batang);
  const terminal = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.18, 10), intiBaja);
  terminal.position.y = tinggi + 0.08;
  g.add(terminal);
  g.position.set(x, y, z);
  g.rotation.z = miringZ;
  return g;
}

interface HasilBangun {
  grup: THREE.Group;
  cangkangXray: THREE.MeshStandardMaterial[];
  garisXray: THREE.LineBasicMaterial[];
  pulsa: JalurPulsa[];
  animEkstra?: (t: number) => void;
  /** Dipanggil dengan kemajuan gulir 0..1 pada mode latar. */
  gulir?: (p: number) => void;
  /** Menggeser posisi titik sentuh mengikuti bagian yang bergerak. */
  titik?: (id: string, v: THREE.Vector3) => void;
}

/** 1) GARDU INDUK 500 kV & TRAFO DAYA X-RAY (Beranda & Layanan) */
function bangunGarduXray(): HasilBangun {
  const g = new THREE.Group();
  const cangkangXray: THREE.MeshStandardMaterial[] = [];
  const garisXray: THREE.LineBasicMaterial[] = [];
  const pulsa: JalurPulsa[] = [];

  g.add(buatLantaiCad(15));

  const bajaGelap = new THREE.MeshStandardMaterial({ color: 0x1c2b45, metalness: 0.82, roughness: 0.28 });
  const bajaTerang = new THREE.MeshStandardMaterial({ color: 0xaab6c8, metalness: 0.86, roughness: 0.24 });
  const beton = new THREE.MeshStandardMaterial({ color: 0x162338, metalness: 0.2, roughness: 0.82 });
  const keramik = new THREE.MeshStandardMaterial({ color: 0xdbe7f8, metalness: 0.15, roughness: 0.22 });
  const biruKobalt = new THREE.MeshStandardMaterial({
    color: 0x15499a,
    emissive: 0x0d3677,
    emissiveIntensity: 0.35,
    metalness: 0.65,
    roughness: 0.3,
  });

  // Pad pondasi switchyard presisi
  const padUtama = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.12, 8.2), beton);
  padUtama.position.set(0.2, -0.06, -0.2);
  padUtama.name = "pad-pondasi";
  tambahGarisCad(padUtama, padUtama.geometry, 0x3b82f6, 0.35);
  g.add(padUtama);

  // Trafo yang sama dengan halaman "Di dalam trafo"; isolatornya tepat di titik sambung kabel (jarak 0,54 m).
  const mesinTrafo = bangunTrafo();
  const trafo = mesinTrafo.grup;
  trafo.scale.setScalar(0.635);
  trafo.position.set(-2.02, 0, 0.3);
  g.add(trafo);

  // === BAY 3-FASA: PMT SF6, CT, & PMS ===
  for (let f = 0; f < 3; f++) {
    const z = 0.95 + f * 0.68;
    // CT (Current Transformer) dekat trafo
    const kakiCt = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.95, 0.14), bajaTerang);
    kakiCt.position.set(-0.25, 0.48, z);
    const kepalaCt = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.26, 16), biruKobalt);
    kepalaCt.rotation.z = Math.PI / 2;
    kepalaCt.position.set(-0.25, 1.72, z);
    g.add(kakiCt, isolatorShed(keramik, bajaTerang, -0.25, 0.95, z, 0.68), kepalaCt);

    // PMT SF6 Live-Tank
    const kakiPmt = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.92, 0.16), bajaTerang);
    kakiPmt.position.set(1.35, 0.46, z);
    const mekanikPmt = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.36, 0.36), biruKobalt);
    mekanikPmt.position.set(1.35, 1.02, z);
    tambahGarisCad(mekanikPmt, mekanikPmt.geometry, 0x93c5fd, 0.55);
    const ruangSf6 = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.72, 16), keramik);
    ruangSf6.rotation.z = Math.PI / 2;
    ruangSf6.position.set(1.35, 2.12, z);
    g.add(kakiPmt, mekanikPmt, isolatorShed(keramik, bajaTerang, 1.35, 1.2, z, 0.85), ruangSf6);

    // PMS Line Disconnector
    const kakiPms = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.05, 0.14), bajaTerang);
    kakiPms.position.set(2.9, 0.52, z);
    g.add(kakiPms, isolatorShed(keramik, bajaTerang, 2.9, 1.05, z, 0.78));
  }

  // === GANTRY BAJA LATTICE & BUSBAR ATAS ===
  const buatMenaraGantry = (x: number) => {
    const t = new THREE.Group();
    for (const dx of [-0.22, 0.22]) {
      for (const dz of [-0.22, 0.22]) {
        const kolom = new THREE.Mesh(new THREE.BoxGeometry(0.055, 4.7, 0.055), bajaTerang);
        kolom.position.set(dx, 2.35, dz);
        t.add(kolom);
      }
    }
    for (let i = 0; i < 9; i++) {
      const silang = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.032, 0.032), bajaTerang);
      silang.position.set(0, 0.35 + i * 0.5, 0.22);
      silang.rotation.z = i % 2 === 0 ? 0.68 : -0.68;
      const silangBelakang = silang.clone();
      silangBelakang.position.z = -0.22;
      t.add(silang, silangBelakang);
    }
    t.position.set(x, 0, -1.55);
    return t;
  };
  g.add(buatMenaraGantry(-3.8), buatMenaraGantry(4.6));
  const balokGantry = new THREE.Mesh(new THREE.BoxGeometry(8.9, 0.32, 0.38), bajaTerang);
  balokGantry.position.set(0.4, 4.55, -1.55);
  tambahGarisCad(balokGantry, balokGantry.geometry, 0x93c5fd, 0.45);
  g.add(balokGantry);

  // === KABINET PROTEKSI IEC 61850 (Kanan Belakang, gaya ON.Energy X-Ray) ===
  const rumahKontrol = new THREE.Group();
  rumahKontrol.position.set(3.75, 0, -2.45);
  const cangkangKontrolMat = new THREE.MeshStandardMaterial({
    color: 0x102544,
    metalness: 0.75,
    roughness: 0.25,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  });
  cangkangXray.push(cangkangKontrolMat);
  const geomKontrol = new THREE.BoxGeometry(2.3, 2.15, 1.35);
  const kotakKontrol = new THREE.Mesh(geomKontrol, cangkangKontrolMat);
  kotakKontrol.position.y = 1.08;
  const gKontrol = tambahGarisCad(kotakKontrol, geomKontrol, 0x7fb3ff, 0.65);
  garisXray.push(gKontrol.material as THREE.LineBasicMaterial);
  rumahKontrol.add(kotakKontrol);

  for (let rk = 0; rk < 3; rk++) {
    const rak = new THREE.Mesh(new THREE.BoxGeometry(0.56, 1.78, 0.75), bajaGelap);
    rak.position.set(-0.66 + rk * 0.66, 0.96, 0);
    tambahGarisCad(rak, rak.geometry, 0x60a5fa, 0.4);
    rumahKontrol.add(rak);
    const led = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.14, 0.03),
      new THREE.MeshBasicMaterial({ color: rk === 1 ? 0x60a5fa : 0x34d399 }),
    );
    led.position.set(-0.66 + rk * 0.66, 1.48, 0.39);
    rumahKontrol.add(led);
  }
  g.add(rumahKontrol);

  // === ALIRAN PULSA ENERGI 3-FASA (Gantry -> PMS -> PMT -> CT -> Bushing Trafo -> Kontrol) ===
  for (let f = 0; f < 3; f++) {
    const zBus = -1.85 + f * 0.3;
    const zBay = 0.95 + f * 0.68;
    const xBushing = -2.15 + (-0.54 + f * 0.54);

    // Busbar atas horizontal
    const bus = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 8.4, 8), bajaTerang);
    bus.rotation.z = Math.PI / 2;
    bus.position.set(0.4, 4.22, zBus);
    g.add(bus);

    tambahPulsa(
      g,
      pulsa,
      [
        new THREE.Vector3(3.4, 4.22, zBus),
        new THREE.Vector3(2.9, 1.92, zBay),
        new THREE.Vector3(1.35, 2.12, zBay),
        new THREE.Vector3(-0.25, 1.72, zBay),
        new THREE.Vector3(xBushing, 2.56, 0.66),
      ],
      0xffffff,
      0x60a5fa,
      0.26,
      2,
    );
  }

  // Jalur telemetri serat optik sekunder dari PMT/Trafo ke Kabinet Proteksi IEC 61850
  tambahPulsa(
    g,
    pulsa,
    [
      new THREE.Vector3(-1.1, 0.2, 0.35),
      new THREE.Vector3(1.35, 0.2, 0.1),
      new THREE.Vector3(3.75, 0.2, -1.6),
      new THREE.Vector3(3.75, 1.2, -1.9),
    ],
    0x6ee7b7,
    0x10b981,
    0.34,
    2,
  );

  return { grup: g, cangkangXray, garisXray, pulsa, animEkstra: mesinTrafo.animEkstra };
}

/** 2) KABINET MULTI-BAY PROTEKSI X-RAY ALA ON.ENERGY & INJEKSI OMICRON CMC 356 (/tc & /layanan) */
function bangunRelayOnEnergy(): HasilBangun {
  const g = new THREE.Group();
  const cangkangXray: THREE.MeshStandardMaterial[] = [];
  const garisXray: THREE.LineBasicMaterial[] = [];
  const pulsa: JalurPulsa[] = [];

  g.add(buatLantaiCad(13));

  const obsidian = new THREE.MeshStandardMaterial({ color: 0x121e33, metalness: 0.85, roughness: 0.24 });
  const modulGelap = new THREE.MeshStandardMaterial({ color: 0x182844, metalness: 0.78, roughness: 0.3 });
  const baja = new THREE.MeshStandardMaterial({ color: 0x9fb0c7, metalness: 0.88, roughness: 0.22 });
  const tembaga = new THREE.MeshStandardMaterial({
    color: 0xe07a16,
    emissive: 0x9a3412,
    emissiveIntensity: 0.42,
    metalness: 0.9,
    roughness: 0.18,
  });
  const biruOmicron = new THREE.MeshStandardMaterial({
    color: 0x15499a,
    emissive: 0x0f3878,
    emissiveIntensity: 0.4,
    metalness: 0.65,
    roughness: 0.26,
  });

  // === MONOLITH 4-BAY PROTECTION SWITCHGEAR CABINET (Siluet langsung terinspirasi ON.Energy) ===
  const kabinet = new THREE.Group();
  kabinet.position.set(-0.85, 0, -0.65);

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.18, 1.32), obsidian);
  plinth.position.y = 0.09;
  tambahGarisCad(plinth, plinth.geometry, 0x60a5fa, 0.45);
  kabinet.add(plinth);

  // Cangkang luar X-Ray kaca/baja
  const matCangkang = new THREE.MeshStandardMaterial({
    color: 0x132a4e,
    metalness: 0.82,
    roughness: 0.2,
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
  });
  cangkangXray.push(matCangkang);
  const geomCangkang = new THREE.BoxGeometry(5.36, 3.05, 1.22);
  const cangkang = new THREE.Mesh(geomCangkang, matCangkang);
  cangkang.position.y = 1.7;
  const gCangkang = tambahGarisCad(cangkang, geomCangkang, 0x8ab8ff, 0.75);
  garisXray.push(gCangkang.material as THREE.LineBasicMaterial);
  kabinet.add(cangkang);

  // Busbar tembaga utama horizontal & vertikal di dalam kabinet (terlihat lewat X-Ray!)
  for (let b = 0; b < 3; b++) {
    const busH = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.055, 0.045), tembaga);
    busH.position.set(0, 2.92 - b * 0.11, -0.34);
    kabinet.add(busH);
  }

  // 4 Kolom Bay × 5 Laci Modul IED Proteksi (persis komposisi matriks ON.Energy!)
  const layarAktif: THREE.MeshBasicMaterial[] = [];
  for (let kol = 0; kol < 4; kol++) {
    const x = -1.95 + kol * 1.3;

    // Busbar tembaga vertikal per bay
    const busV = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.55, 0.04), tembaga);
    busV.position.set(x + 0.36, 1.55, -0.3);
    kabinet.add(busV);

    // Sekat rangka antar-bay
    const rangkaBay = new THREE.Mesh(new THREE.BoxGeometry(1.22, 2.86, 1.06), obsidian);
    rangkaBay.position.set(x, 1.62, -0.02);
    // Jadikan rangka berongga lewat garis CAD & modul maju
    rangkaBay.material = matCangkang;
    tambahGarisCad(rangkaBay, rangkaBay.geometry, 0x60a5fa, 0.35);
    kabinet.add(rangkaBay);

    for (let bar = 0; bar < 5; bar++) {
      const y = 0.52 + bar * 0.53;
      const laci = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.44, 0.78), modulGelap);
      laci.position.set(x, y, 0.08);
      tambahGarisCad(laci, laci.geometry, 0x7fb3ff, 0.42);
      kabinet.add(laci);

      // Layar OLED gelombang IED
      const isFokus = (kol === 0 && bar === 3) || (kol === 1 && bar === 3) || (kol === 2 && bar === 2);
      const matLayar = new THREE.MeshBasicMaterial({
        color: isFokus ? 0x60a5fa : 0x1d4ed8,
      });
      if (isFokus) layarAktif.push(matLayar);
      const oled = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.2), matLayar);
      oled.position.set(x - 0.24, y + 0.02, 0.475);
      kabinet.add(oled);

      // Handle mekanis & indikator LED status
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.04), baja);
      handle.position.set(x + 0.42, y, 0.48);
      const warnaLed = kol === 1 && bar === 3 ? 0xf59e0b : 0x34d399;
      const led = new THREE.Mesh(
        new THREE.SphereGeometry(0.024, 8, 8),
        new THREE.MeshBasicMaterial({ color: warnaLed }),
      );
      led.position.set(x + 0.12, y + 0.08, 0.48);
      kabinet.add(handle, led);
    }
  }
  g.add(kabinet);

  // === UNIT ALAT UJI INJEKSI SEKUNDER OMICRON CMC 356 ===
  const mejaUji = new THREE.Group();
  mejaUji.position.set(2.35, 0, 1.35);

  // Dudukan flight-case teknisi
  const stand = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.76, 0.95), obsidian);
  stand.position.y = 0.38;
  tambahGarisCad(stand, stand.geometry, 0x60a5fa, 0.45);
  mejaUji.add(stand);

  // Sasis Omicron CMC 356 biru-perak presisi
  const cmc = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.46, 0.76), baja);
  cmc.position.y = 1.01;
  tambahGarisCad(cmc, cmc.geometry, 0x93c5fd, 0.55);
  const bezelCmc = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.42, 0.04), biruOmicron);
  bezelCmc.position.set(0, 1.01, -0.37);
  mejaUji.add(cmc, bezelCmc);

  // 6 Soket output injeksi 3-fasa bercahaya
  const warnaSoket = [0xef4444, 0xf59e0b, 0x3b82f6, 0x10b981];
  for (let i = 0; i < 4; i++) {
    const soket = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.036, 0.05, 12),
      new THREE.MeshBasicMaterial({ color: warnaSoket[i] }),
    );
    soket.rotation.x = Math.PI / 2;
    soket.position.set(-0.36 + i * 0.24, 1.0, -0.4);
    mejaUji.add(soket);
  }
  g.add(mejaUji);

  // === 4 JALUR PULSA INJEKSI ARUS GANGGUAN & BALIKAN SINYAL TRIP GOOSE ===
  const targetBayX = [-2.8, -1.5, -0.2, 1.1];
  warnaSoket.forEach((hex, idx) => {
    tambahPulsa(
      g,
      pulsa,
      [
        new THREE.Vector3(2.35 + (-0.36 + idx * 0.24), 1.0, 0.95),
        new THREE.Vector3(1.5 - idx * 0.35, 0.24, 0.65),
        new THREE.Vector3(targetBayX[idx], 0.35, 0.15),
        new THREE.Vector3(targetBayX[idx], 1.58 + (idx % 2) * 0.53, -0.17),
      ],
      0xffffff,
      hex,
      0.32 + idx * 0.03,
      2,
    );
  });

  return {
    grup: g,
    cangkangXray,
    garisXray,
    pulsa,
    animEkstra: (t) => {
      const denyut = 0.78 + Math.sin(t * 4.2) * 0.22;
      for (const m of layarAktif) {
        m.color.setRGB(0.22 * denyut, 0.58 * denyut, 1.0);
      }
    },
  };
}

/** Pola sel panel surya: petak biru tua dengan garis perak tipis. */
function teksturSelSurya() {
  const c = document.createElement("canvas");
  c.width = 192;
  c.height = 256;
  const x = c.getContext("2d")!;
  x.fillStyle = "#6f8fc2";
  x.fillRect(0, 0, 192, 256);
  for (let b = 0; b < 8; b++)
    for (let k = 0; k < 6; k++) {
      x.fillStyle = (b + k) % 2 ? "#143670" : "#183f80";
      x.fillRect(4 + k * 31, 4 + b * 31, 28.5, 28.5);
      x.fillStyle = "rgba(150,180,225,0.4)";
      x.fillRect(13 + k * 31, 4 + b * 31, 1, 28.5);
      x.fillRect(22 + k * 31, 4 + b * 31, 1, 28.5);
    }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** 3) PLTS TERAPUNG & INDUSTRI 145 MWac + SKID INVERTER MV X-RAY (/layanan) */
function bangunPltsXray(): HasilBangun {
  const g = new THREE.Group();
  const cangkangXray: THREE.MeshStandardMaterial[] = [];
  const garisXray: THREE.LineBasicMaterial[] = [];
  const pulsa: JalurPulsa[] = [];

  g.add(buatLantaiCad(16));

  // Permukaan waduk reflektif gelap
  const air = new THREE.Mesh(
    new THREE.CircleGeometry(11.5, 64),
    new THREE.MeshStandardMaterial({
      color: 0x0a2246,
      roughness: 0.55,
      metalness: 0.15,
      transparent: true,
      opacity: 0.86,
    }),
  );
  air.rotation.x = -Math.PI / 2;
  air.position.y = -0.02;
  g.add(air);

  const hdpe = new THREE.MeshStandardMaterial({ color: 0x1e3354, roughness: 0.55, metalness: 0.35 });
  const selPv = new THREE.MeshStandardMaterial({
    map: teksturSelSurya(),
    color: 0xffffff,
    emissive: 0x0c2a66,
    emissiveIntensity: 0.35,
    roughness: 0.42,
    metalness: 0.12,
  });
  const bingkaiAlu = new THREE.MeshStandardMaterial({ color: 0xb8c4d6, metalness: 0.88, roughness: 0.22 });
  const tembaga = new THREE.MeshStandardMaterial({
    color: 0xe07a16,
    emissive: 0x9a3412,
    emissiveIntensity: 0.42,
    metalness: 0.9,
    roughness: 0.2,
  });

  const kol = 8;
  const bar = 6;
  const jumlah = kol * bar;
  const iApung = new THREE.InstancedMesh(new THREE.BoxGeometry(0.8, 0.14, 0.94), hdpe, jumlah);
  const iBingkai = new THREE.InstancedMesh(new THREE.BoxGeometry(0.76, 0.025, 1.02), bingkaiAlu, jumlah);
  const iModul = new THREE.InstancedMesh(new THREE.BoxGeometry(0.71, 0.032, 0.97), selPv, jumlah);

  const dummy = new THREE.Object3D();
  let idx = 0;
  for (let r = 0; r < bar; r++) {
    for (let c = 0; c < kol; c++) {
      const x = -3.7 + c * 0.9;
      const z = -2.8 + r * 1.08 + (r >= 3 ? 0.58 : 0);
      dummy.position.set(x, 0.07, z);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      iApung.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(x, 0.31, z);
      dummy.rotation.set(-0.2, 0, 0);
      dummy.updateMatrix();
      iBingkai.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(x, 0.325, z);
      dummy.updateMatrix();
      iModul.setMatrixAt(idx, dummy.matrix);
      idx++;
    }
  }
  g.add(iApung, iBingkai, iModul);

  // Catwalk inspeksi aluminium
  const catwalkH = new THREE.Mesh(new THREE.BoxGeometry(7.3, 0.09, 0.44), bingkaiAlu);
  catwalkH.position.set(-0.55, 0.11, 0.72);
  const catwalkV = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.09, 6.8), bingkaiAlu);
  catwalkV.position.set(3.25, 0.11, 0.25);
  g.add(catwalkH, catwalkV);

  // === KONTAINER SKID INVERTER SENTRAL & TRAFO MV 20 kV X-RAY (Gaya ON.Energy Container Block) ===
  const skid = new THREE.Group();
  skid.position.set(3.35, 0, 1.45);

  const pontonSkid = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.22, 1.65), hdpe);
  pontonSkid.position.y = 0.11;
  tambahGarisCad(pontonSkid, pontonSkid.geometry, 0x60a5fa, 0.45);
  skid.add(pontonSkid);

  const matKontainer = new THREE.MeshStandardMaterial({
    color: 0x142c54,
    metalness: 0.8,
    roughness: 0.22,
    transparent: true,
    opacity: 0.2,
    depthWrite: false,
  });
  cangkangXray.push(matKontainer);
  const geomKontainer = new THREE.BoxGeometry(2.05, 1.28, 1.32);
  const kontainer = new THREE.Mesh(geomKontainer, matKontainer);
  kontainer.position.y = 0.86;
  const gKontainer = tambahGarisCad(kontainer, geomKontainer, 0x8ab8ff, 0.75);
  garisXray.push(gKontainer.material as THREE.LineBasicMaterial);
  skid.add(kontainer);

  // Isi internal kontainer: 2 stack inverter DC/AC + 2 kumparan trafo step-up 20 kV
  for (let s = 0; s < 2; s++) {
    const stack = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.92, 0.78),
      new THREE.MeshStandardMaterial({ color: 0x15499a, metalness: 0.75, roughness: 0.28 }),
    );
    stack.position.set(-0.56 + s * 0.48, 0.68, 0);
    tambahGarisCad(stack, stack.geometry, 0x93c5fd, 0.5);
    skid.add(stack);
  }
  for (let k = 0; k < 2; k++) {
    const koilMv = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.76, 18), tembaga);
    koilMv.position.set(0.42 + k * 0.38, 0.62, 0);
    skid.add(koilMv);
  }
  g.add(skid);

  // Pulsa daya DC emas dari barisan modul surya -> Skid Inverter -> Kabel Ekspor MV biru
  for (const zBaris of [-1.7, -0.1, 1.8]) {
    tambahPulsa(
      g,
      pulsa,
      [
        new THREE.Vector3(-3.5, 0.26, zBaris),
        new THREE.Vector3(0.4, 0.26, zBaris),
        new THREE.Vector3(2.5, 0.35, 1.15),
        new THREE.Vector3(3.1, 0.72, 1.45),
      ],
      0xfef08a,
      0xf59e0b,
      0.28,
      2,
    );
  }

  // Jalur ekspor AC 20 kV menuju interkoneksi darat
  tambahPulsa(
    g,
    pulsa,
    [
      new THREE.Vector3(3.9, 0.65, 1.65),
      new THREE.Vector3(4.5, 0.18, 2.5),
      new THREE.Vector3(1.1, 0.15, 2.85),
      new THREE.Vector3(-2.4, 0.15, 3.2),
    ],
    0xffffff,
    0x38bdf8,
    0.34,
    2,
  );

  return {
    grup: g,
    cangkangXray,
    garisXray,
    pulsa,
    animEkstra: (t) => {
      iModul.position.y = Math.sin(t * 1.4) * 0.015;
      iBingkai.position.y = Math.sin(t * 1.4) * 0.015;
    },
  };
}

const PEMBANGUN: Record<Mode3D, () => HasilBangun> = {
  gardu: bangunGarduXray,
  plts: bangunPltsXray,
  relay: bangunRelayOnEnergy,
  trafo: bangunTrafo,
};

const KAMERA: Record<Mode3D, { pos: [number, number, number]; target: [number, number, number] }> = {
  gardu: { pos: [8.4, 5.4, 8.8], target: [0.35, 1.45, -0.15] },
  plts: { pos: [7.6, 5.1, 8.2], target: [0.1, 0.45, 0.3] },
  relay: { pos: [5.9, 3.3, 6.8], target: [0.15, 1.45, 0.05] },
  trafo: { pos: [5.2, 3.2, 7.4], target: [0, 1.5, 0] },
};

function buangGrup(obj: THREE.Object3D) {
  obj.traverse((o) => {
    const m = o as THREE.Mesh;
    m.geometry?.dispose();
    const mat = m.material as THREE.Material | THREE.Material[] | undefined;
    if (mat && !Array.isArray(mat)) (mat as THREE.MeshStandardMaterial).map?.dispose();
    if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
    else mat?.dispose();
  });
}

export interface Adegan3DProps {
  mode: Mode3D;
  isEn: boolean;
  xray?: boolean;
  orbitSentuh?: boolean;
  aktifId?: string | null;
  onPilih?: (id: string | null) => void;
  /** Mode latar: tanpa titik, tombol zoom, dan seret; kamera hanya mengikuti gulir halaman. */
  polos?: boolean;
  /** Pada mode latar: tampilkan titik kecil yang bisa disentuh. */
  titikAwam?: boolean;
  /** Foto pengganti bila perangkat tidak mendukung 3D. */
  fotoCadangan?: string;
}

/**
 * Mesin WebGL X-Ray bergaya ON.Energy:
 * - Kanvas transparan (`alpha: true`) menyatu langsung dengan permukaan halaman tanpa kotak berlapis.
 * - Koreografi kamera terikat gulir (`scroll-linked`) + napas orbit halus sehingga hidup identik di HP & desktop.
 * - Secara bawaan di HP memakai `touch-action: pan-y` agar gulir 1 jari lancar tanpa tersangkut di kanvas.
 */
export default function Adegan3D({
  mode,
  isEn,
  xray = true,
  orbitSentuh = false,
  aktifId = null,
  onPilih,
  polos = false,
  titikAwam = false,
  fotoCadangan,
}: Adegan3DProps) {
  const wadahRef = useRef<HTMLDivElement | null>(null);
  const titikRef = useRef<(HTMLButtonElement | null)[]>([]);
  const apiRef = useRef<{
    zoom: (f: number) => void;
    fokus: (p: [number, number, number] | null) => void;
    setXray: (v: boolean) => void;
    setOrbitSentuh: (v: boolean) => void;
  } | null>(null);

  const [gagal, setGagal] = useState(false);
  const xrayTargetRef = useRef(xray);
  xrayTargetRef.current = xray;

  const daftar = TITIK_3D[mode];
  const L = isEn ? 1 : 0;

  useEffect(() => {
    const wadah = wadahRef.current;
    if (!wadah) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      setGagal(true);
      return;
    }

    const isMobile = window.innerWidth < 768;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.75 : 2));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = polos ? 1.55 : 1.16;
    renderer.domElement.className = "block h-full w-full select-none";
    renderer.domElement.style.touchAction = orbitSentuh ? "none" : "pan-y";
    renderer.domElement.setAttribute("aria-hidden", "true");
    wadah.prepend(renderer.domElement);

    const scene = new THREE.Scene();
    const studioEnv = buatLingkunganStudio(renderer);
    scene.environment = studioEnv.texture;

    scene.add(new THREE.HemisphereLight(0xdbeafe, 0x071224, 0.95));
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.1);
    keyLight.position.set(7, 11, 6);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x60a5fa, 1.45);
    rimLight.position.set(-8, 5, -6);
    scene.add(rimLight);

    const hasilBangun = PEMBANGUN[mode]();
    scene.add(hasilBangun.grup);
    if (polos) {
      // Mode latar penuh: buang pondasi berbentuk kotak dan pudarkan kejauhan ke hitam agar model menyatu dengan halaman.
      const pad = hasilBangun.grup.getObjectByName("pad-pondasi");
      if (pad) pad.visible = false;
      scene.fog = new THREE.Fog(0x000000, 9, 22);
      const lampuDepan = new THREE.DirectionalLight(0xdbe9ff, 1.3);
      lampuDepan.position.set(2, 4, 10);
      scene.add(lampuDepan);
    }

    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 90);
    const awal = KAMERA[mode];
    camera.position.set(...awal.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...awal.target);
    controls.enableDamping = true;
    controls.dampingFactor = 0.075;
    controls.enablePan = false;
    controls.enableZoom = false;
    controls.minDistance = 4.6;
    controls.maxDistance = 24;
    controls.minPolarAngle = 0.28;
    controls.maxPolarAngle = Math.PI / 2 - 0.06;
    const layarSentuh = window.matchMedia?.("(pointer: coarse)").matches ?? false;
    controls.enableRotate = !polos && (!layarSentuh || orbitSentuh);
    if (polos) renderer.domElement.style.pointerEvents = "none";
    controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_ROTATE };
    controls.update();

    let sedangDrag = false;
    let jedaOtomatisSampai = 0;
    const mulaiDrag = () => {
      sedangDrag = true;
    };
    const selesaiDrag = () => {
      sedangDrag = false;
      jedaOtomatisSampai = performance.now() + 4500;
    };
    controls.addEventListener("start", mulaiDrag);
    controls.addEventListener("end", selesaiDrag);

    const targetFokus = new THREE.Vector3(...awal.target);
    const jarakDasar = new THREE.Vector3(...awal.pos).distanceTo(targetFokus);
    let jarakResponsif = jarakDasar;
    let jarakTujuan = jarakDasar;
    let sedangFokusTitik = false;
    let bidikanAwal = true;
    const tenang = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

    // Sudut dasar kamera untuk koreografi scroll + auto-orbit halus di HP & desktop
    const offsetAwal = new THREE.Vector3(...awal.pos).sub(new THREE.Vector3(...awal.target));
    const sferisDasar = new THREE.Spherical().setFromVector3(offsetAwal);
    let azimutAuto = 0;
    let progresScroll = 0;

    // Mode latar di dalam bagian tersemat: progres dihitung dari wadah gulir induk ([data-gulir]).
    const akarGulir = polos ? wadah.closest<HTMLElement>("[data-gulir]") : null;
    const hitungScroll = () => {
      const vh = window.innerHeight || 844;
      if (akarGulir) {
        const r = akarGulir.getBoundingClientRect();
        const mentah = -r.top / Math.max(1, r.height - vh);
        progresScroll = (Math.max(0, Math.min(1, mentah)) - 0.5) * 3.4;
        return;
      }
      const r = wadah.getBoundingClientRect();
      const mentah = (vh - r.top) / Math.max(1, vh + r.height);
      progresScroll = Math.max(0, Math.min(1, mentah)) - 0.5;
    };
    hitungScroll();
    window.addEventListener("scroll", hitungScroll, { passive: true });

    apiRef.current = {
      zoom: (f) => {
        jarakTujuan = THREE.MathUtils.clamp(jarakTujuan * f, controls.minDistance, controls.maxDistance);
        jedaOtomatisSampai = performance.now() + 4000;
      },
      fokus: (p) => {
        if (p) {
          sedangFokusTitik = true;
          targetFokus.set(
            p[0] * 0.52 + awal.target[0] * 0.48,
            p[1] * 0.52 + awal.target[1] * 0.48,
            p[2] * 0.52 + awal.target[2] * 0.48,
          );
          jarakTujuan = Math.max(controls.minDistance, jarakResponsif * 0.8);
        } else {
          sedangFokusTitik = false;
          targetFokus.set(...awal.target);
          jarakTujuan = jarakResponsif;
        }
      },
      setXray: (v) => {
        xrayTargetRef.current = v;
      },
      setOrbitSentuh: (aktif) => {
        const sentuh = window.matchMedia?.("(pointer: coarse)").matches ?? false;
        controls.enableRotate = !sentuh || aktif;
        controls.enableZoom = sentuh && aktif;
        renderer.domElement.style.touchAction = aktif ? "none" : "pan-y";
      },
    };

    const ukur = () => {
      const w = wadah.clientWidth;
      const h = wadah.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      if (polos) {
        // HP: model menempati separuh atas layar karena teks berada di bawah. Sudut pandang dilebarkan agar tidak terpotong.
        const tegak = camera.aspect < 0.9;
        camera.fov = tegak ? 46 : 36;
        if (tegak) camera.setViewOffset(w, h, 0, h * 0.17, w, h);
        else camera.setViewOffset(w, h, -w * 0.13, -h * 0.03, w, h); // teks di kiri, model di kanan
      }
      camera.updateProjectionMatrix();
      // Pastikan seluruh panggung 3D utuh & proporsional pada layar HP 360px–430px maupun desktop 1440px
      const skalaSempit = camera.aspect < 1.15 ? THREE.MathUtils.clamp(1.24 / Math.max(0.68, camera.aspect), 1.04, 1.48) : 1;
      jarakResponsif = THREE.MathUtils.clamp(jarakDasar * skalaSempit, controls.minDistance, controls.maxDistance);
      if (!sedangFokusTitik) jarakTujuan = jarakResponsif;
      hitungScroll();
    };
    ukur();
    const ro = new ResizeObserver(ukur);
    ro.observe(wadah);

    let terlihat = true;
    let raf = 0;
    let waktuSebelum = performance.now();
    let nilaiXrayKini = xrayTargetRef.current ? 1 : 0;
    const proyeksi = new THREE.Vector3();
    const vektorArah = new THREE.Vector3();

    const frame = (kini: number) => {
      raf = 0;
      if (!terlihat || document.hidden) return;
      const dt = Math.min(0.05, (kini - waktuSebelum) / 1000);
      waktuSebelum = kini;
      const detik = kini * 0.001;

      // 1. Transisi halus cangkang X-Ray (0.18 transparan <-> 0.94 solid obsidian)
      const targetX = xrayTargetRef.current ? 1 : 0;
      nilaiXrayKini += (targetX - nilaiXrayKini) * Math.min(1, dt * 8);
      const opCangkang = THREE.MathUtils.lerp(0.93, 0.18, nilaiXrayKini);
      const opGaris = THREE.MathUtils.lerp(0.32, 0.76, nilaiXrayKini);
      for (const m of hasilBangun.cangkangXray) {
        m.opacity = opCangkang;
        m.depthWrite = nilaiXrayKini < 0.35;
      }
      for (const l of hasilBangun.garisXray) {
        l.opacity = opGaris;
      }

      // 2. Animasi pulsa arus tegangan tinggi 3-fasa sepanjang konduktor
      for (const p of hasilBangun.pulsa) {
        const u = (detik * p.kecepatan + p.offset) % 1;
        const pos = p.kurva.getPointAt(u);
        p.meshInti.position.copy(pos);
        p.meshHalo.position.copy(pos);
        const skalaHalo = 0.85 + Math.sin((detik * 5 + p.offset * 6.28)) * 0.2;
        p.meshHalo.scale.setScalar(skalaHalo);
      }
      hasilBangun.animEkstra?.(detik);

      // 3. Kamera mengikuti target, scroll halaman, & auto-orbit halus (identik di HP & desktop)
      controls.target.lerp(targetFokus, 0.09);

      if (polos) {
        azimutAuto += dt * 0.35;
        const p = progresScroll / 3.4 + 0.5;
        hasilBangun.gulir?.(p);
        const b = BIDIKAN[mode];
        const f = p * (b.length - 1);
        const i = Math.min(b.length - 2, Math.floor(f));
        const u = THREE.MathUtils.smoothstep(f - i, 0.15, 0.85);
        const antara = (k: "lebar" | "tinggi" | "putar" | "naik") => THREE.MathUtils.lerp(b[i][k], b[i + 1][k], u);
        if (!sedangFokusTitik) targetFokus.set(...b[i].pusat).lerp(vektorArah.set(...b[i + 1].pusat), u);
        // Jarak dihitung dari lebar dan tinggi yang harus muat, jadi pas di HP maupun layar lebar.
        const tv = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
        const ruang = camera.aspect < 0.9 ? 0.5 : 0.7;
        const jarak = Math.max(antara("lebar") / (2 * tv * camera.aspect * (camera.aspect < 0.9 ? 1 : 0.72)), antara("tinggi") / (2 * tv * ruang)) * (sedangFokusTitik ? 0.8 : 1);
        const sf = new THREE.Spherical().setFromVector3(vektorArah.copy(camera.position).sub(controls.target));
        const lekas = bidikanAwal ? 1 : 0.09;
        bidikanAwal = false;
        if (lekas === 1) controls.target.copy(targetFokus);
        sf.theta += (antara("putar") + (tenang ? 0 : Math.sin(azimutAuto) * 0.12) - sf.theta) * lekas;
        sf.phi += (Math.PI / 2 - antara("naik") - sf.phi) * lekas;
        sf.radius += (jarak - sf.radius) * lekas;
        camera.position.setFromSpherical(sf).add(controls.target);
        const kabut = scene.fog as THREE.Fog;
        kabut.near = sf.radius * 1.05;
        kabut.far = sf.radius * 2.4 + 4;
      } else if (!sedangDrag && kini > jedaOtomatisSampai) {
        azimutAuto += dt * (sedangFokusTitik ? 0.08 : 0.19);
        const thetaTarget = sferisDasar.theta + progresScroll * 0.62 + Math.sin(azimutAuto) * 0.28;
        const phiTarget = THREE.MathUtils.clamp(
          sferisDasar.phi - progresScroll * 0.14,
          controls.minPolarAngle + 0.05,
          controls.maxPolarAngle - 0.05,
        );
        vektorArah.copy(camera.position).sub(controls.target);
        const sfKini = new THREE.Spherical().setFromVector3(vektorArah);
        sfKini.theta += (thetaTarget - sfKini.theta) * 0.06;
        sfKini.phi += (phiTarget - sfKini.phi) * 0.06;
        sfKini.radius += (jarakTujuan - sfKini.radius) * 0.08;
        vektorArah.setFromSpherical(sfKini);
        camera.position.copy(controls.target).add(vektorArah);
      } else {
        vektorArah.copy(camera.position).sub(controls.target);
        const rKini = vektorArah.length();
        if (Math.abs(rKini - jarakTujuan) > 0.01 && !sedangDrag) {
          vektorArah.setLength(rKini + (jarakTujuan - rKini) * 0.1);
          camera.position.copy(controls.target).add(vektorArah);
        }
      }

      if (polos) camera.lookAt(controls.target);
      else controls.update();
      renderer.render(scene, camera);

      // 4. Proyeksi pin hotspot 3D ke koordinat layar
      const w = wadah.clientWidth;
      const h = wadah.clientHeight;
      TITIK_3D[mode].forEach((t, i) => {
        const el = titikRef.current[i];
        if (!el) return;
        proyeksi.set(...t.pos);
        hasilBangun.titik?.(t.id, proyeksi);
        proyeksi.project(camera);
        const dalamLayar = proyeksi.z < 1 && proyeksi.x > -0.94 && proyeksi.x < 0.94 && proyeksi.y > -0.92 && proyeksi.y < 0.92;
        const sx = ((proyeksi.x + 1) / 2) * w;
        const sy = ((1 - proyeksi.y) / 2) * h;
        el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -50%)`;
        el.style.opacity = dalamLayar ? "1" : "0";
        el.style.pointerEvents = dalamLayar ? "auto" : "none";
      });

      raf = requestAnimationFrame(frame);
    };

    const io = new IntersectionObserver(
      ([e]) => {
        terlihat = e.isIntersecting;
        if (terlihat && !raf) {
          waktuSebelum = performance.now();
          raf = requestAnimationFrame(frame);
        }
      },
      { threshold: 0.04 },
    );
    io.observe(wadah);

    const saatVisibilitas = () => {
      if (!document.hidden && terlihat && !raf) {
        waktuSebelum = performance.now();
        raf = requestAnimationFrame(frame);
      }
    };
    document.addEventListener("visibilitychange", saatVisibilitas);
    raf = requestAnimationFrame(frame);

    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", hitungScroll);
      document.removeEventListener("visibilitychange", saatVisibilitas);
      ro.disconnect();
      io.disconnect();
      controls.removeEventListener("start", mulaiDrag);
      controls.removeEventListener("end", selesaiDrag);
      controls.dispose();
      buangGrup(hasilBangun.grup);
      studioEnv.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      apiRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  useEffect(() => {
    apiRef.current?.setXray(xray);
  }, [xray]);

  useEffect(() => {
    apiRef.current?.setOrbitSentuh(orbitSentuh);
  }, [orbitSentuh]);

  useEffect(() => {
    const t = daftar.find((x) => x.id === aktifId) ?? null;
    apiRef.current?.fokus(t ? t.pos : null);
  }, [aktifId, daftar]);

  if (gagal && fotoCadangan) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={fotoCadangan} alt="" className="h-full w-full object-cover opacity-60" />;
  }
  if (gagal) {
    return (
      <div className="flex h-full items-center justify-center p-6 text-center text-xs text-white/60">
        {isEn ? "Interactive 3D telemetry stage." : "Panggung telemetri 3D interaktif."}
      </div>
    );
  }

  return (
    <div
      ref={wadahRef}
      className={`relative h-full w-full overflow-hidden ${
        orbitSentuh ? "cursor-grab active:cursor-grabbing" : "md:cursor-grab md:active:cursor-grabbing"
      }`}
    >
      {/* Pin Hotspot Presisi CAD (44x44px area sentuh ramah ibu jari HP) */}
      {!polos && daftar.map((t, i) => {
        const dipilih = aktifId === t.id;
        return (
          <button
            key={t.id}
            ref={(el) => {
              titikRef.current[i] = el;
            }}
            type="button"
            onClick={() => onPilih?.(dipilih ? null : t.id)}
            aria-pressed={dipilih}
            aria-label={`${i + 1}. ${t.judul[L]}`}
            className="absolute top-0 left-0 z-10 grid size-11 place-items-center opacity-0 transition-opacity duration-200"
          >
            <span
              className={`relative grid size-6 place-items-center border text-[10.5px] font-semibold tabular-nums transition-transform duration-150 ${
                dipilih
                  ? "scale-110 border-white bg-white text-[#0B1A33] shadow-[0_0_18px_rgba(138,184,255,0.9)]"
                  : "border-[#8AB8FF]/80 bg-[#0B1A33]/90 text-white hover:scale-110 hover:border-white hover:bg-[#15499A]"
              }`}
            >
              {String(i + 1).padStart(2, "0")}
            </span>
          </button>
        );
      })}

      {polos && titikAwam && daftar.map((t, i) => (
        <button
          key={t.id}
          ref={(el) => {
            titikRef.current[i] = el;
          }}
          type="button"
          onClick={() => onPilih?.(aktifId === t.id ? null : t.id)}
          aria-pressed={aktifId === t.id}
          aria-label={(t.awam?.nama ?? t.judul)[L]}
          className="group absolute top-0 left-0 z-10 grid size-12 place-items-center opacity-0"
        >
          <span className={`block rounded-full border-2 transition-[width,height,background-color] duration-200 ${aktifId === t.id ? "size-5 border-white bg-[#D02F2A]" : "size-3.5 border-white bg-[#15499A] group-hover:size-5"}`} />
        </button>
      ))}

      {/* Kontrol Zoom Sudut Kanan Atas (0px Architectural Hairline) */}
      <div className={`absolute top-3 right-3 z-10 flex-col ${polos ? "hidden" : "flex"} border border-white/20 bg-[#081428]/85 backdrop-blur-sm`}>
        <button
          type="button"
          onClick={() => apiRef.current?.zoom(0.82)}
          aria-label={isEn ? "Zoom in" : "Perbesar"}
          className="grid size-10 place-items-center text-white/85 transition-colors hover:bg-[#15499A] hover:text-white active:bg-[#15499A]"
        >
          <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
            <path d="M8 3v10M3 8h10" />
          </svg>
        </button>
        <span className="h-px bg-white/18" />
        <button
          type="button"
          onClick={() => apiRef.current?.zoom(1.22)}
          aria-label={isEn ? "Zoom out" : "Perkecil"}
          className="grid size-10 place-items-center text-white/85 transition-colors hover:bg-[#15499A] hover:text-white active:bg-[#15499A]"
        >
          <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
            <path d="M3 8h10" />
          </svg>
        </button>
      </div>
    </div>
  );
}
