"use client";

import { useEffect, useRef, useState } from "react";

/**
 * 1) HeroArcCanvas — Efek percikan & busur listrik tegangan tinggi di atas foto gardu induk.
 * Otomatis berhenti saat di luar layar (IntersectionObserver) untuk efisiensi baterai.
 */
export function HeroArcCanvas() {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let visible = true;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      const parent = cv.parentElement;
      if (!parent) return;
      const w = parent.offsetWidth || 1200;
      const h = parent.offsetHeight || 720;
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const ro = new ResizeObserver(resize);
    if (cv.parentElement) ro.observe(cv.parentElement);

    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 },
    );
    io.observe(cv);

    type Pt = { x: number; y: number };
    const makeBolt = (sx: number, sy: number, ex: number, ey: number, d: number, segs: number): Pt[] => {
      if (d <= 0 || segs <= 1) return [{ x: sx, y: sy }, { x: ex, y: ey }];
      const mx = (sx + ex) / 2 + (Math.random() - 0.5) * (Math.abs(ex - sx) + Math.abs(ey - sy)) * 0.36;
      const my = (sy + ey) / 2 + (Math.random() - 0.5) * (Math.abs(ey - sy) + 34) * 0.36;
      return [
        ...makeBolt(sx, sy, mx, my, d - 1, Math.floor(segs / 2)),
        ...makeBolt(mx, my, ex, ey, d - 1, Math.floor(segs / 2)).slice(1),
      ];
    };

    interface BoltObj {
      on: boolean;
      cd: number;
      timer: number;
      life: number;
      maxLife: number;
      sx: number;
      sy: number;
      ex: number;
      ey: number;
      pts: Pt[];
      branches: { pts: Pt[]; fade: number }[];
      col: [number, number, number];
    }

    const resetBolt = (b: BoltObj) => {
      const W = cv.width / dpr;
      const H = cv.height / dpr;
      b.on = false;
      b.cd = 80 + Math.floor(Math.random() * 140);
      b.timer = 0;
      b.life = 0;
      b.maxLife = 0.85 + Math.random() * 0.15;
      b.sx = W * (0.3 + Math.random() * 0.62);
      b.sy = -8;
      b.ex = b.sx + (Math.random() - 0.5) * 300;
      b.ey = H * (0.22 + Math.random() * 0.48);
      b.pts = makeBolt(b.sx, b.sy, b.ex, b.ey, 5, 12);
      b.branches = [];
      for (let i = 2; i < b.pts.length - 2; i++) {
        if (Math.random() < 0.28) {
          b.branches.push({
            pts: makeBolt(
              b.pts[i].x,
              b.pts[i].y,
              b.pts[i].x + (Math.random() - 0.3) * 150,
              b.pts[i].y + Math.random() * 100,
              3,
              6,
            ),
            fade: 0.45 + Math.random() * 0.4,
          });
        }
      }
      b.col = Math.random() > 0.3 ? [170, 215, 255] : [255, 215, 110];
    };

    const bolts: BoltObj[] = Array.from({ length: 4 }, (_, i) => {
      const b: BoltObj = {
        on: false,
        cd: 100,
        timer: i * 42,
        life: 0,
        maxLife: 1,
        sx: 0,
        sy: 0,
        ex: 0,
        ey: 0,
        pts: [],
        branches: [],
        col: [170, 215, 255],
      };
      resetBolt(b);
      b.timer = i * 42;
      return b;
    });

    const sparks = Array.from({ length: 42 }, () => ({
      x: Math.random() * (cv.width / dpr),
      y: Math.random() * (cv.height / dpr),
      vx: (Math.random() - 0.5) * 0.32,
      vy: -0.18 - Math.random() * 0.42,
      life: Math.random(),
      decay: 0.002 + Math.random() * 0.0025,
      r: 0.6 + Math.random() * 1.1,
      gold: Math.random() > 0.55,
    }));

    const drawLine = (pts: Pt[], alpha: number, w: number, blur: number, col: [number, number, number]) => {
      if (pts.length < 2) return;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = `rgba(${col[0]},${col[1]},${col[2]},1)`;
      ctx.lineWidth = w;
      ctx.shadowBlur = blur;
      ctx.shadowColor = `rgba(${col[0]},${col[1]},${col[2]},0.9)`;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.stroke();
      ctx.restore();
    };

    const tick = () => {
      rafId = requestAnimationFrame(tick);
      if (!visible) return;
      const W = cv.width / dpr;
      const H = cv.height / dpr;
      ctx.clearRect(0, 0, W, H);

      for (const s of sparks) {
        s.x += s.vx;
        s.y += s.vy;
        s.life -= s.decay;
        if (s.life <= 0 || s.y < 0) {
          s.x = Math.random() * W;
          s.y = H * (0.2 + Math.random() * 0.8);
          s.life = 0.8 + Math.random() * 0.2;
        }
        ctx.save();
        ctx.globalAlpha = s.life * 0.35;
        ctx.fillStyle = s.gold ? "#fbbf24" : "#93c5fd";
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      for (const b of bolts) {
        b.timer++;
        if (!b.on && b.timer >= b.cd) {
          b.on = true;
          b.life = b.maxLife;
          b.pts = makeBolt(b.sx, b.sy, b.ex, b.ey, 5, 12);
        }
        if (b.on) {
          b.life -= 0.05;
          if (b.life <= 0) {
            resetBolt(b);
            continue;
          }
          const f = b.life;
          drawLine(b.pts, f * 0.07, 18, 36, b.col);
          drawLine(b.pts, f * 0.22, 6, 18, b.col);
          drawLine(b.pts, f * 0.9, 1.5, 8, [235, 248, 255]);
          for (const br of b.branches) {
            drawLine(br.pts, f * br.fade * 0.5, 3, 12, b.col);
            drawLine(br.pts, f * br.fade, 0.9, 4, [235, 248, 255]);
          }
        }
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[1] h-full w-full"
    />
  );
}

const RELAY_TESTS = [
  { name: "OVERCURRENT", fn: "50/51", I: "2.50A", t: "350ms", col: "#38bdf8" },
  { name: "EARTH FAULT", fn: "50N/51N", I: "0.50A", t: "200ms", col: "#a78bfa" },
  { name: "DIFF PROT.", fn: "87T", I: "0.30A", t: "0ms", col: "#fb923c" },
  { name: "DISTANCE Z1", fn: "21", I: "5.00A", t: "80ms", col: "#4ade80" },
] as const;

/**
 * 2) RelayTestingCanvas — Simulasi live pengujian proteksi:
 * Omicron CMC 356 → Relay Proteksi (50/51, 50N/51N, 87T, 21) → Trip Coil DC 110V → Circuit Breaker.
 */
export function RelayTestingCanvas() {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const [selectedTest, setSelectedTest] = useState<number | null>(null);
  const selectedRef = useRef<number | null>(null);
  selectedRef.current = selectedTest;

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let visible = true;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      const parent = cv.parentElement;
      const w = parent ? parent.clientWidth : 540;
      const h = 320;
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      cv.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    if (cv.parentElement) ro.observe(cv.parentElement);

    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 },
    );
    io.observe(cv);

    const PD = [70, 100, 60, 48, 78, 76, 46];
    let phase = 0;
    let pt = 0;
    let cycle = 0;
    let frame = 0;
    let wOff = 0;
    let flash = 0;
    let pFlash = 0;

    interface Particle {
      x: number;
      y: number;
      tx: number;
      ty: number;
      c: string;
      t: number;
      s: number;
      r: number;
    }
    interface Spark {
      x: number;
      y: number;
      vx: number;
      vy: number;
      l: number;
      c: string;
      r: number;
    }

    const injParts: Particle[] = [];
    const trSparks: Spark[] = [];

    const bx = (x: number, y: number, w: number, h: number, fill: string, stroke: string, glow: number) => {
      ctx.save();
      ctx.shadowBlur = glow;
      ctx.shadowColor = stroke;
      ctx.fillStyle = fill;
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(x - w / 2, y - h / 2, w, h, 6);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };

    const lb = (s: string, x: number, y: number, sz: number, c: string, bold = false) => {
      ctx.save();
      ctx.fillStyle = c;
      ctx.font = `${bold ? "700 " : ""}${sz}px "Barlow Condensed", system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(s, x, y);
      ctx.restore();
    };

    const wr = (x1: number, y1: number, x2: number, y2: number, c: string, off: number | null, glow: number) => {
      ctx.save();
      ctx.strokeStyle = c;
      ctx.lineWidth = 2;
      ctx.shadowBlur = glow;
      ctx.shadowColor = c;
      if (off !== null) {
        ctx.setLineDash([6, 6]);
        ctx.lineDashOffset = -off;
      }
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    };

    const led = (x: number, y: number, c: string, on: boolean) => {
      ctx.save();
      if (on) {
        ctx.shadowBlur = 12;
        ctx.shadowColor = c;
      }
      ctx.fillStyle = on ? c : "rgba(255,255,255,.12)";
      ctx.beginPath();
      ctx.arc(x, y, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const wave = (
      x: number,
      y: number,
      w: number,
      h: number,
      freq: number,
      amp: number,
      c: string,
      off: number,
      lbl: string,
      flat: boolean,
    ) => {
      ctx.save();
      ctx.fillStyle = "rgba(0,0,0,.42)";
      ctx.strokeStyle = "rgba(255,255,255,.08)";
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 4);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = "rgba(255,255,255,.07)";
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.moveTo(x + 2, y + h / 2);
      ctx.lineTo(x + w - 2, y + h / 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.strokeStyle = c;
      ctx.lineWidth = 1.5;
      ctx.shadowBlur = 6;
      ctx.shadowColor = c;
      for (let px = 0; px <= w - 4; px += 2) {
        const py = flat ? y + h / 2 : y + h / 2 - Math.sin((px / (w - 4)) * Math.PI * freq + off) * amp * (h * 0.36);
        if (px === 0) ctx.moveTo(x + 2 + px, py);
        else ctx.lineTo(x + 2 + px, py);
      }
      ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,.5)";
      ctx.font = '700 9px "Barlow Condensed", sans-serif';
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText(lbl, x + 6, y + 4);
      ctx.restore();
    };

    const draw = () => {
      rafId = requestAnimationFrame(draw);
      if (!visible) return;
      const W = cv.width / dpr;
      const H = cv.height / dpr;
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = "#030916";
      ctx.fillRect(0, 0, W, H);

      ctx.fillStyle = "rgba(255,255,255,.025)";
      for (let gx = 20; gx < W; gx += 28) {
        for (let gy = 18; gy < H; gy += 28) {
          ctx.beginPath();
          ctx.arc(gx, gy, 0.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      const activeIdx = selectedRef.current !== null ? selectedRef.current : cycle;
      const test = RELAY_TESTS[activeIdx];
      const inj = phase >= 1 && phase <= 3;
      const pick = phase >= 2;
      const trip = phase >= 3;
      const open = phase >= 4;
      const pass = phase === 5;

      const Y = H * 0.5;
      const boxScale = Math.min(1, W / 460);
      const C = { x: W * 0.12, y: Y, w: 88 * boxScale, h: 56 };
      const R = { x: W * 0.37, y: Y, w: 86 * boxScale, h: 54 };
      const T = { x: W * 0.63, y: Y, w: 78 * boxScale, h: 48 };
      const B = { x: W * 0.88, y: Y, w: 74 * boxScale, h: 54 };

      const ww = (W - 24) / 3;
      const wh = H * 0.2;
      const wy = 8;
      wave(8, wy, ww - 4, wh, 4, inj ? 1 : 0, "rgba(56,189,248,.92)", wOff, "Ia (Phase A)", !inj);
      wave(8 + ww, wy, ww - 4, wh, 4, inj ? 0.9 : 0, "rgba(167,139,250,.92)", wOff + 2.1, "Ib (Phase B)", !inj);
      wave(8 + ww * 2, wy, ww - 4, wh, 4, inj ? 0.85 : 0, "rgba(251,146,60,.92)", wOff + 4.2, "Ic (Phase C)", !inj);

      wr(C.x + C.w / 2, C.y, R.x - R.w / 2, R.y, inj ? "rgba(56,189,248,.95)" : "rgba(56,189,248,.16)", inj ? -frame * 0.35 : null, inj ? 12 : 0);
      wr(R.x + R.w / 2, R.y, T.x - T.w / 2, T.y, trip ? "rgba(251,100,60,1)" : pick ? "rgba(250,204,21,.75)" : "rgba(255,255,255,.12)", trip ? -frame * 0.45 : null, trip ? 14 : pick ? 6 : 0);
      wr(T.x + T.w / 2, T.y, B.x - B.w / 2, B.y, open ? "rgba(251,100,60,1)" : "rgba(255,255,255,.12)", open ? -frame * 0.4 : null, open ? 14 : 0);

      bx(C.x, C.y, C.w, C.h, inj ? "rgba(120,20,30,.88)" : "rgba(70,10,18,.82)", inj ? "#f87171" : "rgba(150,30,40,.55)", inj ? 24 : 6);
      lb("CMC 356", C.x, C.y - 12, 10.5, "#fff", true);
      lb("OMICRON", C.x, C.y, 8.5, "rgba(255,255,255,.65)");
      lb("INJECTOR", C.x, C.y + 12, 8, "rgba(251,146,60,.95)");
      led(C.x + C.w / 2 - 7, C.y - C.h / 2 + 8, "#f87171", inj);

      const rb = trip ? "#f87171" : pick ? "#fbbf24" : "rgba(37,99,235,.55)";
      bx(R.x, R.y, R.w, R.h, pick ? "rgba(100,48,5,.82)" : "rgba(11,45,107,.88)", rb, pick ? 26 : 6);
      lb("RELAY PROT.", R.x, R.y - 12, 9.5, "#fff", true);
      lb(test.fn, R.x, R.y + 1, 10, "#fbbf24", true);
      lb("IEC 60255", R.x, R.y + 13, 8, "rgba(255,255,255,.5)");
      led(R.x + R.w / 2 - 7, R.y - R.h / 2 + 8, trip ? "#f87171" : "#fbbf24", pick);

      bx(T.x, T.y, T.w, T.h, trip ? "rgba(140,30,10,.88)" : "rgba(8,20,52,.88)", trip ? "#f87171" : "rgba(70,90,150,.55)", trip ? 24 : 4);
      lb("TRIP COIL", T.x, T.y - 7, 9.5, "#fff", true);
      lb("DC 110V", T.x, T.y + 8, 8.5, "rgba(255,255,255,.55)");
      led(T.x + T.w / 2 - 7, T.y - T.h / 2 + 8, "#f87171", trip);

      bx(B.x, B.y, B.w, B.h, open ? "rgba(35,16,4,.92)" : "rgba(11,45,107,.88)", open ? "#fbbf24" : "rgba(37,99,235,.55)", open ? 20 : 4);
      lb("CB 150kV", B.x, B.y - 15, 9.5, "#fff", true);
      if (open) {
        ctx.save();
        ctx.strokeStyle = "#fbbf24";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(B.x - 13, B.y - 2);
        ctx.lineTo(B.x - 4, B.y - 2);
        ctx.moveTo(B.x + 4, B.y - 2);
        ctx.lineTo(B.x + 13, B.y - 2);
        ctx.stroke();
        ctx.restore();
        lb("OPEN", B.x, B.y + 12, 9.5, "#fbbf24", true);
      } else {
        ctx.save();
        ctx.strokeStyle = "rgba(56,189,248,.8)";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(B.x - 13, B.y - 2);
        ctx.lineTo(B.x + 13, B.y - 2);
        ctx.stroke();
        ctx.restore();
        lb("CLOSED", B.x, B.y + 12, 9.5, "#4ade80", true);
      }
      led(B.x + B.w / 2 - 7, B.y - B.h / 2 + 8, "#fbbf24", open);

      // Telemetry panel
      const PX = 8;
      const PY = H - 82;
      const PW = W - 16;
      const PH = 74;
      ctx.save();
      ctx.fillStyle = "rgba(0,0,0,.48)";
      ctx.strokeStyle = "rgba(255,255,255,.08)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(PX, PY, PW, PH, 6);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.fillStyle = "rgba(255,255,255,.4)";
      ctx.font = '700 8px "Barlow Condensed", sans-serif';
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText("TEST SEQUENCE", PX + 10, PY + 8);
      ctx.fillStyle = test.col;
      ctx.font = '700 12px "Barlow Condensed", sans-serif';
      ctx.fillText(test.name, PX + 10, PY + 19);
      ctx.restore();

      lb("I-SET", PX + PW * 0.36, PY + 13, 8.5, "rgba(255,255,255,.4)");
      lb(test.I, PX + PW * 0.36, PY + 26, 11, "#fb923c", true);
      lb("t-OP", PX + PW * 0.52, PY + 13, 8.5, "rgba(255,255,255,.4)");
      lb(test.t, PX + PW * 0.52, PY + 26, 11, "#facc15", true);
      lb("ANSI FN", PX + PW * 0.67, PY + 13, 8.5, "rgba(255,255,255,.4)");
      lb(test.fn, PX + PW * 0.67, PY + 26, 11, "#c4b5fd", true);

      const PHL = ["READY", "INJECTING", "PICKUP", "TRIP SIGNAL", "CB OPENED", "✓ PASS", "RESETTING"];
      const PHC = ["#94a3b8", "#38bdf8", "#facc15", "#fb923c", "#f87171", "#4ade80", "#94a3b8"];
      ctx.save();
      ctx.fillStyle = PHC[phase];
      if (pass) {
        ctx.shadowBlur = 10;
        ctx.shadowColor = "#4ade80";
      }
      ctx.font = '700 11px "Barlow Condensed", sans-serif';
      ctx.textAlign = "right";
      ctx.textBaseline = "top";
      ctx.fillText(PHL[phase], PX + PW - 10, PY + 10);
      ctx.restore();

      const tpct = phase === 1 || phase === 2 ? pt / (PD[1] + PD[2]) : phase >= 3 ? 1 : 0;
      ctx.save();
      ctx.fillStyle = "rgba(0,0,0,.45)";
      ctx.strokeStyle = "rgba(255,255,255,.1)";
      ctx.beginPath();
      ctx.roundRect(PX + 10, PY + 49, PW - 20, 10, 3);
      ctx.fill();
      ctx.stroke();
      if (tpct > 0) {
        ctx.fillStyle = pass ? "#4ade80" : "#facc15";
        ctx.beginPath();
        ctx.roundRect(PX + 11, PY + 50, (PW - 22) * Math.min(tpct, 1), 8, 2);
        ctx.fill();
      }
      ctx.restore();

      if (flash > 0) {
        ctx.fillStyle = `rgba(251,100,60,${flash * 0.12})`;
        ctx.fillRect(0, 0, W, H);
        flash -= 0.045;
      }
      if (pFlash > 0) {
        ctx.fillStyle = `rgba(74,222,128,${pFlash * 0.12})`;
        ctx.fillRect(0, 0, W, H);
        pFlash -= 0.038;
      }

      for (let i = injParts.length - 1; i >= 0; i--) {
        const p = injParts[i];
        p.t += p.s;
        if (p.t > 1) {
          injParts.splice(i, 1);
          continue;
        }
        const x = p.x + (p.tx - p.x) * p.t;
        const y = p.y + (p.ty - p.y) * p.t;
        ctx.save();
        ctx.globalAlpha = (1 - p.t) * 0.9;
        ctx.fillStyle = p.c;
        ctx.beginPath();
        ctx.arc(x, y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      for (let i = trSparks.length - 1; i >= 0; i--) {
        const s = trSparks[i];
        s.x += s.vx;
        s.y += s.vy;
        s.vy += 0.1;
        s.l -= 0.032;
        if (s.l <= 0) {
          trSparks.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = s.l;
        ctx.fillStyle = s.c;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      if (inj && frame % 5 === 0)
        injParts.push({ x: C.x + C.w / 2, y: C.y, tx: R.x - R.w / 2, ty: R.y, c: "#38bdf8", t: 0, s: 0.022, r: 2.5 });
      if (trip && frame % 6 === 0)
        injParts.push({ x: R.x + R.w / 2, y: R.y, tx: T.x - T.w / 2, ty: T.y, c: "#fb923c", t: 0, s: 0.025, r: 2.5 });
      if (open && frame % 6 === 0)
        injParts.push({ x: T.x + T.w / 2, y: T.y, tx: B.x - B.w / 2, ty: B.y, c: "#fbbf24", t: 0, s: 0.025, r: 2.5 });

      pt++;
      if (pt >= PD[phase]) {
        pt = 0;
        phase = (phase + 1) % 7;
        if (phase === 0) {
          cycle = (cycle + 1) % RELAY_TESTS.length;
          flash = 0;
        }
        if (phase === 3) {
          flash = 1;
          for (let k = 0; k < 20; k++) {
            const a = Math.random() * Math.PI * 2;
            const sp = 1.8 + Math.random() * 3;
            trSparks.push({
              x: T.x,
              y: T.y,
              vx: Math.cos(a) * sp,
              vy: Math.sin(a) * sp,
              l: 1,
              c: Math.random() > 0.5 ? "#fbbf24" : "#f87171",
              r: 1.5 + Math.random() * 2,
            });
          }
        }
        if (phase === 5) pFlash = 1;
      }

      wOff += 0.09;
      frame++;
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  return (
    <div className="space-y-2.5">
      <div className="overflow-hidden rounded-lg border border-white/15 bg-[#030916] shadow-2xl">
        <canvas ref={ref} className="block w-full" aria-label="Simulasi Pengujian Relay Proteksi Omicron CMC 356" />
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => setSelectedTest(null)}
          className={`rounded px-2.5 py-1 text-[11px] font-bold tracking-wider uppercase transition ${
            selectedTest === null
              ? "bg-[#C0152A] text-white"
              : "border border-white/15 bg-white/5 text-white/65 hover:text-white"
          }`}
        >
          Auto Cycle
        </button>
        {RELAY_TESTS.map((t, i) => (
          <button
            key={t.fn}
            type="button"
            onClick={() => setSelectedTest(i)}
            className={`rounded px-2.5 py-1 text-[11px] font-bold tracking-wider transition ${
              selectedTest === i
                ? "bg-white text-[#0B2D6B]"
                : "border border-white/15 bg-white/5 text-white/65 hover:text-white"
            }`}
          >
            {t.fn} · {t.name}
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * 3) FloatingSolarCanvas — Simulasi visual PLTS Terapung Cirata 145 MWac.
 */
export function FloatingSolarCanvas() {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let visible = true;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      const parent = cv.parentElement;
      const w = parent ? parent.clientWidth : 560;
      const h = 380;
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      cv.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    if (cv.parentElement) ro.observe(cv.parentElement);

    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 },
    );
    io.observe(cv);

    const pts = Array.from({ length: 48 }, () => ({
      x: 240 + (Math.random() - 0.5) * 320,
      y: 110 + Math.random() * 90,
      vy: 0.45 + Math.random() * 1.0,
      vx: (Math.random() - 0.5) * 0.45,
      l: Math.random(),
      d: 0.007 + Math.random() * 0.008,
      r: 1 + Math.random() * 2,
      gold: Math.random() > 0.5,
    }));

    let t = 0;
    const drawPanel = (x: number, y: number, w: number, h: number, glow: number) => {
      ctx.save();
      ctx.shadowBlur = glow * 9;
      ctx.shadowColor = "rgba(0,201,167,.5)";
      ctx.fillStyle = `rgba(0,26,55,${0.7 + glow * 0.12})`;
      ctx.strokeStyle = `rgba(0,201,167,${0.3 + glow * 0.48})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 3);
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = `rgba(0,201,167,${0.1 + glow * 0.1})`;
      ctx.lineWidth = 0.7;
      for (const frac of [1 / 3, 2 / 3]) {
        ctx.beginPath();
        ctx.moveTo(x + w * frac, y);
        ctx.lineTo(x + w * frac, y + h);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x, y + h * frac);
        ctx.lineTo(x + w, y + h * frac);
        ctx.stroke();
      }
      ctx.restore();
    };

    const draw = () => {
      rafId = requestAnimationFrame(draw);
      if (!visible) return;
      const W = cv.width / dpr;
      const H = cv.height / dpr;
      ctx.clearRect(0, 0, W, H);

      const sky = ctx.createLinearGradient(0, 0, 0, H * 0.52);
      sky.addColorStop(0, "#060e1a");
      sky.addColorStop(1, "#0b2236");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H * 0.52);

      const wat = ctx.createLinearGradient(0, H * 0.52, 0, H);
      wat.addColorStop(0, "#0a2132");
      wat.addColorStop(1, "#061221");
      ctx.fillStyle = wat;
      ctx.fillRect(0, H * 0.52, W, H * 0.48);

      ctx.save();
      ctx.strokeStyle = "rgba(0,180,230,.1)";
      ctx.lineWidth = 1;
      for (let i = 0; i < 7; i++) {
        const ry = H * 0.54 + i * 17 + Math.sin(t * 0.015 + i * 0.9) * 4.5;
        ctx.beginPath();
        ctx.moveTo(0, ry);
        ctx.lineTo(W, ry);
        ctx.stroke();
      }
      ctx.restore();

      const sx = W * 0.82;
      const sy = H * 0.13;
      const r = 24;
      const pulse = 1 + 0.055 * Math.sin(t * 0.025);
      const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, r * 4.5 * pulse);
      sg.addColorStop(0, "rgba(240,165,0,.24)");
      sg.addColorStop(1, "rgba(240,165,0,0)");
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(sx, sy, r * 4.5 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.strokeStyle = "rgba(240,165,0,.28)";
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + t * 0.008;
        ctx.beginPath();
        ctx.moveTo(sx + Math.cos(a) * (r + 5) * pulse, sy + Math.sin(a) * (r + 5) * pulse);
        ctx.lineTo(sx + Math.cos(a) * (r + 18) * pulse, sy + Math.sin(a) * (r + 18) * pulse);
        ctx.stroke();
      }
      ctx.restore();

      ctx.fillStyle = "#F0A500";
      ctx.beginPath();
      ctx.arc(sx, sy, r * pulse, 0, Math.PI * 2);
      ctx.fill();

      const COLS = 6;
      const ROWS = 3;
      const PW = Math.min(56, Math.max(36, (W - 96) / COLS));
      const PH = 34;
      const GX = 8;
      const GY = 8;
      const totalW = COLS * (PW + GX) - GX;
      const startX = (W - totalW) / 2;
      const startY = H * 0.27;

      ctx.save();
      ctx.globalAlpha = 0.12;
      ctx.transform(1, 0, 0, -1, 0, H * 0.54 * 2);
      for (let r2 = 0; r2 < ROWS; r2++) {
        for (let c = 0; c < COLS; c++) {
          drawPanel(startX + c * (PW + GX), startY + r2 * (PH + GY), PW, PH, 0.4 + 0.6 * Math.sin(t * 0.025 + (r2 + c) * 0.55));
        }
      }
      ctx.restore();

      for (let r2 = 0; r2 < ROWS; r2++) {
        for (let c = 0; c < COLS; c++) {
          drawPanel(startX + c * (PW + GX), startY + r2 * (PH + GY), PW, PH, 0.38 + 0.62 * Math.sin(t * 0.025 + (r2 + c) * 0.55));
        }
      }

      ctx.save();
      ctx.strokeStyle = "rgba(240,165,0,.3)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 8]);
      ctx.lineDashOffset = -t * 0.06;
      ctx.beginPath();
      ctx.moveTo(sx, sy + r * pulse);
      ctx.lineTo(W / 2, startY);
      ctx.stroke();
      ctx.restore();

      const midX = W / 2;
      const fromY = startY + ROWS * (PH + GY) + 2;
      const toY = H * 0.82;
      ctx.save();
      ctx.strokeStyle = "rgba(0,201,167,.48)";
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 8]);
      ctx.lineDashOffset = -t * 0.08;
      ctx.beginPath();
      ctx.moveTo(midX, fromY);
      ctx.lineTo(midX, toY);
      ctx.stroke();
      ctx.restore();

      const BW = 186;
      const BH = 46;
      const BX = midX - BW / 2;
      const BY = toY;
      ctx.save();
      ctx.shadowBlur = 14;
      ctx.shadowColor = "rgba(0,201,167,.28)";
      ctx.fillStyle = "rgba(3,16,36,.94)";
      ctx.strokeStyle = "rgba(0,201,167,.52)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(BX, BY, BW, BH, 6);
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#fff";
      ctx.font = '700 11px "Barlow Condensed", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText("GRID-TIE INVERTER", midX, BY + 17);
      ctx.fillStyle = "rgba(0,201,167,.85)";
      ctx.font = '600 10px "Barlow", sans-serif';
      ctx.fillText("OUTPUT: 20 kV AC  |  145 MWac", midX, BY + 33);
      ctx.restore();

      const mwh = (118 + Math.sin(t * 0.01) * 14 + Math.min(t * 0.015, 13)).toFixed(1);
      ctx.save();
      ctx.fillStyle = "rgba(0,0,0,.68)";
      ctx.strokeStyle = "rgba(240,165,0,.38)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(W - 126, H - 52, 118, 42, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fbbf24";
      ctx.font = '700 13px "Barlow Condensed", sans-serif';
      ctx.textAlign = "left";
      ctx.fillText(`⚡ ${mwh} MWh`, W - 116, H - 32);
      ctx.fillStyle = "rgba(240,165,0,.55)";
      ctx.font = '600 8.5px "Barlow", sans-serif';
      ctx.fillText("ENERGY GENERATED", W - 116, H - 17);
      ctx.restore();

      for (const p of pts) {
        p.x += p.vx;
        p.y += p.vy;
        p.l -= p.d;
        if (p.l <= 0) {
          p.x = W * 0.5 + (Math.random() - 0.5) * Math.min(320, W * 0.6);
          p.y = H * 0.28 + Math.random() * 80;
          p.l = 1;
        }
        ctx.save();
        ctx.globalAlpha = p.l * 0.65;
        ctx.fillStyle = p.gold ? "#F0A500" : "#00C9A7";
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      t++;
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  return (
    <div className="overflow-hidden rounded-lg border border-white/15 bg-[#060e1a] shadow-2xl">
      <canvas ref={ref} className="block w-full" aria-label="Simulasi PLTS Terapung Cirata 145 MWac" />
    </div>
  );
}
