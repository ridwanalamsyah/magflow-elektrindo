"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { LogoNama } from "@/components/logo";
import { PapanPin } from "@/components/papan-pin";
import { DaftarWajah } from "@/components/daftar-wajah";
import {
  formatTampilanHp,
  normalisasiHp,
  validasiHpIndonesia,
} from "@/lib/keamanan";
import {
  kirimOtp,
  simpanPersetujuanPdp,
  simpanPinBaru,
  simpanWajah3Sudut,
  verifikasiOtp,
} from "@/lib/akun/layanan";
import type { SudutWajah } from "@/lib/wajah";

type Tahap =
  | "hp"
  | "otp"
  | "menunggu_hr"
  | "buat_pin"
  | "konfirmasi_pin"
  | "pdp"
  | "wajah";

const PROGRES: Record<Tahap, number> = {
  hp: 20,
  otp: 40,
  menunggu_hr: 50,
  buat_pin: 60,
  konfirmasi_pin: 70,
  pdp: 85,
  wajah: 100,
};

function AlurMasuk() {
  const router = useRouter();
  const params = useSearchParams();
  const modeLupaPin = params.get("mode") === "lupa-pin";
  const nomorAwal = params.get("hp") ?? "";

  const [tahap, setTahap] = useState<Tahap>("hp");
  const [hpTampil, setHpTampil] = useState(() =>
    nomorAwal ? formatTampilanHp(nomorAwal) : "812 3456 7890",
  );
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [kodeDemo, setKodeDemo] = useState<string | null>(null);
  const [hitungUlang, setHitungUlang] = useState(0);
  const [hpLama, setHpLama] = useState<string>("");
  const [pinPertama, setPinPertama] = useState("");
  const [setujuPdp, setSetujuPdp] = useState(false);
  const [perluSetelahPin, setPerluSetelahPin] = useState({ pdp: true, wajah: true });

  const [memuat, setMemuat] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);

  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (hitungUlang <= 0) return;
    const t = setTimeout(() => setHitungUlang((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [hitungUlang]);

  const noHpE164 = normalisasiHp(hpTampil);

  async function handleKirimKode(e?: React.FormEvent) {
    e?.preventDefault();
    setGalat(null);
    if (!validasiHpIndonesia(noHpE164)) {
      setGalat("Masukkan nomor HP Indonesia yang valid, mis. 812 3456 7890.");
      return;
    }
    setMemuat(true);
    const res = await kirimOtp(noHpE164);
    setMemuat(false);
    if (!res.ok) {
      setGalat(res.galat ?? "Gagal mengirim kode.");
      return;
    }
    setKodeDemo(res.modeDemo ? (res.kodeDemo ?? "123456") : null);
    setHitungUlang(60);
    setOtp(["", "", "", "", "", ""]);
    setTahap("otp");
    setTimeout(() => otpRefs.current[0]?.focus(), 50);
  }

  function ubahDigitOtp(idx: number, nilai: string) {
    const bersih = nilai.replace(/\D/g, "");
    if (bersih.length > 1) {
      const potong = bersih.slice(0, 6).split("");
      const baru = ["", "", "", "", "", ""];
      potong.forEach((c, i) => {
        baru[i] = c;
      });
      setOtp(baru);
      otpRefs.current[Math.min(potong.length, 5)]?.focus();
      if (potong.length === 6) void handleVerifikasiOtp(baru.join(""));
      return;
    }
    const baru = [...otp];
    baru[idx] = bersih;
    setOtp(baru);
    if (bersih && idx < 5) otpRefs.current[idx + 1]?.focus();
    if (baru.every((d) => d.length === 1)) void handleVerifikasiOtp(baru.join(""));
  }

  function tombolOtpKeyDown(idx: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace" && !otp[idx] && idx > 0) {
      otpRefs.current[idx - 1]?.focus();
    }
  }

  async function handleVerifikasiOtp(kodeLangsung?: string) {
    const kode = kodeLangsung ?? otp.join("");
    if (kode.length !== 6) {
      setGalat("Masukkan 6 angka kode dari WhatsApp.");
      return;
    }
    setGalat(null);
    setMemuat(true);
    const res = await verifikasiOtp(noHpE164, kode);
    setMemuat(false);
    if (!res.ok) {
      setGalat(res.galat ?? "Kode verifikasi salah.");
      return;
    }
    if (res.statusPerangkat === "menunggu_hr") {
      setHpLama(res.hpLama ?? "HP sebelumnya");
      setTahap("menunggu_hr");
      return;
    }

    if (modeLupaPin) {
      setPerluSetelahPin({ pdp: false, wajah: false });
      setTahap("buat_pin");
      return;
    }

    setPerluSetelahPin({ pdp: Boolean(res.perluPdp), wajah: Boolean(res.perluWajah) });
    if (res.perluPin) {
      setTahap("buat_pin");
    } else if (res.perluPdp) {
      setTahap("pdp");
    } else if (res.perluWajah) {
      setTahap("wajah");
    } else {
      router.replace("/beranda");
    }
  }

  function handlePinPertama(pin: string) {
    setGalat(null);
    setPinPertama(pin);
    setTahap("konfirmasi_pin");
  }

  async function handleKonfirmasiPin(pin: string) {
    if (pin !== pinPertama) {
      setGalat("PIN tidak sama. Ulangi dari awal.");
      setPinPertama("");
      setTahap("buat_pin");
      return;
    }
    setGalat(null);
    setMemuat(true);
    const res = await simpanPinBaru(pin);
    setMemuat(false);
    if (!res.ok) {
      setGalat(res.galat ?? "Gagal menyimpan PIN.");
      return;
    }
    if (modeLupaPin) {
      router.replace("/akun?pesan=pin-diperbarui");
      return;
    }
    if (perluSetelahPin.pdp) {
      setTahap("pdp");
    } else if (perluSetelahPin.wajah) {
      setTahap("wajah");
    } else {
      router.replace("/beranda");
    }
  }

  async function handleSetujuPdp() {
    if (!setujuPdp) return;
    setGalat(null);
    setMemuat(true);
    const res = await simpanPersetujuanPdp(true);
    setMemuat(false);
    if (!res.ok) {
      setGalat(res.galat ?? "Gagal menyimpan persetujuan.");
      return;
    }
    setTahap("wajah");
  }

  async function handleSelesaiWajah(vektor: Record<SudutWajah, number[]>) {
    const res = await simpanWajah3Sudut(vektor);
    if (!res.ok) throw new Error(res.galat ?? "Gagal menyimpan data wajah.");
    router.replace("/beranda");
  }

  // Tahap daftar wajah memakai layar penuh biru gelap (#0E1A33) sesuai hal-09.
  if (tahap === "wajah") {
    return (
      <DaftarWajah
        onKembali={() => setTahap("pdp")}
        onSelesai={handleSelesaiWajah}
      />
    );
  }

  return (
    <main className="flex min-h-dvh flex-col bg-kartu px-5 pt-5 pb-6">
      {/* Header logo & bar progres sesuai M-Masuk (hal-02) */}
      <header className="space-y-4">
        <div className="flex items-center justify-between">
          <LogoNama />
          {modeLupaPin && (
            <span className="text-label text-samar">Pulihkan PIN</span>
          )}
        </div>
        <div className="h-1 w-full overflow-hidden rounded-full bg-latar">
          <div
            className="h-full rounded-full bg-aksen transition-all duration-300"
            style={{ width: `${PROGRES[tahap]}%` }}
          />
        </div>
      </header>

      {/* Tahap 1: Nomor HP */}
      {tahap === "hp" && (
        <form onSubmit={handleKirimKode} className="mt-7 flex flex-1 flex-col">
          <div className="space-y-2">
            <h1 className="text-[24px] leading-8 font-semibold text-teks">
              {modeLupaPin ? "Pulihkan PIN lewat WhatsApp" : "Masuk dengan nomor HP"}
            </h1>
            <p className="text-isi text-teks-2">
              Nomor yang didaftarkan HR. Kode masuk dikirim lewat WhatsApp.
            </p>
          </div>

          <div className="mt-6 space-y-1.5">
            <label htmlFor="input-hp" className="block text-label text-samar">
              Nomor HP
            </label>
            <div className="flex items-center gap-2.5">
              <span className="flex h-12 shrink-0 items-center rounded-tombol border border-garis bg-latar/70 px-3.5 text-isi text-teks-2">
                +62
              </span>
              <input
                id="input-hp"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                value={hpTampil}
                onChange={(e) => {
                  setGalat(null);
                  setHpTampil(formatTampilanHp(e.target.value));
                }}
                placeholder="812 3456 7890"
                className="h-12 w-full rounded-tombol border border-garis bg-kartu px-3.5 text-isi-lg text-teks placeholder:text-samar/60 focus:border-aksen focus:outline-none"
              />
            </div>
            {galat && (
              <p role="alert" className="pt-1 text-label text-bahaya">
                {galat}
              </p>
            )}
          </div>

          <div className="mt-auto pt-8">
            <button type="submit" disabled={memuat} className="tombol tombol-utama w-full">
              {memuat ? "Mengirim kode..." : "Kirim kode"}
            </button>
            <p className="mt-3 text-center text-label text-samar">
              Nomor belum terdaftar? Hubungi HR proyekmu.
            </p>
          </div>
        </form>
      )}

      {/* Tahap 1b: OTP WhatsApp */}
      {tahap === "otp" && (
        <div className="mt-6 flex flex-1 flex-col">
          <button
            type="button"
            onClick={() => {
              setGalat(null);
              setTahap("hp");
            }}
            className="mb-4 inline-flex min-h-ketuk items-center gap-1.5 self-start text-label text-samar"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
              <path d="m15 18-6-6 6-6" />
            </svg>
            Ubah nomor
          </button>

          <div className="space-y-2">
            <h1 className="text-[24px] leading-8 font-semibold text-teks">
              Masukkan kode WhatsApp
            </h1>
            <p className="text-isi text-teks-2">
              Kode 6 angka dikirim ke <span className="font-medium text-teks">+62 {hpTampil}</span>.
            </p>
          </div>

          <div className="mt-6 grid grid-cols-6 gap-2" aria-label="Kode verifikasi 6 angka">
            {otp.map((digit, idx) => (
              <input
                key={idx}
                ref={(el) => {
                  otpRefs.current[idx] = el;
                }}
                type="tel"
                inputMode="numeric"
                maxLength={6}
                value={digit}
                onChange={(e) => ubahDigitOtp(idx, e.target.value)}
                onKeyDown={(e) => tombolOtpKeyDown(idx, e)}
                className="h-13 w-full rounded-tombol border border-garis bg-kartu text-center text-[20px] font-semibold text-teks focus:border-aksen focus:outline-none"
              />
            ))}
          </div>

          {galat && (
            <p role="alert" className="mt-3 text-label text-bahaya">
              {galat}
            </p>
          )}

          {kodeDemo && (
            <div className="mt-4 rounded-daftar border border-garis bg-latar px-3.5 py-2.5 text-label text-teks-2">
              Mode uji lokal aktif (Supabase belum terhubung). Masukkan kode{" "}
              <button
                type="button"
                onClick={() => {
                  const arr = kodeDemo.split("");
                  setOtp(arr);
                  void handleVerifikasiOtp(kodeDemo);
                }}
                className="font-semibold text-aksen underline"
              >
                {kodeDemo}
              </button>
              .
            </div>
          )}

          <div className="mt-4 text-label text-samar">
            {hitungUlang > 0 ? (
              <span>Kirim ulang kode dalam {hitungUlang} detik</span>
            ) : (
              <button
                type="button"
                disabled={memuat}
                onClick={() => void handleKirimKode()}
                className="min-h-ketuk font-medium text-aksen"
              >
                Kirim ulang kode
              </button>
            )}
          </div>

          <div className="mt-auto pt-8">
            <button
              type="button"
              disabled={memuat || otp.join("").length < 6}
              onClick={() => void handleVerifikasiOtp()}
              className="tombol tombol-utama w-full"
            >
              {memuat ? "Memeriksa kode..." : "Verifikasi kode"}
            </button>
          </div>
        </div>
      )}

      {/* Menunggu persetujuan HR (satu HP per akun) */}
      {tahap === "menunggu_hr" && (
        <div className="mt-8 flex flex-1 flex-col">
          <div className="space-y-2">
            <span className="inline-block rounded-full bg-[#FEF3C7] px-3 py-1 text-label font-medium text-peringatan">
              Menunggu persetujuan HR
            </span>
            <h1 className="text-[24px] leading-8 font-semibold text-teks">
              Permintaan pindah HP dikirim
            </h1>
            <p className="text-isi text-teks-2">
              Akunmu saat ini masih aktif di <span className="font-medium text-teks">{hpLama}</span>.
              Satu akun hanya boleh aktif di satu HP agar tidak dipakai orang lain.
            </p>
          </div>

          <div className="mt-6 rounded-kartu border border-garis bg-latar p-4 text-label text-teks-2">
            Begitu HR menyetujui permintaan ini, sesi di HP lama akan keluar otomatis dan kamu bisa
            langsung masuk dari HP ini.
          </div>

          <div className="mt-auto space-y-2.5 pt-8">
            <button
              type="button"
              onClick={() => void handleVerifikasiOtp()}
              className="tombol tombol-utama w-full"
            >
              Periksa status persetujuan
            </button>
            <button
              type="button"
              onClick={() => setTahap("hp")}
              className="tombol tombol-kedua w-full"
            >
              Kembali ke nomor HP
            </button>
          </div>
        </div>
      )}

      {/* Tahap 2: Buat PIN 6 angka */}
      {tahap === "buat_pin" && (
        <div className="mt-7 flex flex-1 flex-col">
          <PapanPin
            judul={modeLupaPin ? "Buat PIN baru" : "Buat PIN 6 angka"}
            keterangan="Dipakai untuk membuka aplikasi dan melihat slip gaji di HP."
            galat={galat}
            memuat={memuat}
            onSelesai={handlePinPertama}
          />
        </div>
      )}

      {/* Tahap 2b: Konfirmasi PIN */}
      {tahap === "konfirmasi_pin" && (
        <div className="mt-7 flex flex-1 flex-col">
          <PapanPin
            judul="Ulangi PIN 6 angka"
            keterangan="Masukkan PIN yang sama sekali lagi untuk memastikan tidak salah ketik."
            galat={galat}
            memuat={memuat}
            onSelesai={handleKonfirmasiPin}
            tautanBawah={{
              label: "Ubah PIN sebelumnya",
              onClick: () => {
                setPinPertama("");
                setGalat(null);
                setTahap("buat_pin");
              },
            }}
          />
        </div>
      )}

      {/* Tahap 3: Persetujuan UU PDP No. 27 Tahun 2022 */}
      {tahap === "pdp" && (
        <div className="mt-7 flex flex-1 flex-col">
          <div className="space-y-2">
            <h1 className="text-[24px] leading-8 font-semibold text-teks">
              Persetujuan data wajah dan lokasi
            </h1>
            <p className="text-isi text-teks-2">
              Sesuai UU Perlindungan Data Pribadi No. 27 Tahun 2022, PT. Magflow Elektrindo Persada
              meminta persetujuanmu sebelum mengambil data berikut:
            </p>
          </div>

          <div className="daftar mt-5">
            <div className="p-4">
              <p className="font-medium text-teks">Data wajah disimpan sebagai vektor</p>
              <p className="mt-0.5 text-label text-teks-2">
                Pencocokan wajah dilakukan di HP. Hanya vektor angka dari 3 sudut yang disimpan,
                bukan foto mentah.
              </p>
            </div>
            <div className="p-4">
              <p className="font-medium text-teks">Foto absen dihapus otomatis</p>
              <p className="mt-0.5 text-label text-teks-2">
                Bukti foto absen disimpan selama 90 hari untuk kebutuhan verifikasi klien lalu
                dihapus otomatis.
              </p>
            </div>
            <div className="p-4">
              <p className="font-medium text-teks">Lokasi hanya saat kerja</p>
              <p className="mt-0.5 text-label text-teks-2">
                Koordinat diambil saat absen, laporan harian, insiden, dan SOS. Tidak melacak di
                luar jam kerja.
              </p>
            </div>
            <div className="p-4">
              <p className="font-medium text-teks">Dapat ditarik kapan saja</p>
              <p className="mt-0.5 text-label text-teks-2">
                Kamu bisa menarik persetujuan dan menghapus data wajah sewaktu-waktu lewat menu
                Akun.
              </p>
            </div>
          </div>

          <label className="mt-5 flex min-h-ketuk cursor-pointer items-start gap-3 rounded-daftar border border-garis bg-latar/60 p-3.5">
            <input
              type="checkbox"
              checked={setujuPdp}
              onChange={(e) => setSetujuPdp(e.target.checked)}
              className="mt-0.5 h-5 w-5 shrink-0 accent-[#15499A]"
            />
            <span className="text-label text-teks">
              Saya menyetujui penggunaan data wajah dan lokasi oleh PT. Magflow Elektrindo Persada
              untuk absensi dan pelaporan kerja.
            </span>
          </label>

          {galat && (
            <p role="alert" className="mt-3 text-label text-bahaya">
              {galat}
            </p>
          )}

          <div className="mt-auto pt-6">
            <button
              type="button"
              disabled={!setujuPdp || memuat}
              onClick={() => void handleSetujuPdp()}
              className="tombol tombol-utama w-full"
            >
              {memuat ? "Menyimpan persetujuan..." : "Lanjut daftar wajah"}
            </button>
          </div>
        </div>
      )}
    </main>
  );
}

export default function HalamanMasuk() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-dvh items-center justify-center bg-kartu p-6">
          <div className="garis-memuat h-1 w-32 rounded-full" />
        </main>
      }
    >
      <AlurMasuk />
    </Suspense>
  );
}
