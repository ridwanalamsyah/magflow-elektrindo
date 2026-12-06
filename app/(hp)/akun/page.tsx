"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { KodeQr } from "@/components/kode-qr";
import { PapanPin } from "@/components/papan-pin";
import { DaftarWajah } from "@/components/daftar-wajah";
import { formatTanggal } from "@/lib/format";
import {
  ajukanPindahHp,
  ambilProfilAkun,
  cekPin,
  keluarAkun,
  simpanPersetujuanPdp,
  simpanPinBaru,
  simpanWajah3Sudut,
  simulasiHrSetujuiPindahDemo,
  type ProfilAkun,
} from "@/lib/akun/layanan";
import type { SudutWajah } from "@/lib/wajah";

type ModalAktif =
  | null
  | "qr"
  | "pindah_hp"
  | "ganti_pin_lama"
  | "ganti_pin_baru"
  | "ganti_pin_ulang"
  | "kelola_wajah"
  | "rekam_wajah"
  | "slip_pin"
  | "slip_info";

function PanahKanan() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="shrink-0 text-samar"
      aria-hidden
    >
      <path d="m9 18 6-6-6-6" />
    </svg>
  );
}

function IsiAkun() {
  const router = useRouter();
  const params = useSearchParams();

  const [profil, setProfil] = useState<ProfilAkun | null>(null);
  const [memuat, setMemuat] = useState(true);
  const [modal, setModal] = useState<ModalAktif>(null);
  const [pesanSukses, setPesanSukses] = useState<string | null>(() =>
    params.get("pesan") === "pin-diperbarui" ? "PIN baru berhasil disimpan." : null,
  );
  const [galatModal, setGalatModal] = useState<string | null>(null);
  const [prosesModal, setProsesModal] = useState(false);

  // State form pindah HP & ganti PIN
  const [namaHpBaru, setNamaHpBaru] = useState("");
  const [alasanPindah, setAlasanPindah] = useState("");
  const [pinSementara, setPinSementara] = useState("");
  const [origin, setOrigin] = useState("");

  const muatProfil = useCallback(async () => {
    setMemuat(true);
    const data = await ambilProfilAkun();
    if (!data) {
      router.replace("/masuk");
      return;
    }
    // Jika HR sudah menyetujui HP lain, HP ini keluar otomatis.
    if (!data.perangkatIniAktif) {
      await keluarAkun();
      router.replace("/masuk");
      return;
    }
    setProfil(data);
    setMemuat(false);
  }, [router]);

  useEffect(() => {
    setOrigin(window.location.origin);
    void muatProfil();
  }, [muatProfil]);

  async function handleKeluar() {
    await keluarAkun();
    router.replace("/masuk");
  }

  async function handleKirimPindahHp(e: React.FormEvent) {
    e.preventDefault();
    setGalatModal(null);
    setProsesModal(true);
    const res = await ajukanPindahHp(namaHpBaru, alasanPindah);
    setProsesModal(false);
    if (!res.ok) {
      setGalatModal(res.galat ?? "Gagal mengirim permintaan.");
      return;
    }
    setNamaHpBaru("");
    setAlasanPindah("");
    setModal(null);
    setPesanSukses("Permintaan pindah HP dikirim ke HR.");
    await muatProfil();
  }

  async function handleCekPinLama(pin: string) {
    setGalatModal(null);
    setProsesModal(true);
    const res = await cekPin(pin);
    setProsesModal(false);
    if (!res.ok) {
      // Bila PIN belum pernah dibuat (mis. langsung buka M-Akun di mode demo), langsung buat PIN baru.
      setModal("ganti_pin_baru");
      return;
    }
    if (!res.cocok) {
      setGalatModal("PIN lama tidak sesuai.");
      return;
    }
    setModal("ganti_pin_baru");
  }

  function handlePinBaru(pin: string) {
    setGalatModal(null);
    setPinSementara(pin);
    setModal("ganti_pin_ulang");
  }

  async function handleUlangPinBaru(pin: string) {
    if (pin !== pinSementara) {
      setGalatModal("PIN baru tidak sama. Coba lagi.");
      setPinSementara("");
      setModal("ganti_pin_baru");
      return;
    }
    setProsesModal(true);
    const res = await simpanPinBaru(pin);
    setProsesModal(false);
    if (!res.ok) {
      setGalatModal(res.galat ?? "Gagal menyimpan PIN.");
      return;
    }
    setPinSementara("");
    setModal(null);
    setPesanSukses("PIN berhasil diperbarui.");
  }

  async function handleTarikPdp() {
    setGalatModal(null);
    setProsesModal(true);
    const res = await simpanPersetujuanPdp(false);
    setProsesModal(false);
    if (!res.ok) {
      setGalatModal(res.galat ?? "Gagal menarik persetujuan.");
      return;
    }
    setModal(null);
    setPesanSukses("Persetujuan ditarik dan data wajah telah dihapus.");
    await muatProfil();
  }

  async function handleSimpanWajahUlang(vektor: Record<SudutWajah, number[]>) {
    const res = await simpanWajah3Sudut(vektor);
    if (!res.ok) throw new Error(res.galat ?? "Gagal memperbarui data wajah.");
    setModal(null);
    setPesanSukses("Data wajah 3 sudut berhasil diperbarui.");
    await muatProfil();
  }

  async function handlePinSlip(pin: string) {
    setGalatModal(null);
    setProsesModal(true);
    const res = await cekPin(pin);
    setProsesModal(false);
    if (res.ok && !res.cocok) {
      setGalatModal("PIN salah.");
      return;
    }
    setModal("slip_info");
  }

  // Layar penuh daftar ulang wajah 3 sudut
  if (modal === "rekam_wajah") {
    return (
      <DaftarWajah
        onKembali={() => setModal("kelola_wajah")}
        onSelesai={handleSimpanWajahUlang}
      />
    );
  }

  if (memuat || !profil) {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-3 p-6">
        <div className="garis-memuat h-1 w-32 rounded-full" />
        <p className="text-label text-samar">Memuat data akun...</p>
      </main>
    );
  }

  const urlKartu = `${origin || "https://magflow.id"}/kartu/${encodeURIComponent(profil.nik)}`;
  const sertifikatUtama = profil.sertifikat[0];
  const tglDaftarHp = profil.perangkatAktif
    ? formatTanggal(profil.perangkatAktif.didaftarkan, "Asia/Jakarta", {
        day: "numeric",
        month: "long",
      })
    : "-";
  const tglWajah = profil.wajahDiperbarui
    ? formatTanggal(profil.wajahDiperbarui, "Asia/Jakarta", {
        day: "numeric",
        month: "long",
      })
    : null;

  return (
    <main className="min-h-dvh bg-latar pb-10">
      {/* Header M-Akun (hal-06): panah kembali abu-abu + judul */}
      <header className="sticky top-0 z-10 flex h-13 items-center gap-2 border-b border-garis bg-kartu px-2">
        <Link
          href="/beranda"
          aria-label="Kembali ke beranda"
          className="flex h-11 w-11 items-center justify-center rounded-tombol text-samar active:bg-latar"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
            <path d="m15 18-6-6 6-6" />
          </svg>
        </Link>
        <h1 className="text-isi font-medium text-teks">Akun</h1>
      </header>

      <div className="space-y-4 px-4 pt-4">
        {pesanSukses && (
          <div
            role="status"
            className="flex items-center justify-between gap-2 rounded-daftar border border-baik/20 bg-[#E8F5EC] px-3.5 py-2.5 text-label text-baik"
          >
            <span>{pesanSukses}</span>
            <button
              type="button"
              onClick={() => setPesanSukses(null)}
              className="px-1 font-medium"
            >
              Tutup
            </button>
          </div>
        )}

        {/* Kartu profil singkat */}
        <section className="kartu p-4">
          <p className="text-isi-lg font-semibold text-teks">{profil.nama}</p>
          <p className="mt-0.5 text-label text-samar">
            {profil.jabatan}, NIK {profil.nik}
          </p>
        </section>

        {/* Kartu identitas QR (ketuk untuk perbesar ke petugas gardu) */}
        <section className="kartu p-4">
          <button
            type="button"
            onClick={() => setModal("qr")}
            className="flex w-full items-start gap-3.5 text-left"
          >
            <div className="shrink-0 rounded-lg border border-garis bg-white p-1">
              <KodeQr nilai={urlKartu} ukuran={76} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-isi font-semibold text-teks">Kartu identitas</p>
              <p className="mt-1 text-label text-teks-2">
                Tunjukkan ke petugas gardu. Berisi nama, sertifikat aktif, dan proyek hari ini.
              </p>
              {sertifikatUtama && (
                <span
                  className={`mt-2 inline-block rounded-md px-2 py-0.5 text-[12px] font-medium ${
                    sertifikatUtama.berlaku
                      ? "bg-[#E8F5EC] text-baik"
                      : "bg-[#FEE2E2] text-bahaya"
                  }`}
                >
                  {sertifikatUtama.jenis}{" "}
                  {sertifikatUtama.berlaku ? "berlaku" : "kedaluwarsa"}
                </span>
              )}
            </div>
          </button>
        </section>

        {/* Seksi Perangkat */}
        <section>
          <h2 className="mb-1.5 px-1 text-label text-samar">Perangkat</h2>
          <div className="daftar">
            <div className="flex items-center justify-between gap-3 px-4 py-3.5">
              <div className="min-w-0">
                <p className="text-isi font-medium text-teks">HP ini</p>
                <p className="truncate text-label text-samar">
                  {profil.perangkatAktif?.nama ?? "Perangkat terdaftar"}, terdaftar {tglDaftarHp}
                </p>
              </div>
              <span className="shrink-0 text-label font-medium text-baik">Aktif</span>
            </div>

            <button
              type="button"
              onClick={() => {
                setGalatModal(null);
                setModal("pindah_hp");
              }}
              className="flex min-h-[48px] w-full items-center justify-between px-4 py-3 text-left active:bg-latar"
            >
              <span className="text-isi font-medium text-aksen">
                {profil.perangkatMenunggu
                  ? `Pindah ke ${profil.perangkatMenunggu.nama}`
                  : "Pindah ke HP baru"}
              </span>
              {profil.perangkatMenunggu ? (
                <span className="text-label font-medium text-peringatan">Menunggu HR</span>
              ) : (
                <PanahKanan />
              )}
            </button>
          </div>
          <p className="mt-1.5 px-1 text-label text-samar">
            Absen hanya bisa dari satu HP. Pindah HP perlu persetujuan HR agar akun tidak dipakai
            orang lain.
          </p>
        </section>

        {/* Seksi Keamanan */}
        <section>
          <h2 className="mb-1.5 px-1 text-label text-samar">Keamanan</h2>
          <div className="daftar">
            <button
              type="button"
              onClick={() => {
                setGalatModal(null);
                setModal("ganti_pin_lama");
              }}
              className="flex min-h-[48px] w-full items-center justify-between px-4 py-3 text-left active:bg-latar"
            >
              <span className="text-isi text-teks">Ganti PIN</span>
              <PanahKanan />
            </button>

            <Link
              href={`/masuk?mode=lupa-pin&hp=${encodeURIComponent(profil.noHp)}`}
              className="flex min-h-[52px] w-full items-center justify-between gap-3 px-4 py-3 active:bg-latar"
            >
              <div>
                <p className="text-isi text-teks">Lupa PIN</p>
                <p className="text-label text-samar">Kode baru dikirim lewat WhatsApp</p>
              </div>
              <PanahKanan />
            </Link>

            <button
              type="button"
              onClick={() => {
                setGalatModal(null);
                setModal("kelola_wajah");
              }}
              className="flex min-h-[52px] w-full items-center justify-between gap-3 px-4 py-3 text-left active:bg-latar"
            >
              <div>
                <p className="text-isi text-teks">Data wajah</p>
                <p className="text-label text-samar">
                  {profil.wajahSudut.length > 0 && tglWajah
                    ? `${profil.wajahSudut.length} sudut, diperbarui ${tglWajah}`
                    : "Belum terdaftar"}
                </p>
              </div>
              <span className="flex items-center gap-1 text-label font-medium text-aksen">
                Perbarui
                <PanahKanan />
              </span>
            </button>
          </div>
        </section>

        {/* Seksi Data saya */}
        <section>
          <h2 className="mb-1.5 px-1 text-label text-samar">Data saya</h2>
          <div className="daftar">
            <button
              type="button"
              onClick={() => {
                setGalatModal(null);
                setModal("slip_pin");
              }}
              className="flex min-h-[52px] w-full items-center justify-between gap-3 px-4 py-3 text-left active:bg-latar"
            >
              <div>
                <p className="text-isi text-teks">Slip gaji</p>
                <p className="text-label text-samar">November terbit</p>
              </div>
              <PanahKanan />
            </button>

            <div className="flex min-h-[48px] items-center justify-between px-4 py-3">
              <span className="text-isi text-teks">Sisa cuti</span>
              <span className="text-label text-teks-2">{profil.sisaCuti} hari</span>
            </div>

            <div className="flex min-h-[48px] items-center justify-between px-4 py-3">
              <span className="text-isi text-teks">BPJS Ketenagakerjaan</span>
              <span
                className={`text-label font-medium ${
                  profil.bpjsTkAktif ? "text-baik" : "text-samar"
                }`}
              >
                {profil.bpjsTkAktif ? "Aktif" : "Belum tercatat"}
              </span>
            </div>

            <div className="px-4 py-3">
              <p className="text-isi text-teks">Rekening gaji</p>
              <p className="text-label text-samar">{profil.rekeningTersamar}</p>
            </div>
          </div>
        </section>

        {/* Tombol Keluar */}
        <button
          type="button"
          onClick={() => void handleKeluar()}
          className="kartu flex min-h-[48px] w-full items-center justify-center text-isi font-medium text-bahaya active:bg-latar"
        >
          Keluar
        </button>
      </div>

      {/* ============================================================
          Modal Kartu Identitas QR (layar penuh untuk petugas gardu)
          ============================================================ */}
      {modal === "qr" && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-4 sm:items-center"
          onClick={() => setModal(null)}
        >
          <div
            className="kartu w-full max-w-sm space-y-4 p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-label text-samar">PT. Magflow Elektrindo Persada</p>
                <h2 className="text-isi-lg font-semibold text-teks">{profil.nama}</h2>
                <p className="text-label text-teks-2">
                  {profil.jabatan} · NIK {profil.nik}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModal(null)}
                className="min-h-ketuk px-2 text-label text-samar"
              >
                Tutup
              </button>
            </div>

            <div className="flex justify-center rounded-daftar border border-garis bg-white p-4">
              <KodeQr nilai={urlKartu} ukuran={210} />
            </div>

            <div className="daftar text-label">
              <div className="flex justify-between gap-2 px-3.5 py-2.5">
                <span className="text-samar">Proyek hari ini</span>
                <span className="text-right font-medium text-teks">
                  {profil.proyekHariIni?.site ?? "Belum ditugaskan"}
                </span>
              </div>
              {profil.sertifikat.map((s) => (
                <div key={s.jenis} className="flex justify-between gap-2 px-3.5 py-2.5">
                  <span className="text-samar">{s.jenis}</span>
                  <span className={s.berlaku ? "font-medium text-baik" : "font-medium text-bahaya"}>
                    {s.berlaku ? "Berlaku" : "Kedaluwarsa"}
                  </span>
                </div>
              ))}
            </div>

            <Link
              href={`/kartu/${encodeURIComponent(profil.nik)}`}
              className="tombol tombol-kedua w-full text-label"
            >
              Lihat halaman verifikasi QR
            </Link>
          </div>
        </div>
      )}

      {/* ============================================================
          Modal Pindah HP (persetujuan HR)
          ============================================================ */}
      {modal === "pindah_hp" && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-4 sm:items-center"
          onClick={() => setModal(null)}
        >
          <div
            className="kartu w-full max-w-sm space-y-4 p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-isi-lg font-semibold text-teks">Pindah ke HP baru</h2>
              <button
                type="button"
                onClick={() => setModal(null)}
                className="min-h-ketuk px-2 text-label text-samar"
              >
                Tutup
              </button>
            </div>

            {profil.perangkatMenunggu ? (
              <div className="space-y-4">
                <p className="text-isi text-teks-2">
                  Permintaan pindah ke{" "}
                  <span className="font-medium text-teks">{profil.perangkatMenunggu.nama}</span>{" "}
                  sedang menunggu persetujuan HR. Setelah disetujui, HP ini akan keluar otomatis.
                </p>
              </div>
            ) : (
              <form onSubmit={handleKirimPindahHp} className="space-y-3.5">
                <p className="text-label text-teks-2">
                  Ajukan pindah perangkat ke HR. Setelah disetujui, akun di HP ini akan keluar
                  otomatis.
                </p>
                <div>
                  <label className="mb-1 block text-label text-samar">Nama HP baru</label>
                  <input
                    type="text"
                    required
                    value={namaHpBaru}
                    onChange={(e) => setNamaHpBaru(e.target.value)}
                    placeholder="mis. Samsung A55"
                    className="h-12 w-full rounded-tombol border border-garis px-3.5 text-isi focus:border-aksen focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-label text-samar">Alasan pindah HP</label>
                  <input
                    type="text"
                    required
                    value={alasanPindah}
                    onChange={(e) => setAlasanPindah(e.target.value)}
                    placeholder="mis. HP lama rusak / ganti perangkat"
                    className="h-12 w-full rounded-tombol border border-garis px-3.5 text-isi focus:border-aksen focus:outline-none"
                  />
                </div>
                {galatModal && <p className="text-label text-bahaya">{galatModal}</p>}
                <button
                  type="submit"
                  disabled={prosesModal}
                  className="tombol tombol-utama w-full"
                >
                  {prosesModal ? "Mengirim..." : "Kirim permintaan ke HR"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ============================================================
          Modal Ganti PIN & PIN Slip Gaji
          ============================================================ */}
      {(modal === "ganti_pin_lama" ||
        modal === "ganti_pin_baru" ||
        modal === "ganti_pin_ulang" ||
        modal === "slip_pin") && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex flex-col bg-kartu px-5 py-6"
        >
          <button
            type="button"
            onClick={() => {
              setModal(null);
              setPinSementara("");
              setGalatModal(null);
            }}
            className="mb-4 inline-flex min-h-ketuk items-center gap-1 self-start text-label text-samar"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
              <path d="m15 18-6-6 6-6" />
            </svg>
            Batal
          </button>

          {modal === "ganti_pin_lama" && (
            <PapanPin
              judul="Masukkan PIN saat ini"
              galat={galatModal}
              memuat={prosesModal}
              onSelesai={handleCekPinLama}
              tautanBawah={{
                label: "Lupa PIN? Pulihkan lewat WhatsApp",
                onClick: () =>
                  router.push(`/masuk?mode=lupa-pin&hp=${encodeURIComponent(profil.noHp)}`),
              }}
            />
          )}
          {modal === "ganti_pin_baru" && (
            <PapanPin
              judul="Buat PIN baru"
              keterangan="Masukkan 6 angka PIN baru."
              galat={galatModal}
              memuat={prosesModal}
              onSelesai={handlePinBaru}
            />
          )}
          {modal === "ganti_pin_ulang" && (
            <PapanPin
              judul="Ulangi PIN baru"
              keterangan="Masukkan 6 angka yang sama sekali lagi."
              galat={galatModal}
              memuat={prosesModal}
              onSelesai={handleUlangPinBaru}
            />
          )}
          {modal === "slip_pin" && (
            <PapanPin
              judul="Masukkan PIN"
              keterangan="Slip gaji dilindungi dengan PIN 6 angka."
              galat={galatModal}
              memuat={prosesModal}
              onSelesai={handlePinSlip}
            />
          )}
        </div>
      )}

      {/* ============================================================
          Modal Kelola Data Wajah & Persetujuan UU PDP
          ============================================================ */}
      {modal === "kelola_wajah" && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-4 sm:items-center"
          onClick={() => setModal(null)}
        >
          <div
            className="kartu w-full max-w-sm space-y-4 p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-isi-lg font-semibold text-teks">Data wajah dan UU PDP</h2>
              <button
                type="button"
                onClick={() => setModal(null)}
                className="min-h-ketuk px-2 text-label text-samar"
              >
                Tutup
              </button>
            </div>

            <p className="text-label text-teks-2">
              Data wajah disimpan sebagai vektor angka dari 3 sudut (depan, kiri, kanan), bukan
              foto mentah. Sesuai UU PDP No. 27 Tahun 2022, kamu dapat memperbarui atau menarik
              persetujuan kapan saja.
            </p>

            {galatModal && <p className="text-label text-bahaya">{galatModal}</p>}

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => setModal("rekam_wajah")}
                className="tombol tombol-utama w-full"
              >
                Perbarui data wajah (3 sudut)
              </button>
              {profil.persetujuanPdpAt && (
                <button
                  type="button"
                  disabled={prosesModal}
                  onClick={() => void handleTarikPdp()}
                  className="tombol tombol-kedua w-full text-bahaya"
                >
                  {prosesModal
                    ? "Menghapus data wajah..."
                    : "Tarik persetujuan & hapus data wajah"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal info slip gaji (rincian penuh dibangun di Fase 2) */}
      {modal === "slip_info" && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-4 sm:items-center"
          onClick={() => setModal(null)}
        >
          <div
            className="kartu w-full max-w-sm space-y-3 p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-isi-lg font-semibold text-teks">Slip gaji November</h2>
            <p className="text-label text-teks-2">
              PIN terverifikasi. Rincian slip gaji PDF tersedia setelah rekap payroll bulanan dikunci.
            </p>
            <button
              type="button"
              onClick={() => setModal(null)}
              className="tombol tombol-utama w-full"
            >
              Tutup
            </button>
          </div>
        </div>
      )}
    </main>
  );
}

export default function HalamanAkun() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-dvh items-center justify-center bg-latar p-6">
          <div className="garis-memuat h-1 w-32 rounded-full" />
        </main>
      }
    >
      <IsiAkun />
    </Suspense>
  );
}
