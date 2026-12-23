"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

const MAKS_GAMBAR = 160;
const FOV = 36;
/** Kemiringan atap ke arah pandangan, supaya deretan panelnya jelas terlihat. */
const MIRING = 0.2;
const TINGGI_ATAP = 3.1;

interface Api {
  susun: (n: number) => void;
  matahari: (jam: number) => void;
  setOrbitSentuh: (aktif: boolean) => void;
}

/** Warna langit per jam: [atas, cakrawala, tanah, cahaya]. */
const LANGIT: [number, number, number, number, number][] = [
  [7, 0x4f86c6, 0xffcf9c, 0xa3ad86, 0xffd3a0],
  [9, 0x3d86d6, 0xcfe6fb, 0x93a97f, 0xfff0d2],
  [12, 0x2673d6, 0xbfe0fb, 0x98b184, 0xffffff],
  [15, 0x3a82d2, 0xe2ebf2, 0x97a97e, 0xfff0d0],
  [17, 0x4c6cae, 0xffb27c, 0x9f9f7e, 0xffbd85],
];

function warnaJam(jam: number) {
  let i = 0;
  while (i < LANGIT.length - 2 && jam > LANGIT[i + 1][0]) i++;
  const [a, b] = [LANGIT[i], LANGIT[i + 1]];
  const t = THREE.MathUtils.clamp((jam - a[0]) / (b[0] - a[0]), 0, 1);
  return [1, 2, 3, 4].map((k) => new THREE.Color(a[k]).lerp(new THREE.Color(b[k]), t));
}

/** Permukaan satu panel surya: sel gelap dengan garis penghantar tipis. */
function teksturPanel() {
  const c = document.createElement("canvas");
  c.width = 192;
  c.height = 320;
  const g = c.getContext("2d")!;
  g.fillStyle = "#dfe6ee";
  g.fillRect(0, 0, 192, 320);
  for (let y = 0; y < 10; y++)
    for (let x = 0; x < 6; x++) {
      const l = g.createLinearGradient(x * 31, y * 31, x * 31 + 31, y * 31 + 31);
      l.addColorStop(0, "#17386f");
      l.addColorStop(1, "#0c2147");
      g.fillStyle = l;
      g.fillRect(4 + x * 31, 5 + y * 31.2, 29.4, 29.6);
      g.fillStyle = "rgba(190,210,240,.35)";
      g.fillRect(13 + x * 31, 5 + y * 31.2, 0.9, 29.6);
      g.fillRect(23 + x * 31, 5 + y * 31.2, 0.9, 29.6);
    }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Dinding pabrik: lembaran bergelombang, jalur biru, jendela, dan pintu bongkar muat. */
function teksturDinding() {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "#eef1f5";
  g.fillRect(0, 0, 1024, 256);
  g.fillStyle = "rgba(90,110,140,.13)";
  for (let x = 0; x < 1024; x += 8) g.fillRect(x, 0, 2, 256);
  g.fillStyle = "#15499a";
  g.fillRect(0, 26, 1024, 20);
  for (let i = 0; i < 9; i++) {
    g.fillStyle = "#5d7fa8";
    g.fillRect(54 + i * 106, 66, 68, 30);
    g.fillStyle = "rgba(255,255,255,.4)";
    g.fillRect(54 + i * 106, 66, 68, 7);
  }
  for (const x of [110, 330, 690]) {
    g.fillStyle = "#c5ced9";
    g.fillRect(x, 130, 130, 126);
    g.fillStyle = "rgba(70,90,120,.28)";
    for (let y = 140; y < 256; y += 13) g.fillRect(x, y, 130, 2);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Cahaya matahari yang memudar ke tepi. */
function teksturCahaya() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  const l = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  l.addColorStop(0, "rgba(255,255,255,1)");
  l.addColorStop(0.13, "rgba(255,252,235,1)");
  l.addColorStop(0.17, "rgba(255,240,190,.55)");
  l.addColorStop(0.45, "rgba(255,225,150,.16)");
  l.addColorStop(1, "rgba(255,215,130,0)");
  g.fillStyle = l;
  g.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

/**
 * Pabrik dengan PLTS atap. Langit, arah cahaya, dan derasnya aliran listrik mengikuti jam yang dipilih;
 * lintasan matahari dihitung dari lebar bingkai supaya selalu utuh di layar, di HP maupun laptop.
 */
export default function AtapSurya3D({ nPanel, jam, orbitSentuh = false }: { nPanel: number; jam: number; orbitSentuh?: boolean }) {
  const wadahRef = useRef<HTMLDivElement | null>(null);
  const apiRef = useRef<Api | null>(null);
  const [gagal, setGagal] = useState(false);

  useEffect(() => {
    const wadah = wadahRef.current;
    if (!wadah) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    } catch {
      setGagal(true);
      return;
    }
    const kecil = window.innerWidth < 768;
    const tenang = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, kecil ? 1.75 : 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.className = "block h-full w-full select-none";
    renderer.domElement.style.touchAction = orbitSentuh ? "none" : "pan-y";
    renderer.domElement.setAttribute("aria-hidden", "true");
    wadah.prepend(renderer.domElement);

    const scene = new THREE.Scene();
    const kabut = new THREE.Fog(0xd9eefe, 34, 95);
    scene.fog = kabut;
    const buang: { dispose: () => void }[] = [];
    const simpan = <T extends { dispose: () => void }>(x: T) => (buang.push(x), x);

    // Langit
    const bahanLangit = simpan(
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: { atas: { value: new THREE.Color() }, bawah: { value: new THREE.Color() } },
        vertexShader: "varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        fragmentShader:
          "uniform vec3 atas; uniform vec3 bawah; varying vec3 p; void main(){ float h = clamp(normalize(p).y / 0.34, 0.0, 1.0); gl_FragColor = vec4(mix(bawah, atas, pow(h, 0.75)), 1.0); \n#include <colorspace_fragment>\n }",
      }),
    );
    const kubah = new THREE.Mesh(simpan(new THREE.SphereGeometry(180, 32, 20)), bahanLangit);
    kubah.renderOrder = -2;
    scene.add(kubah);

    const bahanSurya = simpan(new THREE.SpriteMaterial({ map: simpan(teksturCahaya()), depthTest: false, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
    bahanSurya.transparent = false; // digambar tepat setelah langit, di belakang tanah dan gedung
    const bola = new THREE.Sprite(bahanSurya);
    bola.scale.setScalar(36);
    bola.renderOrder = -1;
    scene.add(bola);

    // Cahaya
    const langit = new THREE.HemisphereLight(0xdcecff, 0x8a9a74, 1.4);
    const surya = new THREE.DirectionalLight(0xffffff, 2.6);
    surya.castShadow = true;
    surya.shadow.mapSize.setScalar(kecil ? 1024 : 2048);
    surya.shadow.bias = -0.0006;
    surya.shadow.normalBias = 0.03;
    Object.assign(surya.shadow.camera, { left: -13, right: 13, top: 12, bottom: -10, near: 1, far: 60 });
    scene.add(langit, surya, surya.target);

    const bahan = (warna: number, lain: THREE.MeshStandardMaterialParameters = {}) => simpan(new THREE.MeshStandardMaterial({ color: warna, roughness: 0.85, ...lain }));
    const kotak = (p: number, t: number, l: number, m: THREE.Material | THREE.Material[], x: number, y: number, z: number, induk: THREE.Object3D = scene) => {
      const b = new THREE.Mesh(simpan(new THREE.BoxGeometry(p, t, l)), m);
      b.position.set(x, y, z);
      b.castShadow = b.receiveShadow = true;
      induk.add(b);
      return b;
    };

    // Halaman pabrik
    const bahanTanah = bahan(0x98b184, { roughness: 1 });
    const tanah = new THREE.Mesh(simpan(new THREE.CircleGeometry(170, 48)), bahanTanah);
    tanah.rotation.x = -Math.PI / 2;
    tanah.receiveShadow = true;
    scene.add(tanah);
    const aspal = kotak(21, 0.04, 14.5, bahan(0xb9bfc7, { roughness: 1 }), 0.4, 0.02, 1.2);
    aspal.castShadow = false;
    const garis = bahan(0xf4f6f8);
    for (let i = 0; i < 5; i++) kotak(0.08, 0.02, 1.9, garis, -8.3 + i * 1.25, 0.05, 6.9).castShadow = false;

    // Gedung: atap miring satu arah
    const P = 13;
    const L = 8.8;
    const depan = TINGGI_ATAP - (Math.tan(MIRING) * L) / 2;
    const belakang = TINGGI_ATAP + (Math.tan(MIRING) * L) / 2;
    const profil = new THREE.Shape([new THREE.Vector2(-L / 2, 0), new THREE.Vector2(L / 2, 0), new THREE.Vector2(L / 2, belakang), new THREE.Vector2(-L / 2, depan)]);
    const badan = new THREE.Mesh(simpan(new THREE.ExtrudeGeometry(profil, { depth: P, bevelEnabled: false })), bahan(0xe6ebf1));
    badan.rotation.y = Math.PI / 2;
    badan.position.set(-P / 2, 0, 0);
    badan.castShadow = badan.receiveShadow = true;
    scene.add(badan);
    const muka = new THREE.Mesh(simpan(new THREE.PlaneGeometry(P, depan)), simpan(new THREE.MeshStandardMaterial({ map: simpan(teksturDinding()), roughness: 0.8 })));
    muka.position.set(0, depan / 2, L / 2 + 0.015);
    muka.receiveShadow = true;
    scene.add(muka);

    const atap = new THREE.Group();
    atap.position.y = TINGGI_ATAP;
    atap.rotation.x = MIRING;
    scene.add(atap);
    const panjangAtap = L / Math.cos(MIRING) + 0.5;
    kotak(P + 0.5, 0.14, panjangAtap, bahan(0xd3dae3, { roughness: 0.6, metalness: 0.15 }), 0, 0.07, 0, atap);
    const alur = bahan(0xbcc6d2);
    for (let x = -6.4; x <= 6.41; x += 0.8) kotak(0.05, 0.05, panjangAtap, alur, x, 0.16, 0, atap).castShadow = false;

    // Pohon di sekeliling halaman
    const daun = [bahan(0x4f7f4a), bahan(0x5f9155), bahan(0x44703f)];
    const batang = bahan(0x7a6248);
    const gDaun = simpan(new THREE.IcosahedronGeometry(1, 1));
    [[-11.6, -2.5, 1.25], [-12.6, 1.4, 1], [-10.6, -6.2, 1.5], [-6.5, -8.4, 1.3], [-1.5, -9.2, 1.6], [4, -8.6, 1.35], [9.4, -7.4, 1.55], [12.4, -3.6, 1.2], [13.4, 0.2, 0.95]].forEach(([x, z, s], i) => {
      kotak(0.16 * s, 1.5 * s, 0.16 * s, batang, x, 0.75 * s, z);
      const d = new THREE.Mesh(gDaun, daun[i % 3]);
      d.position.set(x, 2 * s, z);
      d.scale.set(s, s * 1.12, s);
      d.rotation.y = i;
      d.castShadow = true;
      scene.add(d);
    });

    // Inverter di samping gedung, lalu kabel dari atap
    const xInv = P / 2 + 1.5;
    kotak(1.5, 0.16, 1.9, bahan(0xa7afb9), xInv, 0.1, 2.2);
    kotak(1.05, 1.5, 1.35, bahan(0xf5f7fa, { roughness: 0.5 }), xInv, 0.92, 2.2);
    kotak(1.08, 0.2, 1.38, bahan(0x15499a, { roughness: 0.5 }), xInv, 1.52, 2.2);
    const lampuInv = simpan(new THREE.MeshBasicMaterial({ color: 0x34d17b }));
    const lampu = new THREE.Mesh(simpan(new THREE.BoxGeometry(0.22, 0.12, 0.02)), lampuInv);
    lampu.position.set(xInv + 0.2, 1.1, 2.2 + 0.69);
    scene.add(lampu);

    const yAtap = (z: number) => TINGGI_ATAP + 0.24 - Math.tan(MIRING) * z;
    const jalur = [
      new THREE.CatmullRomCurve3([new THREE.Vector3(5.9, yAtap(-3.4), -3.4), new THREE.Vector3(6.25, yAtap(0), 0), new THREE.Vector3(6.5, yAtap(1.9), 1.9), new THREE.Vector3(6.95, 2.4, 2.2), new THREE.Vector3(xInv - 0.35, 1.72, 2.2), new THREE.Vector3(xInv, 1.62, 2.2)]),
      new THREE.CatmullRomCurve3([new THREE.Vector3(xInv, 0.5, 2.88), new THREE.Vector3(xInv - 0.2, 0.14, 3.6), new THREE.Vector3(6.4, 0.12, 5), new THREE.Vector3(3.4, 0.12, 5.1), new THREE.Vector3(2.9, 0.14, L / 2 + 0.05)]),
    ];
    const kabel = bahan(0x1f63d1, { roughness: 0.4 });
    jalur.forEach((k) => scene.add(new THREE.Mesh(simpan(new THREE.TubeGeometry(k, 48, 0.055, 8, false)), kabel)));
    const gPulsa = simpan(new THREE.SphereGeometry(0.125, 14, 12));
    const bahanPulsa = simpan(new THREE.MeshBasicMaterial({ color: 0xffcf3d }));
    const pulsa = Array.from({ length: 8 }, (_, i) => {
      const m = new THREE.Mesh(gPulsa, bahanPulsa);
      scene.add(m);
      return { m, k: jalur[i % 2], geser: Math.floor(i / 2) / 4 };
    });

    // Panel surya
    const tekstur = simpan(teksturPanel());
    const bahanMuka = simpan(new THREE.MeshStandardMaterial({ map: tekstur, roughness: 0.28, metalness: 0.1, emissive: 0x2d6fd6, emissiveIntensity: 0.12 }));
    const bahanSisi = bahan(0xd5dce5, { roughness: 0.4, metalness: 0.4 });
    const gPanel = simpan(new THREE.BoxGeometry(0.7, 0.045, 1.16));
    let panel: THREE.InstancedMesh | null = null;
    const o = new THREE.Object3D();
    let lahir = 0;
    let isi: THREE.Matrix4[] = [];
    const susun = (asli: number) => {
      const n = Math.max(1, Math.min(MAKS_GAMBAR, asli));
      if (panel) {
        atap.remove(panel);
        panel.dispose();
      }
      panel = new THREE.InstancedMesh(gPanel, [bahanSisi, bahanSisi, bahanMuka, bahanSisi, bahanSisi, bahanSisi], n);
      panel.castShadow = panel.receiveShadow = true;
      // Pilih jumlah baris yang membuat panel sebesar mungkin di bidang atap 11,4 x 7,8.
      let pilih = { baris: 1, kolom: n, s: 0 };
      for (let b = 1; b <= 10; b++) {
        const kol = Math.ceil(n / b);
        const s = Math.min(1.25, 11.4 / (kol * 0.75), 7.8 / (b * 1.24));
        if (s > pilih.s + 0.001) pilih = { baris: b, kolom: kol, s };
      }
      const { baris, kolom, s } = pilih;
      isi = [];
      for (let i = 0; i < n; i++) {
        const c = i % kolom;
        const r = Math.floor(i / kolom);
        o.position.set((c - (kolom - 1) / 2) * 0.75 * s - 0.2, 0.27, (r - (baris - 1) / 2) * 1.24 * s);
        o.scale.setScalar(s);
        o.updateMatrix();
        isi.push(o.matrix.clone());
        panel.setMatrixAt(i, o.matrix);
      }
      panel.frustumCulled = false;
      atap.add(panel);
      lahir = tenang ? -1 : performance.now();
    };
    const m4 = new THREE.Matrix4();
    const pasangPanel = (kini: number) => {
      if (lahir < 0 || !panel) return;
      const t = (kini - lahir) / 1000;
      for (let i = 0; i < isi.length; i++) {
        const u = THREE.MathUtils.clamp((t - (i / isi.length) * 0.55) / 0.4, 0, 1);
        const e = 1 - Math.pow(1 - u, 3);
        m4.copy(isi[i]).scale(new THREE.Vector3(e || 0.001, 1, e || 0.001));
        panel.setMatrixAt(i, m4);
      }
      panel.instanceMatrix.needsUpdate = true;
      if (t > 1) lahir = -1;
    };

    // Kamera
    const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 400);
    const target = new THREE.Vector3(1.1, 6.1, 0);
    const dasar = new THREE.Spherical(24, THREE.MathUtils.degToRad(85.5), THREE.MathUtils.degToRad(27));
    camera.position.setFromSpherical(dasar).add(target);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(target);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.enableZoom = false;
    controls.minDistance = 14;
    controls.maxDistance = 46;
    controls.minPolarAngle = 0.5;
    controls.maxPolarAngle = Math.PI / 2 - 0.035;
    const sentuh = window.matchMedia?.("(pointer: coarse)").matches ?? false;
    controls.enableRotate = !sentuh || orbitSentuh;

    let jamTujuan = jam;
    let jamKini = jam;
    let kuat = 1;
    const arahSurya = new THREE.Vector3();
    const terapkanJam = () => {
      const t = THREE.MathUtils.clamp((jamKini - 7) / 10, 0, 1);
      const lengkung = Math.sin(t * Math.PI);
      kuat = 0.25 + lengkung * 0.75;
      const [atas, bawah, bumi, cahaya] = warnaJam(jamKini);
      bahanLangit.uniforms.atas.value.copy(atas);
      bahanLangit.uniforms.bawah.value.copy(bawah);
      kabut.color.copy(bawah);
      bahanTanah.color.copy(bumi);
      surya.color.copy(cahaya);
      surya.intensity = 2.1 + lengkung * 0.6;
      langit.intensity = 1.55 - lengkung * 0.15;
      bahanMuka.emissiveIntensity = 0.06 + lengkung * 0.16;
      bahanSurya.color.copy(cahaya);
      // Cahaya: terbit di kiri, terbenam di kanan, sedikit dari depan supaya muka gedung tetap terang.
      surya.position.set(THREE.MathUtils.lerp(-19, 19, t), 9 + lengkung * 15, 11);

      // Letak matahari di langit: dihitung di bidang gambar, dengan sisa ruang di setiap tepi.
      const x = THREE.MathUtils.lerp(-0.74, 0.74, t);
      const y = 0.42 + lengkung * 0.2;
      const th = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
      const maju = target.clone().sub(new THREE.Vector3().setFromSpherical(dasar).add(target)).normalize();
      const kanan = new THREE.Vector3().crossVectors(maju, camera.up).normalize();
      const naik = new THREE.Vector3().crossVectors(kanan, maju);
      arahSurya.copy(maju).addScaledVector(kanan, x * th * camera.aspect).addScaledVector(naik, y * th);
    };

    apiRef.current = {
      susun,
      matahari: (j) => {
        jamTujuan = j;
        if (tenang) jamKini = j;
      },
      setOrbitSentuh: (aktif) => {
        controls.enableRotate = !sentuh || aktif;
        renderer.domElement.style.touchAction = aktif ? "none" : "pan-y";
      },
    };
    susun(nPanel);

    const ukur = () => {
      const w = wadah.clientWidth;
      const h = wadah.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      const jarak = THREE.MathUtils.clamp((30.5 * 1.62) / Math.max(0.8, camera.aspect), 29, 40);
      camera.position.sub(controls.target).setLength(jarak).add(controls.target);
      terapkanJam();
    };
    ukur();
    const ro = new ResizeObserver(ukur);
    ro.observe(wadah);

    let raf = 0;
    let terlihat = true;
    let lalu = performance.now();
    const putar = (kini: number) => {
      raf = 0;
      if (!terlihat || document.hidden) return;
      const dt = THREE.MathUtils.clamp((kini - lalu) / 1000, 0, 0.05);
      lalu = kini;
      if (Math.abs(jamTujuan - jamKini) > 0.001) {
        jamKini += (jamTujuan - jamKini) * Math.min(1, dt * 7);
        terapkanJam();
      }
      bola.position.copy(camera.position).addScaledVector(arahSurya, 150);
      for (const p of pulsa) {
        p.geser = (p.geser + (tenang ? 0 : dt * 0.3 * kuat)) % 1;
        p.k.getPointAt(p.geser, p.m.position);
        p.m.scale.setScalar(Math.min(1, p.geser * 12, (1 - p.geser) * 12) * (0.7 + kuat * 0.4));
      }
      pasangPanel(kini);
      controls.update();
      renderer.render(scene, camera);
      raf = requestAnimationFrame(putar);
    };
    const jalan = () => {
      if (!document.hidden && terlihat && !raf) {
        lalu = performance.now();
        raf = requestAnimationFrame(putar);
      }
    };
    const io = new IntersectionObserver(([e]) => {
      terlihat = e.isIntersecting;
      jalan();
    });
    io.observe(wadah);
    document.addEventListener("visibilitychange", jalan);
    jalan();

    return () => {
      if (raf) cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", jalan);
      ro.disconnect();
      io.disconnect();
      controls.dispose();
      panel?.dispose();
      surya.shadow.map?.dispose();
      buang.forEach((x) => x.dispose());
      renderer.dispose();
      renderer.domElement.remove();
      apiRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    apiRef.current?.susun(nPanel);
  }, [nPanel]);

  useEffect(() => {
    apiRef.current?.matahari(jam);
  }, [jam]);

  useEffect(() => {
    apiRef.current?.setOrbitSentuh(orbitSentuh);
  }, [orbitSentuh]);

  if (gagal) return null;
  return <div ref={wadahRef} className={`h-full w-full ${orbitSentuh ? "cursor-grab active:cursor-grabbing" : "md:cursor-grab md:active:cursor-grabbing"}`} />;
}
