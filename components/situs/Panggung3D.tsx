"use client";

import { useEffect, useRef, useState } from "react";

type Vec3 = [number, number, number];

function proj3D(
  p: Vec3,
  rotY: number,
  rotX: number,
  cx: number,
  cy: number,
  scale: number,
  fov = 520,
) {
  const cosY = Math.cos(rotY);
  const sinY = Math.sin(rotY);
  const x1 = p[0] * cosY - p[2] * sinY;
  const z1 = p[0] * sinY + p[2] * cosY;

  const cosX = Math.cos(rotX);
  const sinX = Math.sin(rotX);
  const y2 = p[1] * cosX - z1 * sinX;
  const z2 = p[1] * sinX + z1 * cosX;

  const k = fov / (fov + z2 + 260);
  return { x: cx + x1 * scale * k, y: cy - y2 * scale * k, z: z2, k };
}

/**
 * Kartu3D: Kartu interaktif dengan kemiringan perspektif 3D lembut & sorotan cahaya mengikuti kursor.
 */
export function Kartu3D({
  children,
  className = "",
  onClick,
}: {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [gaya, setGaya] = useState<{ rx: number; ry: number; mx: number; my: number; aktif: boolean }>({
    rx: 0,
    ry: 0,
    mx: 50,
    my: 50,
    aktif: false,
  });

  function onMove(e: React.MouseEvent<HTMLDivElement>) {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    setGaya({
      rx: (0.5 - py) * 7,
      ry: (px - 0.5) * 8,
      mx: px * 100,
      my: py * 100,
      aktif: true,
    });
  }

  return (
    <div
      ref={ref}
      onClick={onClick}
      onMouseMove={onMove}
      onMouseLeave={() => setGaya({ rx: 0, ry: 0, mx: 50, my: 50, aktif: false })}
      style={{
        transform: gaya.aktif
          ? `perspective(950px) rotateX(${gaya.rx}deg) rotateY(${gaya.ry}deg) translateY(-3px)`
          : "perspective(950px) rotateX(0deg) rotateY(0deg) translateY(0px)",
        transition: gaya.aktif ? "transform 110ms ease-out" : "transform 360ms cubic-bezier(0.22,1,0.36,1)",
      }}
      className={`relative will-change-transform ${className}`}
    >
      {gaya.aktif && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 rounded-[inherit] opacity-70 transition-opacity"
          style={{
            background: `radial-gradient(280px circle at ${gaya.mx}% ${gaya.my}%, rgba(21,73,154,0.12), transparent 70%)`,
          }}
        />
      )}
      {children}
    </div>
  );
}

export type Mode3D = "gardu" | "plts" | "relay";

/**
 * Gardu3DInteraktif: Panggung 3D perspektif nyata 60fps yang dapat diputar dengan mouse/sentuhan.
 * Menampilkan 3 skenario teknik: Gardu Induk 500 kV, PLTS Terapung 145 MWac, & Proteksi Relay IEC 61850.
 */
export function Gardu3DInteraktif({ isEn = false }: { isEn?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [mode, setMode] = useState<Mode3D>("gardu");
  const modeRef = useRef<Mode3D>("gardu");
  const targetRot = useRef({ y: -0.58, x: 0.36 });
  const curRot = useRef({ y: -0.58, x: 0.36 });
  const dragRef = useRef<{ active: boolean; lx: number; ly: number }>({ active: false, lx: 0, ly: 0 });

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(320, Math.round(rect.width * dpr));
      canvas.height = Math.max(260, Math.round(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const drawLine = (a: Vec3, b: Vec3, stroke: string, width: number, rotY: number, rotX: number, cx: number, cy: number, sc: number) => {
      const p1 = proj3D(a, rotY, rotX, cx, cy, sc);
      const p2 = proj3D(b, rotY, rotX, cx, cy, sc);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.stroke();
    };

    const drawBox = (
      ox: number,
      oy: number,
      oz: number,
      w: number,
      h: number,
      d: number,
      fill: string,
      edge: string,
      rotY: number,
      rotX: number,
      cx: number,
      cy: number,
      sc: number,
    ) => {
      const verts: Vec3[] = [
        [ox - w / 2, oy, oz - d / 2],
        [ox + w / 2, oy, oz - d / 2],
        [ox + w / 2, oy, oz + d / 2],
        [ox - w / 2, oy, oz + d / 2],
        [ox - w / 2, oy + h, oz - d / 2],
        [ox + w / 2, oy + h, oz - d / 2],
        [ox + w / 2, oy + h, oz + d / 2],
        [ox - w / 2, oy + h, oz + d / 2],
      ];
      const P = verts.map((v) => proj3D(v, rotY, rotX, cx, cy, sc));
      const faces = [
        [4, 5, 6, 7],
        [0, 1, 5, 4],
        [1, 2, 6, 5],
        [2, 3, 7, 6],
        [3, 0, 4, 7],
      ];
      faces.forEach((f) => {
        ctx.beginPath();
        ctx.moveTo(P[f[0]].x, P[f[0]].y);
        for (let i = 1; i < f.length; i++) ctx.lineTo(P[f[i]].x, P[f[i]].y);
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.strokeStyle = edge;
        ctx.lineWidth = 1;
        ctx.stroke();
      });
    };

    let t = 0;
    const render = () => {
      t += reduced ? 0 : 0.016;
      if (!dragRef.current.active && !reduced) {
        targetRot.current.y += 0.0032;
      }
      curRot.current.y += (targetRot.current.y - curRot.current.y) * 0.08;
      curRot.current.x += (targetRot.current.x - curRot.current.x) * 0.08;

      const W = canvas.clientWidth;
      const H = canvas.clientHeight;
      const cx = W * 0.5;
      const cy = H * 0.58;
      const sc = Math.min(W, H) * 0.0044;
      const rotY = curRot.current.y;
      const rotX = curRot.current.x;

      ctx.clearRect(0, 0, W, H);

      // Soft volumetric halo
      const grd = ctx.createRadialGradient(cx, cy - 20, 10, cx, cy, W * 0.55);
      grd.addColorStop(0, modeRef.current === "plts" ? "rgba(56,189,248,0.18)" : modeRef.current === "relay" ? "rgba(232,25,47,0.16)" : "rgba(59,130,246,0.22)");
      grd.addColorStop(1, "rgba(9,15,30,0)");
      ctx.fillStyle = grd;
      ctx.fillRect(0, 0, W, H);

      // Base 3D perspective architectural grid
      for (let g = -180; g <= 180; g += 36) {
        drawLine([g, -40, -180], [g, -40, 180], "rgba(148,163,184,0.11)", 1, rotY, rotX, cx, cy, sc);
        drawLine([-180, -40, g], [180, -40, g], "rgba(148,163,184,0.11)", 1, rotY, rotX, cx, cy, sc);
      }

      if (modeRef.current === "gardu") {
        // 60 MVA Power Transformer body + cooling fins + 3 HV bushings + gantry portal + energized lines
        drawBox(0, -40, 0, 88, 66, 62, "rgba(21,73,154,0.28)", "rgba(96,165,250,0.68)", rotY, rotX, cx, cy, sc);
        // Cooling radiator banks
        for (const sx of [-54, 54]) {
          drawBox(sx, -34, 0, 14, 52, 46, "rgba(30,58,138,0.34)", "rgba(147,197,253,0.45)", rotY, rotX, cx, cy, sc);
        }
        // Conservator tank on top
        drawBox(0, 34, -18, 66, 16, 16, "rgba(59,130,246,0.32)", "rgba(147,197,253,0.7)", rotY, rotX, cx, cy, sc);

        // 3 HV 500 kV Porcelain Bushings (R, S, T phases)
        const phases = [-26, 0, 26];
        const phaseColors = ["#F87171", "#FBBF24", "#60A5FA"];
        phases.forEach((px, idx) => {
          drawLine([px, 26, 12], [px * 1.15, 92, 20], phaseColors[idx], 3, rotY, rotX, cx, cy, sc);
          // Insulator rings
          for (let r = 40; r <= 82; r += 10) {
            const p = proj3D([px * (1 + (r - 26) * 0.002), r, 12 + (r - 26) * 0.12], rotY, rotX, cx, cy, sc);
            ctx.beginPath();
            ctx.arc(p.x, p.y, 4 * p.k, 0, Math.PI * 2);
            ctx.fillStyle = phaseColors[idx];
            ctx.fill();
          }
        });

        // 500 kV Steel Gantry Towers (Left & Right)
        for (const tx of [-135, 135]) {
          drawLine([tx - 10, -40, -10], [tx, 122, 0], "rgba(226,232,240,0.45)", 1.5, rotY, rotX, cx, cy, sc);
          drawLine([tx + 10, -40, 10], [tx, 122, 0], "rgba(226,232,240,0.45)", 1.5, rotY, rotX, cx, cy, sc);
          drawLine([tx - 10, -40, 10], [tx, 122, 0], "rgba(226,232,240,0.35)", 1.2, rotY, rotX, cx, cy, sc);
          drawLine([tx + 10, -40, -10], [tx, 122, 0], "rgba(226,232,240,0.35)", 1.2, rotY, rotX, cx, cy, sc);
          // Cross-arms
          drawLine([tx, 108, -42], [tx, 108, 42], "rgba(226,232,240,0.6)", 1.8, rotY, rotX, cx, cy, sc);
        }
        // Overhead 3-phase energized conductors + moving energy pulses
        [-30, 0, 30].forEach((zOff, i) => {
          drawLine([-135, 108, zOff], [135, 108, zOff], "rgba(147,197,253,0.32)", 1.3, rotY, rotX, cx, cy, sc);
          const u = ((t * 0.45 + i * 0.33) % 1);
          const px = -135 + u * 270;
          const pt = proj3D([px, 108, zOff], rotY, rotX, cx, cy, sc);
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 4.5, 0, Math.PI * 2);
          ctx.fillStyle = phaseColors[i];
          ctx.fill();
        });
      } else if (modeRef.current === "plts") {
        // 3D Floating Solar Array (Cirata 145 MWac) over animated wave matrix
        for (let row = -2; row <= 2; row++) {
          for (let col = -2; col <= 2; col++) {
            const x = col * 52;
            const z = row * 48;
            const wave = Math.sin(t * 1.8 + col * 0.7 + row * 0.6) * 4;
            const c1: Vec3 = [x - 20, -24 + wave, z - 14];
            const c2: Vec3 = [x + 20, -24 + wave, z - 14];
            const c3: Vec3 = [x + 20, -10 + wave, z + 14];
            const c4: Vec3 = [x - 20, -10 + wave, z + 14];
            const pts = [c1, c2, c3, c4].map((v) => proj3D(v, rotY, rotX, cx, cy, sc));
            ctx.beginPath();
            ctx.moveTo(pts[0].x, pts[0].y);
            pts.slice(1).forEach((p) => ctx.lineTo(p.x, p.y));
            ctx.closePath();
            ctx.fillStyle = "rgba(14,116,144,0.42)";
            ctx.fill();
            ctx.strokeStyle = "rgba(56,189,248,0.78)";
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
        // Central floating inverter station + sun orb
        drawBox(0, -34, 0, 34, 26, 26, "rgba(255,255,255,0.18)", "rgba(251,191,36,0.9)", rotY, rotX, cx, cy, sc);
        const sunP = proj3D([95, 118, -70], rotY, rotX, cx, cy, sc);
        const sg = ctx.createRadialGradient(sunP.x, sunP.y, 2, sunP.x, sunP.y, 28);
        sg.addColorStop(0, "rgba(253,224,71,0.95)");
        sg.addColorStop(1, "rgba(253,224,71,0)");
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(sunP.x, sunP.y, 28, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // 3D Relay Protection Phasor Prism & 3-Phase Synchronized Waveforms
        const cols = ["#F87171", "#FBBF24", "#60A5FA"];
        for (let ph = 0; ph < 3; ph++) {
          const zPlane = (ph - 1) * 54;
          const phaseShift = (ph * Math.PI * 2) / 3;
          ctx.beginPath();
          for (let i = 0; i <= 48; i++) {
            const x = -140 + (i / 48) * 280;
            const y = 26 + Math.sin(i * 0.28 - t * 3.5 + phaseShift) * 34;
            const p = proj3D([x, y, zPlane], rotY, rotX, cx, cy, sc);
            if (i === 0) ctx.moveTo(p.x, p.y);
            else ctx.lineTo(p.x, p.y);
          }
          ctx.strokeStyle = cols[ph];
          ctx.lineWidth = 2.2;
          ctx.stroke();
        }
        // Central 3D protection relay core
        drawBox(0, -18, 0, 56, 72, 40, "rgba(192,21,42,0.22)", "rgba(248,113,113,0.78)", rotY, rotX, cx, cy, sc);
      }

      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <div className="relative overflow-hidden rounded-3xl border border-white/12 bg-gradient-to-b from-white/[0.06] to-white/[0.02] p-4 shadow-2xl backdrop-blur-md">
      {/* Mode selector */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-xl border border-white/10 bg-black/30 p-1 text-[11px] font-medium">
          {(
            [
              { id: "gardu", label: isEn ? "500 kV Grid" : "Gardu 500 kV" },
              { id: "plts", label: "PLTS 145 MWac" },
              { id: "relay", label: "Relay IEC 61850" },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMode(m.id)}
              className={`rounded-lg px-2.5 py-1.5 transition ${
                mode === m.id ? "bg-white text-zinc-950" : "text-white/70 hover:text-white"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
        <span className="text-[11px] text-white/50">
          {isEn ? "Drag to orbit 3D" : "Geser untuk putar 3D"}
        </span>
      </div>

      {/* 3D Canvas */}
      <canvas
        ref={canvasRef}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          dragRef.current = { active: true, lx: e.clientX, ly: e.clientY };
        }}
        onPointerMove={(e) => {
          if (!dragRef.current.active) return;
          const dx = e.clientX - dragRef.current.lx;
          const dy = e.clientY - dragRef.current.ly;
          dragRef.current.lx = e.clientX;
          dragRef.current.ly = e.clientY;
          targetRot.current.y += dx * 0.008;
          targetRot.current.x = Math.max(-0.2, Math.min(0.95, targetRot.current.x + dy * 0.006));
        }}
        onPointerUp={() => {
          dragRef.current.active = false;
        }}
        onPointerCancel={() => {
          dragRef.current.active = false;
        }}
        className="h-[310px] w-full cursor-grab touch-none active:cursor-grabbing sm:h-[360px]"
        aria-label="Visualisasi 3D Interaktif PT. Magflow Elektrindo Persada"
      />

      {/* Telemetry Footer */}
      <div className="mt-2 grid grid-cols-3 gap-2 border-t border-white/10 pt-3 text-center">
        <div>
          <p className="text-[10px] text-white/45">{isEn ? "Standard" : "Standar"}</p>
          <p className="text-xs font-semibold text-white">IEC &amp; IEEE</p>
        </div>
        <div>
          <p className="text-[10px] text-white/45">{isEn ? "Active Mode" : "Model Aktif"}</p>
          <p className="text-xs font-semibold text-sky-400">
            {mode === "gardu" ? "Trafo 60 MVA" : mode === "plts" ? "Cirata Offshore" : "CMC 356"}
          </p>
        </div>
        <div>
          <p className="text-[10px] text-white/45">{isEn ? "Status" : "Status"}</p>
          <p className="text-xs font-semibold text-emerald-400">3D Live</p>
        </div>
      </div>
    </div>
  );
}

/**
 * PanelSurya3D: Visualisasi 3D susunan panel surya atap dinamis yang bereaksi langsung
 * terhadap jumlah panel, kapasitas kWp, dan sudut matahari (07.00 - 17.00).
 */
export function PanelSurya3D({
  nPanel,
  kwpActual,
  isEn = false,
}: {
  nPanel: number;
  kwpActual: number;
  isEn?: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [jam, setJam] = useState(12);
  const jamRef = useRef(12);
  const nRef = useRef(nPanel);

  useEffect(() => {
    jamRef.current = jam;
  }, [jam]);

  useEffect(() => {
    nRef.current = nPanel;
  }, [nPanel]);

  const faktorSurya = Math.max(0.08, Math.sin(((jam - 6) / 12) * Math.PI));
  const dayaSeketika = kwpActual * 0.85 * faktorSurya;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const r = canvas.getBoundingClientRect();
      canvas.width = Math.max(300, Math.round(r.width * dpr));
      canvas.height = Math.max(220, Math.round(r.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    let tick = 0;
    const draw = () => {
      tick += 0.012;
      const W = canvas.clientWidth;
      const H = canvas.clientHeight;
      const cx = W * 0.5;
      const cy = H * 0.62;
      const sc = Math.min(W, H) * 0.0052;
      const rotY = -0.56 + Math.sin(tick * 0.6) * 0.14;
      const rotX = 0.48;

      ctx.clearRect(0, 0, W, H);

      // Sun arc position from jam (7..17)
      const angle = ((jamRef.current - 6) / 12) * Math.PI;
      const sunX = -Math.cos(angle) * 145;
      const sunY = 45 + Math.sin(angle) * 95;
      const sunP = proj3D([sunX, sunY, -60], rotY, rotX, cx, cy, sc);

      const sg = ctx.createRadialGradient(sunP.x, sunP.y, 3, sunP.x, sunP.y, 34);
      sg.addColorStop(0, "rgba(253,224,71,0.95)");
      sg.addColorStop(1, "rgba(253,224,71,0)");
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(sunP.x, sunP.y, 34, 0, Math.PI * 2);
      ctx.fill();

      // Industrial roof slab
      const roofVerts: Vec3[] = [
        [-130, -24, -82],
        [130, -24, -82],
        [130, -24, 82],
        [-130, -24, 82],
      ];
      const rp = roofVerts.map((v) => proj3D(v, rotY, rotX, cx, cy, sc));
      ctx.beginPath();
      ctx.moveTo(rp[0].x, rp[0].y);
      rp.slice(1).forEach((p) => ctx.lineTo(p.x, p.y));
      ctx.closePath();
      ctx.fillStyle = "rgba(30,41,59,0.75)";
      ctx.fill();
      ctx.strokeStyle = "rgba(148,163,184,0.35)";
      ctx.stroke();

      // Dynamic solar panel array (up to 36 visual modules scaled from nPanel)
      const vis = Math.max(4, Math.min(36, nRef.current || 12));
      const cols = Math.min(6, Math.ceil(Math.sqrt(vis * 1.4)));
      const rows = Math.ceil(vis / cols);
      const pw = Math.min(34, 210 / cols);
      const pd = Math.min(26, 128 / Math.max(rows, 1));
      const startX = -((cols - 1) * (pw + 6)) / 2;
      const startZ = -((rows - 1) * (pd + 8)) / 2;

      const bright = 0.28 + Math.sin(angle) * 0.42;
      let drawn = 0;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (drawn >= vis) break;
          drawn++;
          const x = startX + c * (pw + 6);
          const z = startZ + r * (pd + 8);
          const q: Vec3[] = [
            [x - pw / 2, -16, z - pd / 2],
            [x + pw / 2, -16, z - pd / 2],
            [x + pw / 2, -7, z + pd / 2],
            [x - pw / 2, -7, z + pd / 2],
          ];
          const pp = q.map((v) => proj3D(v, rotY, rotX, cx, cy, sc));
          ctx.beginPath();
          ctx.moveTo(pp[0].x, pp[0].y);
          pp.slice(1).forEach((pt) => ctx.lineTo(pt.x, pt.y));
          ctx.closePath();
          ctx.fillStyle = `rgba(37, 99, 235, ${bright.toFixed(2)})`;
          ctx.fill();
          ctx.strokeStyle = "rgba(147,197,253,0.85)";
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }

      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <div className="rounded-2xl bg-[#090F1E] p-5 text-white">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-medium text-sky-400">
            {isEn ? "Interactive 3D Rooftop Preview" : "Pratinjau 3D Susunan Panel Atap"}
          </p>
          <p className="text-xs text-white/60">
            {nPanel} modul · {kwpActual.toFixed(1)} kWp ·{" "}
            <strong className="text-emerald-400">{dayaSeketika.toFixed(1)} kW</strong>{" "}
            {isEn ? `at ${jam}:00` : `pada pukul ${String(jam).padStart(2, "0")}.00 WIB`}
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-white/75">
          <label htmlFor="slider-jam">{isEn ? "Sun time" : "Matahari"}</label>
          <input
            id="slider-jam"
            type="range"
            min={7}
            max={17}
            step={1}
            value={jam}
            onChange={(e) => setJam(Number(e.target.value))}
            className="w-24 accent-amber-400"
          />
          <span className="w-10 text-right tabular-nums">{String(jam).padStart(2, "0")}.00</span>
        </div>
      </div>

      <canvas
        ref={canvasRef}
        className="mt-2 h-[220px] w-full"
        aria-label="Visualisasi 3D Susunan Panel Surya"
      />
    </div>
  );
}
