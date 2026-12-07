"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

/** Batas modul yang digambar; di atas ini susunan tetap mewakili, angka sebenarnya tampil di teks. */
const MAKS_GAMBAR = 160;

interface Api {
  susun: (n: number) => void;
  matahari: (jam: number) => void;
}

/**
 * Atap pabrik dengan susunan modul surya yang mengikuti hasil kalkulator.
 * Posisi matahari mengikuti jam; bayangan dan kilau modul ikut berubah.
 */
export default function AtapSurya3D({ nPanel, jam }: { nPanel: number; jam: number }) {
  const wadahRef = useRef<HTMLDivElement | null>(null);
  const apiRef = useRef<Api | null>(null);
  const [gagal, setGagal] = useState(false);

  useEffect(() => {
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
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.className = "block h-full w-full";
    renderer.domElement.setAttribute("aria-hidden", "true");
    wadah.prepend(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x0e1a33, 22, 42);
    const langit = new THREE.HemisphereLight(0xdfe8ff, 0x1a2238, 0.7);
    scene.add(langit);
    const surya = new THREE.DirectionalLight(0xfff1d6, 2.2);
    surya.castShadow = true;
    surya.shadow.mapSize.set(1024, 1024);
    const sc = surya.shadow.camera;
    sc.left = -9;
    sc.right = 9;
    sc.top = 9;
    sc.bottom = -9;
    sc.far = 40;
    scene.add(surya, surya.target);
    const bola = new THREE.Mesh(new THREE.SphereGeometry(0.45, 24, 16), new THREE.MeshBasicMaterial({ color: 0xffd76a }));
    scene.add(bola);

    const mat = (c: number, o: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
      new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, metalness: 0.1, ...o });
    const tanah = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), mat(0x1c2742, { roughness: 1 }));
    tanah.rotation.x = -Math.PI / 2;
    tanah.receiveShadow = true;
    scene.add(tanah);
    const gedung = new THREE.Mesh(new THREE.BoxGeometry(12, 2.4, 8), mat(0xdfe2e7));
    gedung.position.y = 1.2;
    gedung.castShadow = gedung.receiveShadow = true;
    scene.add(gedung);
    const atap = new THREE.Mesh(new THREE.BoxGeometry(12.4, 0.16, 8.4), mat(0x8f98a6, { metalness: 0.4, roughness: 0.5 }));
    atap.position.y = 2.48;
    atap.receiveShadow = true;
    scene.add(atap);
    for (let i = 0; i < 5; i++) {
      const pintu = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.5, 0.04), mat(0x15499a));
      pintu.position.set(-4.4 + i * 2.2, 0.75, 4.02);
      scene.add(pintu);
    }

    const bahanModul = mat(0x1a2d52, { roughness: 0.2, metalness: 0.6, emissive: 0x15499a, emissiveIntensity: 0 });
    const bahanRangka = mat(0xb7bec9, { metalness: 0.7, roughness: 0.35 });
    const geomModul = new THREE.BoxGeometry(0.62, 0.035, 1.05);
    const geomRangka = new THREE.BoxGeometry(0.66, 0.02, 1.09);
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
      modul.castShadow = true;
      // Baris memanjang timur-barat, menghadap utara (sudut 10°), dengan jarak antarbaris untuk perawatan.
      const kolom = Math.min(16, Math.max(4, Math.ceil(Math.sqrt(n * 2.2))));
      const baris = Math.ceil(n / kolom);
      const jarakX = 0.7;
      const jarakZ = Math.min(1.45, 7.6 / Math.max(baris, 1));
      const x0 = -((kolom - 1) * jarakX) / 2;
      const z0 = -((baris - 1) * jarakZ) / 2;
      for (let i = 0; i < n; i++) {
        const c = i % kolom;
        const r = Math.floor(i / kolom);
        o.position.set(x0 + c * jarakX, 2.72, z0 + r * jarakZ);
        o.rotation.set(-0.17, 0, 0);
        o.scale.setScalar(Math.min(1, jarakZ / 1.2));
        o.updateMatrix();
        modul.setMatrixAt(i, o.matrix);
        o.position.y -= 0.02;
        o.updateMatrix();
        rangka.setMatrixAt(i, o.matrix);
      }
      scene.add(rangka, modul);
    };

    const matahari = (jamNow: number) => {
      const t = THREE.MathUtils.clamp((jamNow - 6) / 12, 0, 1);
      const sudut = t * Math.PI;
      const tinggi = Math.sin(sudut);
      // Timur di +x, barat di -x; lintasan condong ke utara (khatulistiwa).
      surya.position.set(Math.cos(sudut) * 14, 2 + tinggi * 14, -4);
      bola.position.copy(surya.position).multiplyScalar(0.9);
      surya.intensity = 0.4 + tinggi * 2.2;
      langit.intensity = 0.35 + tinggi * 0.5;
      bahanModul.emissiveIntensity = tinggi * 0.35;
      surya.color.setHSL(0.11, 0.9, 0.62 + tinggi * 0.3);
    };
    apiRef.current = { susun, matahari };

    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
    camera.position.set(13, 11, 15);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 1.8, 0);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.enableZoom = false;
    controls.minDistance = 10;
    controls.maxDistance = 32;
    controls.minPolarAngle = 0.3;
    controls.maxPolarAngle = Math.PI / 2 - 0.1;
    controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_ROTATE };
    const zoomSentuh = (e: PointerEvent) => (controls.enableZoom = e.pointerType === "touch");
    renderer.domElement.addEventListener("pointerdown", zoomSentuh);
    const jarakAwal = camera.position.distanceTo(controls.target);

    const ukur = () => {
      const w = wadah.clientWidth;
      const h = wadah.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      const arah = camera.position.clone().sub(controls.target);
      arah.setLength(THREE.MathUtils.clamp(jarakAwal * Math.max(1, 1.5 / camera.aspect), controls.minDistance, controls.maxDistance));
      camera.position.copy(controls.target).add(arah);
    };
    ukur();
    const ro = new ResizeObserver(ukur);
    ro.observe(wadah);

    let raf = 0;
    let terlihat = true;
    let sudut = 0;
    const putar = () => {
      raf = 0;
      if (!terlihat || document.hidden) return;
      // Ayunan pelan supaya kedalaman terbaca, kecuali pengguna memilih gerak dikurangi.
      if (!reduced && !kendali) {
        sudut += 0.0025;
        const v = camera.position.clone().sub(controls.target);
        v.applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.sin(sudut) * 0.0012);
        camera.position.copy(controls.target).add(v);
      }
      controls.update();
      renderer.render(scene, camera);
      raf = requestAnimationFrame(putar);
    };
    let kendali = false;
    controls.addEventListener("start", () => (kendali = true));
    const io = new IntersectionObserver(([e]) => {
      terlihat = e.isIntersecting;
      if (terlihat && !raf) raf = requestAnimationFrame(putar);
    });
    io.observe(wadah);
    const tampil = () => {
      if (!document.hidden && !raf) raf = requestAnimationFrame(putar);
    };
    document.addEventListener("visibilitychange", tampil);
    raf = requestAnimationFrame(putar);

    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", tampil);
      renderer.domElement.removeEventListener("pointerdown", zoomSentuh);
      ro.disconnect();
      io.disconnect();
      controls.dispose();
      modul?.dispose();
      rangka?.dispose();
      scene.traverse((x) => {
        const m = x as THREE.Mesh;
        m.geometry?.dispose();
        const b = m.material as THREE.Material | undefined;
        if (b && !Array.isArray(b)) b.dispose();
      });
      renderer.dispose();
      renderer.domElement.remove();
      apiRef.current = null;
    };
  }, []);

  useEffect(() => {
    apiRef.current?.susun(nPanel);
  }, [nPanel]);
  useEffect(() => {
    apiRef.current?.matahari(jam);
  }, [jam]);

  if (gagal) return null;
  return <div ref={wadahRef} className="h-full w-full cursor-grab active:cursor-grabbing" />;
}
