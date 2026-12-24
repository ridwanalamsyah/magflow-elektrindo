"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { kecilkanFoto } from "@/lib/kecilkan-foto";
import { kirimMutasiDb } from "@/lib/db-mutasi";

interface Tindakan {
  aksi: string;
  payload: Record<string, unknown>;
  judul: string;
  rincian: { label: string; nilai: string }[];
  peka: boolean;
  halaman: string;
  lanjut?: boolean;
  status?: "jalan" | "berhasil" | "gagal" | "batal";
  hasil?: string;
}
interface Lampiran {
  nama: string;
  mime: string;
  /** Base64. Kosong setelah halaman dimuat ulang: isinya tidak disimpan di peramban. */
  data: string;
}
type Pesan = {
  role: "user" | "assistant";
  content: string;
  tindakan?: Tindakan[];
  lampiran?: Lampiran[];
  tautan?: { href: string; label: string }[];
  /** Laporan hasil tindakan untuk asisten; tidak ditampilkan karena kartunya sudah menunjukkan hasilnya. */
  laporan?: boolean;
};

/** Kartu rencana tindakan. Isinya disusun server dari data yang benar-benar akan disimpan. */
function KartuTindakan({ t, kunci, jalankan, batal }: { t: Tindakan; kunci: boolean; jalankan: () => void; batal: () => void }) {
  return (
    <div className="mt-2.5 rounded-xl border border-garis bg-kartu px-3.5 py-3 text-label">
      <p className="font-semibold text-teks">{t.judul}</p>
      <dl className="mt-2 space-y-1.5">
        {t.rincian.map((r, i) => (
          <div key={i} className="grid grid-cols-[104px_1fr] gap-2">
            <dt className="text-samar">{r.label}</dt>
            <dd className="min-w-0 break-words whitespace-pre-wrap text-teks">{r.nilai}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-3" aria-live="polite">
        {t.status === "berhasil" ? (
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 font-medium text-baik">
            Berhasil dijalankan
            <Link prefetch={false} href={t.halaman} className="font-medium text-aksen hover:underline">
              Lihat hasilnya
            </Link>
          </p>
        ) : t.status === "batal" ? (
          <p className="text-samar">Tidak dijalankan</p>
        ) : (
          <>
            {t.status === "gagal" && <p className="mb-2 text-bahaya">{t.hasil}</p>}
            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={kunci} onClick={jalankan} className={`tombol !min-h-9 !px-3.5 text-label ${t.peka ? "border border-bahaya/30 bg-kartu text-bahaya hover:bg-lembut-bahaya" : "tombol-utama"}`}>
                {t.status === "jalan" ? "Menjalankan…" : t.status === "gagal" ? "Coba lagi" : "Jalankan"}
              </button>
              <button type="button" disabled={kunci} onClick={batal} className="tombol tombol-kedua !min-h-9 !px-3.5 text-label">
                Jangan
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

const KATA_STATUS = { berhasil: "berhasil", gagal: "gagal", batal: "dibatalkan pengguna", jalan: "belum dijalankan" } as const;
/** Isi pesan untuk server, termasuk tindakan yang pernah disiapkan dan nasibnya. */
function keTeks(p: Pesan): string {
  const t = (p.tindakan ?? []).map((x) => `[Tindakan disiapkan: ${x.aksi} ${JSON.stringify(x.payload).slice(0, 900)} · ${x.status ? KATA_STATUS[x.status] : "belum dijalankan"}]`);
  return [p.content, ...t].join("\n").slice(0, 6000);
}

/** Tampilkan teks jawaban: paragraf, daftar berpoin, dan **tebal** sederhana (tanpa HTML mentah). */
function Teks({ isi }: { isi: string }) {
  const tebal = (baris: string) =>
    baris.split(/(\*\*[^*]+\*\*)/g).map((b, i) => (b.startsWith("**") && b.endsWith("**") ? <strong key={i}>{b.slice(2, -2)}</strong> : b));
  const blok = isi.split(/\n{2,}/);
  return (
    <div className="space-y-2.5">
      {blok.map((b, i) => {
        const baris = b.split("\n");
        if (baris.every((x) => /^\s*([-*•]|\d+\.)\s+/.test(x)))
          return (
            <ul key={i} className="list-disc space-y-1 pl-5">
              {baris.map((x, j) => (
                <li key={j}>{tebal(x.replace(/^\s*([-*•]|\d+\.)\s+/, ""))}</li>
              ))}
            </ul>
          );
        return (
          <p key={i} className="whitespace-pre-wrap">
            {tebal(b.replace(/^#+\s*/gm, ""))}
          </p>
        );
      })}
    </div>
  );
}

const MAKS_LAMPIRAN = 4;
const MAKS_BYTE = 4 * 1024 * 1024;
/** Foto dikecilkan dulu supaya cepat terkirim dan cepat dibaca. */
async function siapkanLampiran(f: File): Promise<Lampiran> {
  const b = await kecilkanFoto(f, 1400);
  if (!/^(image\/(jpeg|png|webp)|application\/pdf)$/.test(b.type)) throw new Error("Lampiran harus berupa foto JPG, PNG, atau PDF.");
  if (b.size > MAKS_BYTE) throw new Error(`${f.name} terlalu besar. Paling besar 4 MB.`);
  const url = await new Promise<string>((ok, gagal) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result));
    r.onerror = () => gagal(new Error("Lampiran tidak bisa dibaca."));
    r.readAsDataURL(b);
  });
  return { nama: f.name || "foto.jpg", mime: b.type, data: url.slice(url.indexOf(",") + 1) };
}

function DaftarLampiran({ isi, hapus }: { isi: Lampiran[]; hapus?: (i: number) => void }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {isi.map((l, i) => (
        <li key={i} className="relative">
          {l.data && l.mime !== "application/pdf" ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`data:${l.mime};base64,${l.data}`} alt={l.nama} className="size-16 rounded-lg border border-garis object-cover" />
          ) : (
            <span className="flex h-16 max-w-40 items-center rounded-lg border border-garis bg-latar px-3 text-[12px] text-teks-2">
              <span className="truncate">{l.nama}</span>
            </span>
          )}
          {hapus && (
            <button type="button" onClick={() => hapus(i)} aria-label={`Hapus lampiran ${l.nama}`} className="absolute -top-2 -right-2 grid size-6 place-items-center rounded-full border border-garis bg-kartu text-teks shadow-sm">
              <svg viewBox="0 0 24 24" className="size-3" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" aria-hidden>
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}

/** 20 pesan terakhir, selalu diawali pesan pengguna (syarat server). */
function riwayatTerakhir(p: Pesan[]) {
  let r = p.slice(-20);
  while (r.length > 1 && r[0].role !== "user") r = r.slice(1);
  // Lampiran ikut dikirim hanya dari dua pesan terakhir yang memilikinya, supaya percakapan panjang tidak melambat.
  const berisi = r.filter((m) => m.lampiran?.some((l) => l.data)).slice(-2);
  return r.map((m) => ({
    role: m.role,
    content: keTeks(m),
    ...(berisi.includes(m) ? { lampiran: m.lampiran!.filter((l) => l.data).map(({ mime, data }) => ({ mime, data })) } : {}),
  }));
}

const KUNCI_SIMPAN = "magflow-asisten";
const IKON = "M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8L12 3zM18.5 15l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9.9-2.1z";

/** Asisten AI kecil yang mengambang di pojok kanan bawah semua halaman Panel Kantor. */
export function AsistenMengambang({ nama, saran }: { nama: string; saran: string[] }) {
  const router = useRouter();
  const [buka, setBuka] = useState(false);
  const [pesan, setPesan] = useState<Pesan[]>([]);
  const [isian, setIsian] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState("");
  const [lampiran, setLampiran] = useState<Lampiran[]>([]);
  const berkasRef = useRef<HTMLInputElement>(null);
  const [langkah, setLangkah] = useState("");
  const [ditulis, setDitulis] = useState("");
  const [berjalan, setBerjalan] = useState(false);
  const [sembunyi, setSembunyi] = useState(false);
  const bawahRef = useRef<HTMLDivElement>(null);
  const isianRef = useRef<HTMLTextAreaElement>(null);

  // Di HP, tombol menyingkir saat halaman digulir ke bawah atau formulir sedang diisi agar tidak menutupi isi.
  useEffect(() => {
    let akhir = window.scrollY;
    const gulir = () => {
      const y = window.scrollY;
      if (Math.abs(y - akhir) < 12) return;
      setSembunyi(y > akhir && y > 80);
      akhir = y;
    };
    const fokus = (e: FocusEvent) => {
      if (e.target instanceof HTMLElement && e.target.matches("input:not([type=checkbox],[type=radio]),textarea,select") && !e.target.closest(".asisten-panel")) setSembunyi(true);
    };
    window.addEventListener("scroll", gulir, { passive: true });
    document.addEventListener("focusin", fokus);
    return () => {
      window.removeEventListener("scroll", gulir);
      document.removeEventListener("focusin", fokus);
    };
  }, []);

  // Percakapan bertahan selama tab terbuka (pindah halaman tidak menghapusnya).
  useEffect(() => {
    try {
      const s = sessionStorage.getItem(KUNCI_SIMPAN);
      if (!s) return;
      // Tindakan yang terputus saat halaman dimuat ulang tidak diketahui hasilnya, jadi tidak boleh langsung diulang.
      const lama = (JSON.parse(s) as Pesan[]).map((p) => ({
        ...p,
        tindakan: p.tindakan?.map((t) => (t.status === "jalan" ? { ...t, status: "gagal" as const, hasil: "Halaman dimuat ulang saat tindakan berjalan. Periksa dulu apakah datanya sudah tersimpan." } : t)),
      }));
      setPesan(lama);
    } catch {}
  }, []);
  useEffect(() => {
    try {
      sessionStorage.setItem(KUNCI_SIMPAN, JSON.stringify(pesan.slice(-30).map((p) => (p.lampiran ? { ...p, lampiran: p.lampiran.map((l) => ({ ...l, data: "" })) } : p))));
    } catch {}
  }, [pesan]);

  useEffect(() => {
    if (!buka) return;
    bawahRef.current?.scrollIntoView({ block: "end" });
    isianRef.current?.focus();
    const tutup = (e: KeyboardEvent) => e.key === "Escape" && setBuka(false);
    window.addEventListener("keydown", tutup);
    return () => window.removeEventListener("keydown", tutup);
  }, [buka]);

  useEffect(() => {
    bawahRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [pesan, sibuk]);
  useEffect(() => {
    if (ditulis) bawahRef.current?.scrollIntoView({ block: "end" });
  }, [ditulis]);

  async function tanya(baru: Pesan[], gagal: () => void) {
    setPesan(baru);
    setGalat("");
    setLangkah("");
    setDitulis("");
    setSibuk(true);
    try {
      const r = await fetch("/api/kantor/asisten", {
        method: "POST",
        headers: { "content-type": "application/json", accept: "application/x-ndjson" },
        body: JSON.stringify({ pesan: riwayatTerakhir(baru) }),
      });
      let d: { jawaban?: string; tindakan?: Tindakan[]; tautan?: Pesan["tautan"]; galat?: string } | null = null;
      const baca = r.body?.getReader();
      const urai = new TextDecoder();
      let sisa = "";
      for (let habis = !baca; !habis; ) {
        const x = await baca!.read();
        habis = x.done;
        sisa += x.done ? "\n" : urai.decode(x.value, { stream: true });
        const baris = sisa.split("\n");
        sisa = baris.pop()!;
        for (const b of baris) {
          if (!b.trim()) continue;
          const k = JSON.parse(b);
          if (k.langkah) {
            setLangkah(k.langkah);
            setDitulis("");
          } else if (k.teks) {
            setLangkah("");
            setDitulis(k.teks);
          } else d = k;
        }
      }
      if (!r.ok || !d?.jawaban) throw new Error(d?.galat ?? "Asisten AI tidak menjawab. Coba lagi.");
      setPesan([...baru, { role: "assistant", content: d.jawaban, tindakan: d.tindakan, tautan: d.tautan }]);
    } catch (e) {
      const jaringan = !(e instanceof Error) || e instanceof TypeError || e instanceof SyntaxError;
      setGalat(jaringan ? "Sambungan terputus. Coba lagi." : e.message);
      gagal();
    } finally {
      setSibuk(false);
    }
  }

  async function lampirkan(f: File[]) {
    if (!f.length) return;
    setGalat("");
    if (lampiran.length + f.length > MAKS_LAMPIRAN) setGalat(`Paling banyak ${MAKS_LAMPIRAN} lampiran sekali kirim.`);
    try {
      const baru = await Promise.all(f.slice(0, MAKS_LAMPIRAN - lampiran.length).map(siapkanLampiran));
      setLampiran((l) => [...l, ...baru].slice(0, MAKS_LAMPIRAN));
    } catch (e) {
      setGalat(e instanceof Error ? e.message : "Lampiran tidak bisa dibaca.");
    }
  }

  async function kirim(teks: string) {
    const t = teks.trim() || (lampiran.length ? "Baca lampiran ini, lalu siapkan tindakan yang cocok." : "");
    if (!t || sibuk || berjalan) return;
    const semula = pesan;
    const berkas = lampiran;
    setIsian("");
    setLampiran([]);
    await tanya([...pesan, { role: "user", content: t, ...(berkas.length ? { lampiran: berkas } : {}) }], () => {
      setPesan(semula);
      setIsian(teks);
      setLampiran(berkas);
    });
  }

  const ganti = (p: Pesan[], i: number, j: number, isi: Partial<Tindakan>) => p.map((m, a) => (a === i ? { ...m, tindakan: m.tindakan?.map((t, b) => (b === j ? { ...t, ...isi } : t)) } : m));

  /** Menjalankan tindakan yang disetujui satu per satu, lalu melaporkan hasilnya supaya asisten bisa melanjutkan. */
  async function jalankan(i: number, daftar: number[]) {
    if (sibuk || berjalan) return;
    setBerjalan(true);
    let kini = pesan;
    const catatan: string[] = [];
    let mulus = true;
    for (const j of daftar) {
      const t = kini[i].tindakan![j];
      setPesan((kini = ganti(kini, i, j, { status: "jalan", hasil: undefined })));
      const h = await kirimMutasiDb<{ id?: string; nomor?: string }>(t.aksi, t.payload, "asisten");
      setPesan((kini = ganti(kini, i, j, h.ok ? { status: "berhasil" } : { status: "gagal", hasil: h.galat ?? "Tindakan gagal. Coba lagi." })));
      catatan.push(h.ok ? `berhasil: ${t.judul}${h.data?.id ? `, id ${h.data.id}` : ""}${h.data?.nomor ? `, nomor ${h.data.nomor}` : ""}` : `gagal: ${t.judul}, ${h.galat ?? "tanpa keterangan"}`);
      mulus = h.ok;
      if (!h.ok) break;
    }
    setBerjalan(false);
    router.refresh();
    const sisa = kini[i].tindakan!.some((t) => !t.status);
    // Lanjut otomatis hanya bila tidak ada kartu lain yang menunggu keputusan pada pesan terakhir.
    if (sisa || i !== kini.length - 1) return;
    // Tidak ada langkah berikutnya: kartunya sudah menunjukkan berhasil, tidak perlu menunggu asisten lagi.
    if (mulus && kini[i].tindakan!.every((t) => t.lanjut === false)) return;
    await tanya([...kini, { role: "user", content: `[Hasil tindakan] ${catatan.join("; ")}. Lanjutkan bila masih ada langkah dari permintaan saya. Bila sudah selesai, cukup tutup dengan satu kalimat.`, laporan: true }], () => setPesan(kini));
  }

  return (
    <>
      {buka && (
        <section
          role="dialog"
          aria-label="Asisten AI"
          className="asisten-panel fixed right-3 bottom-[calc(150px+env(safe-area-inset-bottom))] left-3 z-50 flex max-h-[min(680px,calc(100dvh-180px))] flex-col overflow-hidden rounded-2xl border border-garis bg-kartu shadow-[0_24px_60px_-20px_rgba(10,20,40,0.45)] sm:left-auto sm:w-[430px] md:right-6 md:bottom-24"
        >
          <header className="flex items-center gap-3 border-b border-garis px-4 py-3">
            <span className="asisten-lencana grid size-8 place-items-center rounded-xl text-white" aria-hidden>
              <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinejoin="round">
                <path d={IKON} />
              </svg>
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-label font-semibold text-teks">Asisten AI</p>
              <p className="truncate text-[11px] text-samar">Tidak ada yang tersimpan sebelum Anda tekan Jalankan</p>
            </div>
            {pesan.length > 0 && (
              <button type="button" onClick={() => { setPesan([]); setLampiran([]); setGalat(""); }} className="rounded-lg px-2 py-1 text-[12px] text-samar hover:bg-latar hover:text-teks">
                Baru
              </button>
            )}
            <button type="button" onClick={() => setBuka(false)} aria-label="Tutup asisten" className="grid size-8 place-items-center rounded-lg text-samar hover:bg-latar hover:text-teks">
              <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden>
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </header>

          <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
            {pesan.length === 0 && (
              <div className="py-2">
                <p className="text-isi font-semibold text-teks">Halo {nama}, ada yang bisa dibantu?</p>
                <p className="mt-0.5 text-label text-teks-2">Tanya data, atau beri perintah seperti membuat invoice, mencatat hutang, dan memutuskan pengajuan. Nota, PO, atau foto bisa dilampirkan.</p>
                <div className="mt-4 grid gap-2">
                  {saran.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => kirim(s)}
                      className="rounded-xl border border-garis bg-latar px-3 py-2.5 text-left text-label text-teks-2 transition-colors hover:border-aksen/40 hover:text-teks"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {pesan.map((m, i) =>
              m.laporan ? null : m.role === "user" ? (
                <div key={i} className="flex flex-col items-end gap-2">
                  {m.lampiran && <DaftarLampiran isi={m.lampiran} />}
                  <div className="max-w-[88%] rounded-2xl rounded-br-md bg-aksen px-3.5 py-2 text-label whitespace-pre-wrap text-white">{m.content}</div>
                </div>
              ) : (
                <div key={i} className={m.tindakan?.length ? "" : "max-w-[94%]"}>
                  <div className="rounded-2xl rounded-tl-md bg-latar px-3.5 py-2.5 text-label text-teks">
                    <Teks isi={m.content} />
                  </div>
                  {m.tindakan?.map((t, j) => (
                    <KartuTindakan key={j} t={t} kunci={sibuk || berjalan} jalankan={() => jalankan(i, [j])} batal={() => setPesan(ganti(pesan, i, j, { status: "batal" }))} />
                  ))}
                  {(m.tindakan?.filter((t) => !t.status).length ?? 0) > 1 && !m.tindakan!.some((t) => t.peka && !t.status) && (
                    <button
                      type="button"
                      disabled={sibuk || berjalan}
                      onClick={() => jalankan(i, m.tindakan!.flatMap((t, j) => (t.status ? [] : [j])))}
                      className="tombol tombol-kedua mt-2.5 !min-h-9 !px-3.5 text-label"
                    >
                      Jalankan semua
                    </button>
                  )}
                  {(m.tautan?.length ?? 0) > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {m.tautan!.map((t) => (
                        <Link key={t.href} prefetch={false} href={t.href} className="tombol tombol-kedua !min-h-9 !px-3.5 text-label">
                          {t.label}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              ),
            )}
            {sibuk && ditulis && (
              <div className="max-w-[94%] rounded-2xl rounded-tl-md bg-latar px-3.5 py-2.5 text-label text-teks">
                <Teks isi={ditulis} />
              </div>
            )}
            {sibuk && (
              <div className="flex items-center gap-2 text-label text-samar" role="status">
                <span className="asisten-lencana grid size-6 place-items-center rounded-lg" aria-hidden>
                  <span className="asisten-titik" />
                </span>
                {langkah ? `${langkah}…` : ditulis ? "Menulis…" : "Membaca permintaan…"}
              </div>
            )}
            <div ref={bawahRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              kirim(isian);
            }}
            className="border-t border-garis p-3"
          >
            {galat && (
              <p role="alert" className="mb-2 rounded-lg bg-lembut-bahaya px-3 py-2 text-[12px] text-bahaya">
                {galat}
              </p>
            )}
            {lampiran.length > 0 && (
              <div className="mb-3 pt-1">
                <DaftarLampiran isi={lampiran} hapus={(i) => setLampiran(lampiran.filter((_, j) => j !== i))} />
              </div>
            )}
            <div className="flex items-end gap-2">
              <input
                ref={berkasRef}
                type="file"
                accept="image/*,application/pdf"
                multiple
                className="sr-only"
                tabIndex={-1}
                aria-hidden
                onChange={(e) => {
                  const f = [...(e.target.files ?? [])];
                  e.target.value = "";
                  void lampirkan(f);
                }}
              />
              <button
                type="button"
                disabled={sibuk || berjalan || lampiran.length >= MAKS_LAMPIRAN}
                onClick={() => berkasRef.current?.click()}
                aria-label="Lampirkan foto atau PDF"
                className="grid size-[42px] shrink-0 place-items-center rounded-xl border border-garis text-teks-2 transition-colors hover:bg-latar hover:text-teks disabled:opacity-40"
              >
                <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M4 5h16v14H4zM4 16l4.5-4.5 3.5 3.5 2.5-2.5L20 17M15 9.5h.01" />
                </svg>
              </button>
              <label className="flex-1">
                <span className="sr-only">Pertanyaan atau perintah</span>
                <textarea
                  ref={isianRef}
                  value={isian}
                  onChange={(e) => setIsian(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      kirim(isian);
                    }
                  }}
                  onPaste={(e) => {
                    const f = [...e.clipboardData.files];
                    if (!f.length) return;
                    e.preventDefault();
                    void lampirkan(f);
                  }}
                  rows={1}
                  maxLength={6000}
                  placeholder="Tanya atau beri perintah…"
                  className="block max-h-28 min-h-[42px] w-full resize-none rounded-xl border border-garis bg-latar px-3 py-2.5 text-label text-teks placeholder:text-samar focus:border-aksen focus:bg-kartu focus:outline-none"
                />
              </label>
              <button
                type="submit"
                disabled={sibuk || berjalan || (!isian.trim() && !lampiran.length)}
                aria-label="Kirim"
                className="grid size-[42px] shrink-0 place-items-center rounded-xl bg-aksen text-white transition-opacity disabled:opacity-40"
              >
                <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </button>
            </div>
          </form>
        </section>
      )}

      <button
        type="button"
        onClick={() => setBuka((b) => !b)}
        aria-label={buka ? "Tutup Asisten AI" : "Buka Asisten AI"}
        aria-expanded={buka}
        data-sembunyi={sembunyi && !buka ? "" : undefined}
        className="asisten-lencana asisten-tombol fixed right-4 bottom-[calc(84px+env(safe-area-inset-bottom))] z-50 grid size-[52px] place-items-center rounded-full text-white md:right-6 md:bottom-6"
      >
        <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinejoin="round" aria-hidden>
          {buka ? <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" strokeWidth={2} /> : <path d={IKON} />}
        </svg>
      </button>
    </>
  );
}
