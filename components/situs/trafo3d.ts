import * as THREE from "three";

/**
 * Trafo daya untuk halaman "Di dalam trafo". Bagian luar terangkat dan dinding memudar mengikuti gulir (`gulir(p)`),
 * memperlihatkan inti besi, kumparan tembaga, dan aliran minyak pendingin.
 */
export function bangunTrafo() {
  const g = new THREE.Group();
  const cat = (transparan = false) =>
    new THREE.MeshStandardMaterial({ color: 0x7f95b2, metalness: 0.42, roughness: 0.42, transparent: transparan, side: transparan ? THREE.DoubleSide : THREE.FrontSide });
  const baja = new THREE.MeshStandardMaterial({ color: 0x9fb0c6, metalness: 0.7, roughness: 0.32 });
  const gelap = new THREE.MeshStandardMaterial({ color: 0x26374f, metalness: 0.6, roughness: 0.42 });
  const biru = new THREE.MeshStandardMaterial({ color: 0x15499a, metalness: 0.45, roughness: 0.38 });
  const porselen = new THREE.MeshStandardMaterial({ color: 0x9a5236, metalness: 0.12, roughness: 0.2 });
  const tembaga = new THREE.MeshStandardMaterial({ color: 0xd9803a, emissive: 0x8a3c0c, emissiveIntensity: 0.35, metalness: 0.85, roughness: 0.28 });
  const tembagaTua = new THREE.MeshStandardMaterial({ color: 0xb8672b, metalness: 0.85, roughness: 0.32 });
  const kertas = new THREE.MeshStandardMaterial({ color: 0xe8d6b0, metalness: 0, roughness: 0.8 });
  const inti = new THREE.MeshStandardMaterial({ color: 0x59697f, metalness: 0.75, roughness: 0.4 });

  const kotak = (induk: THREE.Object3D, w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    o.position.set(x, y, z);
    induk.add(o);
    return o;
  };
  const tabung = (induk: THREE.Object3D, r: number, p: number, m: THREE.Material, x: number, y: number, z: number, arah: "x" | "y" | "z" = "y", r2 = r) => {
    const o = new THREE.Mesh(new THREE.CylinderGeometry(r2, r, p, 32), m);
    if (arah === "x") o.rotation.z = Math.PI / 2;
    if (arah === "z") o.rotation.x = Math.PI / 2;
    o.position.set(x, y, z);
    induk.add(o);
    return o;
  };

  const L = 3.3, T = 1.95, D = 1.35, DASAR = 0.38;

  // Alas dan roda
  kotak(g, L + 0.35, 0.12, D + 0.2, gelap, 0, 0.31, 0);
  for (const x of [-1.25, 1.25]) for (const z of [-0.55, 0.55]) tabung(g, 0.13, 0.12, baja, x, 0.13, z, "z");
  for (const z of [-0.55, 0.55]) kotak(g, 6.4, 0.05, 0.08, gelap, 0, 0.02, z);

  // Dinding tangki berusuk
  const catDinding = cat(true);
  const dinding = new THREE.Group();
  kotak(dinding, L, T, 0.05, catDinding, 0, DASAR + T / 2, D / 2);
  kotak(dinding, L, T, 0.05, catDinding, 0, DASAR + T / 2, -D / 2);
  kotak(dinding, 0.05, T, D, catDinding, L / 2, DASAR + T / 2, 0);
  kotak(dinding, 0.05, T, D, catDinding, -L / 2, DASAR + T / 2, 0);
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) kotak(dinding, 0.06, T - 0.1, 0.07, catDinding, -1.4 + i * 0.56, DASAR + T / 2, s * (D / 2 + 0.05));
  g.add(dinding);
  const tepi = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(L, T, D)),
    new THREE.LineBasicMaterial({ color: 0x8ab8ff, transparent: true, opacity: 0 }),
  );
  tepi.position.y = DASAR + T / 2;
  g.add(tepi);

  // Tutup, isolator, dan tangki cadangan minyak: terangkat bersama
  const atas = new THREE.Group();
  const yTutup = DASAR + T;
  kotak(atas, L + 0.18, 0.09, D + 0.18, cat(), 0, yTutup + 0.05, 0);
  for (let i = 0; i < 12; i++) for (const s of [-1, 1]) tabung(atas, 0.028, 0.06, baja, -1.55 + i * 0.282, yTutup + 0.12, s * (D / 2 + 0.03));
  const isolator = (x: number, z: number, tinggi: number, r: number, miring: number) => {
    const b = new THREE.Group();
    tabung(b, r * 1.25, 0.16, baja, 0, 0.08, 0);
    // Piringan porselen dari satu profil putar
    const titik: THREE.Vector2[] = [new THREE.Vector2(0.001, 0)];
    const n = Math.round(tinggi / 0.085);
    for (let i = 0; i < n; i++) {
      const y = (i / n) * tinggi, k = 1 - (i / n) * 0.35, a = i % 2 ? 1.5 : 1.85;
      titik.push(new THREE.Vector2(r * k * 0.8, y), new THREE.Vector2(r * k * a, y + 0.018), new THREE.Vector2(r * k * 0.8, y + 0.05));
    }
    titik.push(new THREE.Vector2(0.001, tinggi));
    const badan = new THREE.Mesh(new THREE.LatheGeometry(titik, 28), porselen);
    badan.position.y = 0.16;
    b.add(badan);
    tabung(b, r * 0.62, 0.14, baja, 0, tinggi + 0.22, 0);
    tabung(b, 0.025, 0.2, baja, 0, tinggi + 0.36, 0);
    b.position.set(x, yTutup + 0.09, z);
    b.rotation.x = miring;
    atas.add(b);
  };
  for (let i = 0; i < 3; i++) isolator(-1.05 + i * 0.85, 0.32, 1.25, 0.105, 0.16);
  for (let i = 0; i < 3; i++) isolator(-0.95 + i * 0.55, -0.38, 0.5, 0.07, -0.14);
  tabung(atas, 0.27, 1.5, cat(), 1.25, yTutup + 1.12, -0.12, "z");
  for (const z of [-0.88, 0.64]) tabung(atas, 0.29, 0.05, baja, 1.25, yTutup + 1.12, z, "z");
  for (const z of [-0.5, 0.3]) kotak(atas, 0.07, 0.85, 0.07, baja, 1.25, yTutup + 0.48, z);
  tabung(atas, 0.04, 0.72, baja, 0.92, yTutup + 0.44, -0.12);
  tabung(atas, 0.075, 0.18, biru, 0.92, yTutup + 0.5, -0.12);
  g.add(atas);

  // Sirip pendingin kiri dan kanan: bergeser keluar
  const sirip = [-1, 1].map((s) => {
    const b = new THREE.Group();
    const matSirip = cat();
    const iKeping = new THREE.InstancedMesh(new THREE.BoxGeometry(0.62, 1.42, 0.035), matSirip, 13);
    const m4 = new THREE.Matrix4();
    for (let i = 0; i < 13; i++) iKeping.setMatrixAt(i, m4.makeTranslation(0, 1.32, -0.6 + i * 0.1));
    b.add(iKeping);
    for (const y of [0.66, 1.98]) {
      tabung(b, 0.06, 1.32, baja, 0, y, 0, "z");
      tabung(b, 0.055, 0.34, baja, -s * 0.33, y, 0, "x");
    }
    for (const z of [-0.33, 0.33]) {
      tabung(b, 0.27, 0.07, gelap, 0, 0.52, z);
      const baling = new THREE.Group();
      baling.name = "baling";
      for (let k = 0; k < 4; k++) {
        const bl = kotak(baling, 0.44, 0.012, 0.075, baja, 0, 0, 0);
        bl.rotation.y = (k * Math.PI) / 4;
      }
      baling.position.set(0, 0.475, z);
      b.add(baling);
    }
    b.position.x = s * (L / 2 + 0.42);
    b.userData.s = s;
    g.add(b);
    return b;
  });

  // Lemari kendali di depan
  const lemari = new THREE.Group();
  kotak(lemari, 0.62, 0.92, 0.22, biru, 0, 0, 0);
  kotak(lemari, 0.54, 0.84, 0.01, cat(), 0, 0, 0.115);
  kotak(lemari, 0.03, 0.14, 0.03, gelap, 0.2, 0, 0.13);
  lemari.position.set(1.02, 1.1, D / 2 + 0.22);
  g.add(lemari);

  // Inti besi berlapis
  const dalam = new THREE.Group();
  const yB = 0.58, hKaki = 1.2;
  for (const y of [yB, yB + hKaki + 0.24]) {
    kotak(dalam, 2.62, 0.24, 0.42, inti, 0, y, 0);
    for (const z of [-0.24, 0.24]) kotak(dalam, 2.7, 0.16, 0.05, gelap, 0, y, z);
  }
  for (let i = 0; i < 9; i++) for (const y of [yB, yB + hKaki + 0.24]) kotak(dalam, 2.63, 0.245, 0.004, gelap, 0, y, -0.17 + i * 0.0425);
  // Tiga pasang kumparan: piringan tembaga luar, isolasi kertas, kumparan dalam
  const piring = new THREE.TorusGeometry(0.325, 0.034, 10, 40);
  const iPiring = new THREE.InstancedMesh(piring, tembaga, 3 * 15);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)), satu = new THREE.Vector3(1, 1, 1);
  for (let f = 0; f < 3; f++) {
    const x = -0.9 + f * 0.9;
    tabung(dalam, 0.17, hKaki, inti, x, yB + 0.12 + hKaki / 2, 0);
    tabung(dalam, 0.235, hKaki - 0.08, tembagaTua, x, yB + 0.12 + hKaki / 2, 0);
    tabung(dalam, 0.29, hKaki - 0.14, kertas, x, yB + 0.12 + hKaki / 2, 0);
    for (let i = 0; i < 15; i++) iPiring.setMatrixAt(f * 15 + i, m.compose(new THREE.Vector3(x, yB + 0.24 + i * 0.07, 0), q, satu));
    // Batang pemisah
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4;
      kotak(dalam, 0.022, hKaki - 0.14, 0.022, kertas, x + Math.cos(a) * 0.365, yB + 0.12 + hKaki / 2, Math.sin(a) * 0.365);
    }
    // Sambungan ke isolator
    tabung(dalam, 0.022, 0.42, tembaga, x - 0.08, yB + hKaki + 0.5, 0.26);
  }
  dalam.add(iPiring);
  g.add(dalam);

  // Minyak dan gelembung arus hangat
  const matMinyak = new THREE.MeshStandardMaterial({ color: 0xf0a92c, emissive: 0xa35a05, emissiveIntensity: 0.25, transparent: true, opacity: 0, depthWrite: false, roughness: 0.1, metalness: 0 });
  const minyak = kotak(g, L - 0.12, T - 0.14, D - 0.1, matMinyak, 0, DASAR + T / 2 - 0.04, 0);
  minyak.renderOrder = 2;
  const JML = 90;
  const butir = new THREE.InstancedMesh(new THREE.SphereGeometry(0.024, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }), JML);
  butir.frustumCulled = false;
  const warnaPanas = new THREE.Color(0xff8a3c), warnaDingin = new THREE.Color(0x6db3ff), w = new THREE.Color();
  for (let i = 0; i < JML; i++) butir.setColorAt(i, warnaPanas);
  g.add(butir);
  const jalur = [-1, 1].map((s) =>
    new THREE.CatmullRomCurve3(
      [[0.45, 0.62], [0.5, 1.4], [0.7, 2.1], [1.7, 1.98], [2.08, 1.7], [2.08, 0.95], [1.7, 0.66], [0.9, 0.52]].map(([x, y]) => new THREE.Vector3(s * x, y, 0)),
      true,
    ),
  );
  const titikJalur = new THREE.Vector3();

  const halus = (a: number, b: number, x: number) => THREE.MathUtils.smoothstep(x, a, b);
  let p = 0, buka = 0, alir = 0;

  return {
    grup: g,
    cangkangXray: [] as THREE.MeshStandardMaterial[],
    garisXray: [] as THREE.LineBasicMaterial[],
    pulsa: [],
    titik: (id: string, v: THREE.Vector3) => {
      if (id === "sirip") v.x += sirip[1].position.x - (L / 2 + 0.42);
      else v.y += atas.position.y;
    },
    /** p 0..1: tertutup → terbuka → minyak mengalir → tertutup lagi. */
    gulir: (nilai: number) => {
      p = nilai;
    },
    animEkstra: (t: number) => {
      const tujuBuka = halus(0.12, 0.36, p) - halus(0.84, 0.98, p);
      const tujuAlir = halus(0.52, 0.64, p) - halus(0.82, 0.92, p);
      buka += (tujuBuka - buka) * 0.12;
      alir += (tujuAlir - alir) * 0.12;
      const angkat = buka * (1 - alir * 0.62);
      atas.position.y = angkat * 1.45;
      sirip.forEach((b) => {
        b.position.x = b.userData.s * (L / 2 + 0.42 + angkat * 0.85);
        b.children.forEach((c) => {
          if (c.name === "baling") c.rotation.y = t * 5;
        });
      });
      lemari.position.z = D / 2 + 0.22 + buka * 0.9;
      lemari.visible = buka < 0.96;
      lemari.scale.setScalar(Math.max(0.001, 1 - buka));
      catDinding.opacity = 1 - buka * 0.94;
      catDinding.depthWrite = buka < 0.4;
      (tepi.material as THREE.LineBasicMaterial).opacity = buka * 0.55;
      matMinyak.opacity = alir * 0.26;
      minyak.visible = alir > 0.01;
      butir.visible = alir > 0.02;
      if (butir.visible) {
        for (let i = 0; i < JML; i++) {
          const u = (i / JML + t * 0.045) % 1;
          jalur[i % 2].getPointAt(u, titikJalur);
          titikJalur.z = Math.sin(i * 12.9) * 0.42;
          // Di luar tangki minyak mengikuti sirip yang bergeser.
          const luar = Math.max(0, Math.abs(titikJalur.x) - L / 2) / 0.42;
          titikJalur.x += Math.sign(titikJalur.x) * Math.min(1, luar) * angkat * 0.85;
          const sk = alir * (0.7 + Math.abs(Math.sin(i * 7.3)) * 0.8);
          butir.setMatrixAt(i, m.makeScale(sk, sk, sk).setPosition(titikJalur));
          butir.setColorAt(i, w.copy(warnaPanas).lerp(warnaDingin, halus(0.35, 0.68, u) - halus(0.92, 1, u)));
        }
        butir.instanceMatrix.needsUpdate = true;
        if (butir.instanceColor) butir.instanceColor.needsUpdate = true;
      }
    },
  };
}
