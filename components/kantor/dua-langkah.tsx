"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { KodeQr } from "@/components/kode-qr";

async function kirim(body: unknown): Promise<{ ok: boolean; galat?: string; rahasia?: string; uri?: string }> {
  try {
    const r = await fetch("/api/kantor/2fa", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const j = (await r.json().catch(() => ({}))) as { ok?: boolean; galat?: string; rahasia?: string; uri?: string };
    return { ok: r.ok && !!j.ok, galat: j.galat, rahasia: j.rahasia, uri: j.uri };
  } catch {
    return { ok: false, galat: "Koneksi terputus. Coba lagi." };
  }
}

const kelasKode = "h-12 w-40 rounded-tombol border border-garis bg-kartu px-3 text-center text-[20px] tracking-[0.35em] tabular-nums focus:border-aksen focus:outline-none";

/** Atur verifikasi dua langkah akun sendiri: pindai QR, masukkan kode, selesai. */
export function DuaLangkah({ aktif }: { aktif: boolean }) {
  const router = useRouter();
  const [tahap, setTahap] = useState<"awal" | "pindai" | "matikan">("awal");
  const [data, setData] = useState<{ rahasia: string; uri: string } | null>(null);
  const [kode, setKode] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const [pesan, setPesan] = useState<string | null>(null);

  async function mulai() {
    setSibuk(true);
    setGalat(null);
    const r = await kirim({ aksi: "mulai" });
    setSibuk(false);
    if (!r.ok || !r.rahasia || !r.uri) return setGalat(r.galat ?? "Gagal menyiapkan.");
    setData({ rahasia: r.rahasia, uri: r.uri });
    setKode("");
    setTahap("pindai");
  }

  async function konfirmasi(aksi: "aktifkan" | "matikan") {
    setSibuk(true);
    setGalat(null);
    const r = await kirim({ aksi, kode });
    setSibuk(false);
    if (!r.ok) return setGalat(r.galat ?? "Kode salah.");
    setPesan(aksi === "aktifkan" ? "Verifikasi dua langkah aktif. Mulai sekarang masuk butuh kode dari HP." : "Verifikasi dua langkah dimatikan.");
    setTahap("awal");
    setData(null);
    setKode("");
    router.refresh();
  }

  const isianKode = (
    <input
      inputMode="numeric"
      autoComplete="one-time-code"
      maxLength={6}
      placeholder="000000"
      aria-label="Kode 6 angka"
      value={kode}
      onChange={(e) => setKode(e.target.value.replace(/\D/g, "").slice(0, 6))}
      className={kelasKode}
    />
  );

  return (
    <div className="space-y-4">
      {pesan && <p className="rounded-daftar border border-baik/25 bg-baik/10 px-3.5 py-2.5 text-label text-baik">{pesan}</p>}
      {galat && (
        <p role="alert" className="rounded-daftar border border-bahaya/25 bg-[#FEF2F2] px-3.5 py-2.5 text-label text-bahaya">
          {galat}
        </p>
      )}

      {tahap === "awal" &&
        (aktif ? (
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-[6px] bg-baik/10 px-3 py-1 text-label font-medium text-baik">Aktif</span>
            <button type="button" className="tombol tombol-kedua" onClick={() => (setTahap("matikan"), setGalat(null), setPesan(null))}>
              Matikan
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-[6px] bg-peringatan/10 px-3 py-1 text-label font-medium text-peringatan">Belum aktif</span>
            <button type="button" className="tombol tombol-utama !min-h-9 !px-3.5 text-label" disabled={sibuk} onClick={mulai}>
              {sibuk ? "Menyiapkan…" : "Aktifkan verifikasi dua langkah"}
            </button>
          </div>
        ))}

      {tahap === "pindai" && data && (
        <div className="grid gap-5 sm:grid-cols-[auto_1fr]">
          <div className="rounded-xl border border-garis bg-white p-3">
            <KodeQr nilai={data.uri} ukuran={168} />
          </div>
          <ol className="space-y-3 text-isi text-teks-2">
            <li>
              <b className="text-teks">1.</b> Buka Google Authenticator, Microsoft Authenticator, atau Authy di HP.
            </li>
            <li>
              <b className="text-teks">2.</b> Pindai kode QR ini. Tidak bisa memindai? Ketik kunci ini:
              <code className="mt-1 block rounded-md bg-latar px-2.5 py-1.5 font-mono text-[13px] tracking-wider break-all text-teks select-all">{data.rahasia.replace(/(.{4})/g, "$1 ").trim()}</code>
            </li>
            <li>
              <b className="text-teks">3.</b> Masukkan 6 angka yang muncul:
              <div className="mt-2 flex flex-wrap items-center gap-2">
                {isianKode}
                <button type="button" className="tombol tombol-utama !min-h-9 !px-3.5 text-label" disabled={sibuk || kode.length !== 6} onClick={() => konfirmasi("aktifkan")}>
                  {sibuk ? "Memeriksa…" : "Aktifkan"}
                </button>
                <button type="button" className="tombol tombol-kedua" onClick={() => (setTahap("awal"), setData(null))}>
                  Batal
                </button>
              </div>
            </li>
          </ol>
        </div>
      )}

      {tahap === "matikan" && (
        <div className="space-y-2">
          <p className="text-isi text-teks-2">Masukkan kode dari aplikasi autentikator untuk mematikan.</p>
          <div className="flex flex-wrap items-center gap-2">
            {isianKode}
            <button type="button" className="tombol !border-bahaya/30 border bg-kartu text-bahaya" disabled={sibuk || kode.length !== 6} onClick={() => konfirmasi("matikan")}>
              {sibuk ? "Memeriksa…" : "Matikan"}
            </button>
            <button type="button" className="tombol tombol-kedua" onClick={() => setTahap("awal")}>
              Batal
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/** Untuk HR/direktur: matikan 2FA karyawan yang kehilangan HP. */
export function ResetDuaLangkah({ employeeId, nama }: { employeeId: string; nama: string }) {
  const router = useRouter();
  const [sibuk, setSibuk] = useState(false);
  async function reset() {
    if (!window.confirm(`Matikan verifikasi dua langkah ${nama}? Lakukan hanya bila HP-nya hilang atau diganti.`)) return;
    setSibuk(true);
    const r = await kirim({ aksi: "reset", employeeId });
    setSibuk(false);
    if (!r.ok) window.alert(r.galat ?? "Reset gagal.");
    router.refresh();
  }
  return (
    <button type="button" onClick={reset} disabled={sibuk} className="text-[12px] font-medium text-bahaya hover:underline disabled:opacity-60">
      {sibuk ? "Mereset…" : "Reset 2FA"}
    </button>
  );
}
