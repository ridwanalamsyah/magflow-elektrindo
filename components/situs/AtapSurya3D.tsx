"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

const MAKS_GAMBAR = 160;

interface Api {
  susun: (n: number) => void;
  matahari: (jam: number) => void;
  setOrbitSentuh: (aktif: boolean) => void;
}

function buatStudioSurya(renderer: THREE.WebGLRenderer): THREE.WebGLRenderTarget {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const s = new THREE.Scene();
  s.background = new THREE.Color(0x071326);
  const lampu = (w: number, h: number, hex: number, mult: number, x: number, y: number, z: number, rx = 0, ry = 0) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(mult), side: THREE.DoubleSide }),
    );
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, 0);
    s.add(m);
  };
  lampu(22, 14, 0xf0f7ff, 2.5, 0, 12, 0, Math.PI / 2, 0);
  lampu(16, 10, 0x3b82f6, 2.0, -12, 5, 4, 0, Math.PI / 2);
  lampu(16, 8, 0xfbbf24, 1.4, 12, 6, -3, 0, -Math.PI / 2);
  const rt = pmrem.fromScene(s, 0.045);
  s.traverse((o) => {
    const m = o as THREE.Mesh;
    m.geometry?.dispose();
    (m.material as THREE.Material | undefined)?.dispose();
  });
  pmrem.dispose();
  return rt;
}

/**
 * Digital Twin 3D PLTS Atap Industri bergaya X-Ray Arsitektural ON.Energy:
 * - Struktur baja pabrik semi-transparan bertepi CAD dengan susunan modul surya monokristalin reflektif.
 * - Aliran pulsa daya DC -> Inverter Sentral -> Panel MV yang bereaksi nyata terhadap jam matahari (07.00–17.00 WIB) & jumlah modul.
 * - Gulir vertikal di HP tetap mulus (`touch-action: pan-y`) disertai koreografi kamera responsif saat halaman digulir.
 */
export default function AtapSurya3D({
  nPanel,
  jam,
  orbitSentuh = false,
}: {
  nPanel: number;
  jam: number;
  orbitSentuh?: boolean;
}) {
  const wadahRef = useRef<HTMLDivElement | null>(null);
  const apiRef = useRef<Api | null>(null);
  const [gagal, setGagal] = useState(false);

  useEffect(() => {
    const wadah = wadahRef.current;
    if (!wadah) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch {
      setGagal(true);
      return;
    }

    const isMobile = window.innerWidth < 768;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.75 : 2));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.14;
    renderer.domElement.className = "block h-full w-full select-none";
    renderer.domElement.style.touchAction = orbitSentuh ? "none" : "pan-y";
    renderer.domElement.setAttribute("aria-hidden", "true");
    wadah.prepend(renderer.domElement);

    const scene = new THREE.Scene();
    const envRt = buatStudioSurya(renderer);
    scene.environment = envRt.texture;

    const langit = new THREE.HemisphereLight(0xdbeafe, 0x071326, 0.85);
    scene.add(langit);
    const surya = new THREE.DirectionalLight(0xfff1d6, 2.3);
    scene.add(surya, surya.target);

    const bolaSurya = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 20, 16),
      new THREE.MeshBasicMaterial({ color: 0xfde047 }),
    );
    const haloSurya = new THREE.Mesh(
      new THREE.SphereGeometry(0.82, 20, 16),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.25 }),
    );
    scene.add(bolaSurya, haloSurya);

    // Grid CAD arsitektural menyatu dengan permukaan navy halaman
    const grid = new THREE.GridHelper(24, 24, 0x3b82f6, 0x1e3a6d);
    (Array.isArray(grid.material) ? grid.material : [grid.material]).forEach((m, i) => {
      m.transparent = true;
      m.opacity = i === 0 ? 0.34 : 0.16;
    });
    scene.add(grid);

    // Gedung pabrik industri bergaya X-Ray CAD (dinding semi-transparan + rangka baja + atap metal)
    const gedungGrup = new THREE.Group();
    const geomGedung = new THREE.BoxGeometry(12.2, 2.35, 8.2);
    const dindingXray = new THREE.Mesh(
      geomGedung,
      new THREE.MeshStandardMaterial({
        color: 0x12284c,
        metalness: 0.78,
        roughness: 0.25,
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
      }),
    );
    dindingXray.position.y = 1.18;
    const garisGedung = new THREE.LineSegments(
      new THREE.EdgesGeometry(geomGedung),
      new THREE.LineBasicMaterial({ color: 0x7fb3ff, transparent: true, opacity: 0.62 }),
    );
    dindingXray.add(garisGedung);
    gedungGrup.add(dindingXray);

    // Kolom rangka baja internal pabrik (terlihat lewat X-Ray!)
    const matBaja = new THREE.MeshStandardMaterial({ color: 0x93a5be, metalness: 0.85, roughness: 0.24 });
    for (let x = -5.6; x <= 5.61; x += 2.8) {
      for (const z of [-3.8, 3.8]) {
        const kolom = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.32, 0.14), matBaja);
        kolom.position.set(x, 1.16, z);
        gedungGrup.add(kolom);
      }
      const kudaAtap = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.16, 8.0), matBaja);
      kudaAtap.position.set(x, 2.28, 0);
      gedungGrup.add(kudaAtap);
    }

    const atap = new THREE.Mesh(
      new THREE.BoxGeometry(12.5, 0.14, 8.5),
      new THREE.MeshStandardMaterial({ color: 0x1a2e4f, metalness: 0.72, roughness: 0.34 }),
    );
    atap.position.y = 2.42;
    atap.add(
      new THREE.LineSegments(
        new THREE.EdgesGeometry(atap.geometry),
        new THREE.LineBasicMaterial({ color: 0x8ab8ff, transparent: true, opacity: 0.55 }),
      ),
    );
    gedungGrup.add(atap);

    // Skid Inverter Industri di sisi kanan pabrik
    const inverter = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 1.45, 0.95),
      new THREE.MeshStandardMaterial({
        color: 0x15499a,
        emissive: 0x0d3677,
        emissiveIntensity: 0.4,
        metalness: 0.72,
        roughness: 0.26,
      }),
    );
    inverter.position.set(6.85, 0.73, 0.6);
    inverter.add(
      new THREE.LineSegments(
        new THREE.EdgesGeometry(inverter.geometry),
        new THREE.LineBasicMaterial({ color: 0x93c5fd, transparent: true, opacity: 0.7 }),
      ),
    );
    gedungGrup.add(inverter);
    scene.add(gedungGrup);

    // Jalur pulsa arus DC surya dari atap turun ke Skid Inverter -> Jaringan Pabrik
    const kurvaDc1 = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-3.2, 2.58, -1.5),
      new THREE.Vector3(2.8, 2.58, -1.2),
      new THREE.Vector3(6.25, 2.48, 0.4),
      new THREE.Vector3(6.85, 1.45, 0.6),
    ]);
    const kurvaDc2 = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-3.2, 2.58, 1.5),
      new THREE.Vector3(2.8, 2.58, 1.3),
      new THREE.Vector3(6.25, 2.48, 0.75),
      new THREE.Vector3(6.85, 1.45, 0.6),
    ]);
    for (const k of [kurvaDc1, kurvaDc2]) {
      scene.add(
        new THREE.Mesh(
          new THREE.TubeGeometry(k, 28, 0.025, 8, false),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.48 }),
        ),
      );
    }

    const paketPulsa = [0, 0.5, 0.25, 0.75].map((off, idx) => {
      const bola = new THREE.Mesh(
        new THREE.SphereGeometry(0.09, 10, 10),
        new THREE.MeshBasicMaterial({ color: idx < 2 ? 0xfef08a : 0x60a5fa }),
      );
      scene.add(bola);
      return { bola, kurva: idx % 2 === 0 ? kurvaDc1 : kurvaDc2, offset: off };
    });

    const bahanModul = new THREE.MeshStandardMaterial({
      color: 0x0f2d5e,
      roughness: 0.16,
      metalness: 0.8,
      emissive: 0x15499a,
      emissiveIntensity: 0.25,
    });
    const bahanRangka = new THREE.MeshStandardMaterial({ color: 0xc2cde0, metalness: 0.88, roughness: 0.22 });
    const geomModul = new THREE.BoxGeometry(0.62, 0.035, 1.05);
    const geomRangka = new THREE.BoxGeometry(0.66, 0.022, 1.09);
    let modul: THREE.InstancedMesh | null = null;
    let rangka: THREE.InstancedMesh | null = null;

    const o = new THREE.Object3D();
    const susun = (nAsli: number) => {
      const n = Math.max(1, Math.min(MAKS_GAMBAR, nAsli));
      for (const m of [modul, rangka]) if (m) scene.remove(m);
      modul?.dispose();
      rangka?.dispose();
      modul = new THREE.InstancedMesh(geomModul, bahanModul, n);
      rangka = new THREE.InstancedMesh(geomRangka, bahanRangka, n);
      const kolom = Math.min(16, Math.max(4, Math.ceil(Math.sqrt(n * 2.2))));
      const baris = Math.ceil(n / kolom);
      const jarakX = 0.7;
      const jarakZ = Math.min(1.42, 7.5 / Math.max(baris, 1));
      const x0 = -((kolom - 1) * jarakX) / 2;
      const z0 = -((baris - 1) * jarakZ) / 2;
      for (let i = 0; i < n; i++) {
        const c = i % kolom;
        const r = Math.floor(i / kolom);
        o.position.set(x0 + c * jarakX, 2.66, z0 + r * jarakZ);
        o.rotation.set(-0.18, 0, 0);
        o.scale.setScalar(Math.min(1, jarakZ / 1.18));
        o.updateMatrix();
        modul.setMatrixAt(i, o.matrix);
        o.position.y -= 0.02;
        o.updateMatrix();
        rangka.setMatrixAt(i, o.matrix);
      }
      scene.add(rangka, modul);
    };

    let faktorIrradians = 0.85;
    const matahari = (jamNow: number) => {
      const t = THREE.MathUtils.clamp((jamNow - 6) / 12, 0, 1);
      const sudut = t * Math.PI;
      const tinggi = Math.sin(sudut);
      faktorIrradians = Math.max(0.15, tinggi);
      surya.position.set(Math.cos(sudut) * 13.5, 2.4 + tinggi * 12.5, -4.2);
      bolaSurya.position.copy(surya.position).multiplyScalar(0.88);
      haloSurya.position.copy(bolaSurya.position);
      surya.intensity = 0.65 + tinggi * 2.3;
      langit.intensity = 0.45 + tinggi * 0.55;
      bahanModul.emissiveIntensity = 0.14 + tinggi * 0.42;
      surya.color.setHSL(0.11, 0.88, 0.64 + tinggi * 0.28);
    };

    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 110);
    camera.position.set(12.6, 9.6, 14.2);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0.2, 1.7, 0);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.enableZoom = false;
    controls.minDistance = 9.5;
    controls.maxDistance = 30;
    controls.minPolarAngle = 0.28;
    controls.maxPolarAngle = Math.PI / 2 - 0.08;
    const sentuh = window.matchMedia?.("(pointer: coarse)").matches ?? false;
    controls.enableRotate = !sentuh || orbitSentuh;
    controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_ROTATE };

    apiRef.current = {
      susun,
      matahari,
      setOrbitSentuh: (aktif) => {
        const coarse = window.matchMedia?.("(pointer: coarse)").matches ?? false;
        controls.enableRotate = !coarse || aktif;
        controls.enableZoom = coarse && aktif;
        renderer.domElement.style.touchAction = aktif ? "none" : "pan-y";
      },
    };
    susun(nPanel);
    matahari(jam);

    const jarakAwal = camera.position.distanceTo(controls.target);
    const sfDasar = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
    let jarakResponsif = jarakAwal;
    let progresScroll = 0;

    const bacaScroll = () => {
      const r = wadah.getBoundingClientRect();
      const vh = window.innerHeight || 844;
      progresScroll = Math.max(0, Math.min(1, (vh - r.top) / Math.max(1, vh + r.height))) - 0.5;
    };
    bacaScroll();
    window.addEventListener("scroll", bacaScroll, { passive: true });

    const ukur = () => {
      const w = wadah.clientWidth;
      const h = wadah.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      jarakResponsif = THREE.MathUtils.clamp(
        jarakAwal * Math.max(1, 1.38 / Math.max(0.7, camera.aspect)),
        controls.minDistance,
        controls.maxDistance,
      );
      bacaScroll();
    };
    ukur();
    const ro = new ResizeObserver(ukur);
    ro.observe(wadah);

    let sedangDrag = false;
    controls.addEventListener("start", () => (sedangDrag = true));
    controls.addEventListener("end", () => (sedangDrag = false));

    let raf = 0;
    let terlihat = true;
    const arah = new THREE.Vector3();

    const putar = (kini: number) => {
      raf = 0;
      if (!terlihat || document.hidden) return;
      const detik = kini * 0.001;

      for (const p of paketPulsa) {
        const u = (detik * (0.18 + faktorIrradians * 0.28) + p.offset) % 1;
        p.bola.position.copy(p.kurva.getPointAt(u));
      }

      if (!sedangDrag) {
        arah.copy(camera.position).sub(controls.target);
        const sf = new THREE.Spherical().setFromVector3(arah);
        const targetTheta = sfDasar.theta + progresScroll * 0.48 + Math.sin(detik * 0.35) * 0.18;
        sf.theta += (targetTheta - sf.theta) * 0.05;
        sf.radius += (jarakResponsif - sf.radius) * 0.08;
        arah.setFromSpherical(sf);
        camera.position.copy(controls.target).add(arah);
      }

      controls.update();
      renderer.render(scene, camera);
      raf = requestAnimationFrame(putar);
    };

    const io = new IntersectionObserver(([e]) => {
      terlihat = e.isIntersecting;
      if (terlihat && !raf) raf = requestAnimationFrame(putar);
    });
    io.observe(wadah);

    const tampil = () => {
      if (!document.hidden && terlihat && !raf) raf = requestAnimationFrame(putar);
    };
    document.addEventListener("visibilitychange", tampil);
    raf = requestAnimationFrame(putar);

    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", bacaScroll);
      document.removeEventListener("visibilitychange", tampil);
      ro.disconnect();
      io.disconnect();
      controls.dispose();
      modul?.dispose();
      rangka?.dispose();
      geomModul.dispose();
      geomRangka.dispose();
      scene.traverse((x) => {
        const m = x as THREE.Mesh;
        m.geometry?.dispose();
        const b = m.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(b)) b.forEach((k) => k.dispose());
        else b?.dispose();
      });
      envRt.dispose();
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
  return (
    <div
      ref={wadahRef}
      className={`h-full w-full ${
        orbitSentuh ? "cursor-grab active:cursor-grabbing" : "md:cursor-grab md:active:cursor-grabbing"
      }`}
    />
  );
}
