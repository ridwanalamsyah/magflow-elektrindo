"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { TombolTahan } from "@/components/tombol-tahan";
import { CekApd } from "@/components/cek-apd";
import { PindaiWajah, type HasilPindaiWajah } from "@/components/pindai-wajah";
import { LayarSukses } from "@/components/layar-sukses";
import { StatusSinkron } from "@/components/status-sinkron";
import { formatJam, formatTanggal, singkatanZona } from "@/lib/format";
import {
  ambilOffsetJamServer,
  evaluasiLokasi,
  type HasilCekLokasi,
  type TitikLokasi,
} from "@/lib/lokasi";
import {
  ambilDataAbsen,
  catatLokasiPalsu,
  simpanAbsen,
  type DataLayarAbsen,
  type HasilSimpanAbsen,
  type IdApd,
} from "@/lib/absen/layanan";

type ModeTab = "masuk" | "pulang";
type Alur = "utama" | "apd" | "wajah" | "sukses";
type SimulasiGps = "otomatis" | "dalam" | "luar" | "palsu";

export default function HalamanAbsen() {
  const [data, setData] = useState<DataLayarAbsen | null>(null);
  const [tab, setTab] = useState<ModeTab>("masuk");
  const [alur, setAlur] = useState<Alur>("utama");

  // Jam server (sinkron lewat /api/waktu)
  const [offsetServerMs, setOffsetServerMs] = useState(0);
  const [jamDariServer, setJamDariServer] = useState(false);
  const [kiniMs, setKiniMs] = useState(() => Date.now());

  // GPS & geofence
  const [posisi, setPosisi] = useState<TitikLokasi | null>(null);
  const posisiSebelumnyaRef = useRef<TitikLokasi | null>(null);
  const [galatGps, setGalatGps] = useState<string | null>(null);
  const [alasanLuarArea, setAlasanLuarArea] = useState("");
  const anomaliTercatatRef = useRef<string | null>(null);

  // Simulasi uji lapangan (khusus mode demo ketika belum ada GPS / Supabase)
  const [simulasiGps, setSimulasiGps] = useState<SimulasiGps>("otomatis");
  const [simulasiOffline, setSimulasiOffline] = useState(false);

  // State alur cek APD -> pindai wajah -> hasil simpan
  const [hasilApd, setHasilApd] = useState<Record<IdApd, boolean> | null>(null);
  const [hasilWajah, setHasilWajah] = useState<HasilPindaiWajah | null>(null);
  const [hasilSimpan, setHasilSimpan] = useState<HasilSimpanAbsen | null>(null);
  const [galatSimpan, setGalatSimpan] = useState<string | null>(null);

  const muat = useCallback(async () => {
    const [d, jam] = await Promise.all([ambilDataAbsen(), ambilOffsetJamServer()]);
    setData(d);
    setOffsetServerMs(jam.offsetMs);
    setJamDariServer(jam.dariServer);
    if (d.sudahMasukHariIni && !d.sudahPulangHariIni) {
      setTab("pulang");
    }
  }, []);

  useEffect(() => {
    void muat();
  }, [muat]);

  // Detak jam setiap 5 detik menggunakan offset jam server
  useEffect(() => {
    const t = setInterval(() => setKiniMs(Date.now()), 5000);
    return () => clearInterval(t);
  }, []);

  // Pantau GPS asli perangkat (atau simulasi saat di mode demo)
  useEffect(() => {
    if (!data) return;

    if (data.modeDemo && simulasiGps !== "otomatis") {
      setGalatGps(null);
      const { lat, lng } = data.site;
      const titik: TitikLokasi =
        simulasiGps === "dalam"
          ? { lat: lat + 0.00028, lng: lng + 0.00026, akurasi: 9, waktuMs: Date.now() }
          : simulasiGps === "luar"
            ? { lat: lat + 0.0022, lng: lng + 0.0018, akurasi: 11, waktuMs: Date.now() }
            : { lat: lat + 0.0001, lng: lng + 0.0001, akurasi: 0, waktuMs: Date.now() };
      setPosisi(titik);
      return;
    }

    if (!navigator.geolocation) {
      if (data.modeDemo) {
        setPosisi({
          lat: data.site.lat + 0.00028,
          lng: data.site.lng + 0.00026,
          akurasi: 9,
          waktuMs: Date.now(),
        });
      } else {
        setGalatGps("Perangkat tidak mendukung GPS.");
      }
      return;
    }

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        setGalatGps(null);
        const baru: TitikLokasi = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          akurasi: pos.coords.accuracy,
          waktuMs: pos.timestamp || Date.now(),
          altitude: pos.coords.altitude,
          altitudeAccuracy: pos.coords.altitudeAccuracy,
          speed: pos.coords.speed,
        };
        setPosisi((prev) => {
          if (prev) posisiSebelumnyaRef.current = prev;
          return baru;
        });
      },
      () => {
        if (data.modeDemo) {
          // Di PC/browser tanpa izin GPS, gunakan titik contoh dalam area (42 m) agar alur tetap bisa diuji.
          setPosisi({
            lat: data.site.lat + 0.00028,
            lng: data.site.lng + 0.00026,
            akurasi: 9,
            waktuMs: Date.now(),
          });
        } else {
          setGalatGps("Aktifkan izin lokasi GPS untuk melakukan absen.");
        }
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 12000 },
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [data, simulasiGps]);

  const hasilLokasi: HasilCekLokasi | null = useMemo(() => {
    if (!data || !posisi) return null;
    return evaluasiLokasi(
      posisi,
      { lat: data.site.lat, lng: data.site.lng, radiusM: data.site.radiusM },
      posisiSebelumnyaRef.current,
      data.modeDemo && simulasiGps === "palsu",
    );
  }, [data, posisi, simulasiGps]);

  // Catat lokasi palsu secara otomatis bila terdeteksi
  useEffect(() => {
    if (!data || !posisi || !hasilLokasi || hasilLokasi.valid || !hasilLokasi.anomali) return;
    const kunci = `${hasilLokasi.anomali}:${Math.round(posisi.lat * 10000)}:${Math.round(posisi.lng * 10000)}`;
    if (anomaliTercatatRef.current === kunci) return;
    anomaliTercatatRef.current = kunci;
    void catatLokasiPalsu({
      employeeId: data.employeeId,
      siteId: data.site.id,
      alasan: hasilLokasi.anomali,
      lat: posisi.lat,
      lng: posisi.lng,
      akurasi: posisi.akurasi,
      detail: hasilLokasi.pesanAnomali ?? hasilLokasi.anomali,
    });
  }, [data, posisi, hasilLokasi]);

  const waktuSekarang = useMemo(() => new Date(kiniMs + offsetServerMs), [kiniMs, offsetServerMs]);

  const durasiKerjaTeks = useMemo(() => {
    if (!data?.ringkasanPulang.waktuMasukIso) return "Belum ada absen masuk";
    const diffMenit = Math.max(
      0,
      Math.round((waktuSekarang.getTime() - new Date(data.ringkasanPulang.waktuMasukIso).getTime()) / 60000),
    );
    const jam = Math.floor(diffMenit / 60);
    const menit = diffMenit % 60;
    return `${jam} jam ${menit} menit`;
  }, [data, waktuSekarang]);

  if (!data) {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-3 p-6">
        <div className="garis-memuat h-1 w-32 rounded-full" />
        <p className="text-label text-samar">Memuat lokasi kerja...</p>
      </main>
    );
  }

  const zona = data.site.zonaWaktu;
  const offlineAktif = simulasiOffline || (typeof navigator !== "undefined" && !navigator.onLine);
  const diLuarArea = Boolean(hasilLokasi?.valid && !hasilLokasi.dalamArea);
  const bolehMulaiAbsen =
    Boolean(posisi && hasilLokasi?.valid) && (!diLuarArea || alasanLuarArea.trim().length >= 5);

  async function handleSelesaiPindai(resWajah: HasilPindaiWajah) {
    if (!data || !posisi || !hasilLokasi || !hasilApd) return;
    setGalatSimpan(null);
    setHasilWajah(resWajah);
    const simpan = await simpanAbsen({
      employeeId: data.employeeId,
      siteId: data.site.id,
      jenis: tab,
      lat: posisi.lat,
      lng: posisi.lng,
      akurasi: posisi.akurasi,
      jarakM: hasilLokasi.jarakM,
      dalamArea: hasilLokasi.dalamArea,
      alasanLuarArea: diLuarArea ? alasanLuarArea : undefined,
      wajahCocok: resWajah.wajahCocok,
      skorWajah: resWajah.skorWajah,
      perluPeriksaHr: resWajah.perluPeriksaHr,
      apd: hasilApd,
      fotoBlob: resWajah.fotoBlob,
      offline: offlineAktif,
      waktuServerPerkiraan: waktuSekarang.toISOString(),
    });
    if (!simpan.ok) {
      setGalatSimpan(simpan.galat ?? "Gagal mengirim absen.");
      setAlur("utama");
      return;
    }
    setHasilSimpan(simpan);
    setAlur("sukses");
    void muat();
  }

  // Langkah 1 dari 2: Cek APD
  if (alur === "apd") {
    return (
      <CekApd
        onBatal={() => setAlur("utama")}
        onLanjut={(apd) => {
          setHasilApd(apd);
          setAlur("wajah");
        }}
      />
    );
  }

  // Langkah 2 dari 2: Pindai wajah & tes kedip
  if (alur === "wajah") {
    return (
      <PindaiWajah
        infoWatermark={{
          waktuTeks: `${formatJam(waktuSekarang, zona)} ${singkatanZona(zona)} · ${formatTanggal(waktuSekarang, zona, { day: "numeric", month: "short", year: "numeric" })}`,
          namaSite: data.site.nama,
          lat: posisi?.lat,
          lng: posisi?.lng,
          offline: offlineAktif,
        }}
        onKembali={() => setAlur("apd")}
        onSelesai={handleSelesaiPindai}
      />
    );
  }

  // Layar sukses (pita biru #0E1A33 + gelombang logo)
  if (alur === "sukses" && hasilSimpan && hasilWajah && hasilLokasi) {
    const jamTeks = formatJam(hasilSimpan.waktuResmiIso, zona);
    const detikTeks = new Intl.DateTimeFormat("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      timeZone: zona,
    }).format(new Date(hasilSimpan.waktuResmiIso));

    const judulWajah = hasilWajah.wajahCocok
      ? `Wajah cocok ${hasilWajah.skorWajah}%`
      : `Wajah ${hasilWajah.skorWajah}% — ditandai untuk diperiksa HR`;

    const barisJarak = hasilLokasi.dalamArea
      ? `${hasilLokasi.jarakM} m dari titik pusat, APD 4 dari 4`
      : `${hasilLokasi.jarakM} m di luar area — menunggu persetujuan site lead`;

    const statusKirim = hasilSimpan.offline
      ? "Tersimpan di HP (offline), dikirim otomatis saat sinyal kembali"
      : `Terkirim ke server ${detikTeks}`;

    return (
      <LayarSukses
        judul={tab === "masuk" ? "Kamu sudah masuk" : "Kamu sudah pulang"}
        subjudul={
          hasilSimpan.offline
            ? `${jamTeks} ${singkatanZona(zona)} menurut jam HP (tanpa sinyal), ${data.site.nama}.`
            : `${jamTeks} ${singkatanZona(zona)} menurut jam server, ${data.site.nama}.`
        }
        rincian={{
          judul: judulWajah,
          barisKedua: barisJarak,
          statusTeks: statusKirim,
          statusJenis:
            hasilSimpan.offline || hasilSimpan.statusPersetujuan === "menunggu" || hasilSimpan.perluPeriksaHr
              ? "peringatan"
              : "baik",
        }}
        tombolUtama={{ label: "Kembali ke beranda", href: "/beranda" }}
        tautanKedua={
          tab === "masuk"
            ? { label: "Isi laporan harian sekarang", href: "/beranda" }
            : { label: "Lihat akun dan kartu QR", href: "/akun" }
        }
      />
    );
  }

  // Posisi titik teknisi pada visual peta geofence (radius lingkaran = 52 px)
  const rasioPeta = hasilLokasi
    ? Math.min(1.45, hasilLokasi.jarakM / Math.max(1, data.site.radiusM))
    : 0;
  const titikX = 160 + Math.cos(hasilLokasi?.sudutRad ?? -0.7) * (rasioPeta * 50);
  const titikY = 74 + Math.sin(hasilLokasi?.sudutRad ?? -0.7) * (rasioPeta * 50);

  return (
    <main className="min-h-dvh bg-latar pb-10">
      {/* Header M-Absen (hal-02) */}
      <header className="sticky top-0 z-10 flex h-13 items-center justify-between border-b border-garis bg-kartu px-2 pr-4">
        <div className="flex items-center gap-1">
          <Link
            href="/beranda"
            aria-label="Kembali ke beranda"
            className="flex h-11 w-11 items-center justify-center rounded-tombol text-samar active:bg-latar"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
              <path d="m15 18-6-6 6-6" />
            </svg>
          </Link>
          <h1 className="text-isi font-medium text-teks">Absen</h1>
        </div>
        <StatusSinkron paksaOffline={simulasiOffline} />
      </header>

      <div className="space-y-4 px-4 pt-4">
        {/* Jam server & informasi shift */}
        <section className="flex items-end justify-between">
          <div>
            <p className="text-label text-samar">
              {formatTanggal(waktuSekarang, zona)}
            </p>
            <p className="text-[34px] leading-tight font-semibold tracking-tight text-teks tabular-nums">
              {formatJam(waktuSekarang, zona)}
            </p>
            {!jamDariServer && (
              <p className="text-[12px] text-peringatan">Memakai jam HP (offline)</p>
            )}
          </div>
          <div className="text-right">
            <p className="text-label font-medium text-teks">{data.site.shiftNama}</p>
            <p className="text-label text-samar">
              {data.site.shiftMulai} sampai {data.site.shiftSelesai}
            </p>
          </div>
        </section>

        {/* Segmented control: Masuk | Pulang */}
        <div
          role="tablist"
          aria-label="Jenis absen"
          className="grid grid-cols-2 rounded-daftar bg-[#E4E4E7]/80 p-1"
        >
          {(["masuk", "pulang"] as const).map((item) => {
            const aktif = tab === item;
            return (
              <button
                key={item}
                type="button"
                role="tab"
                aria-selected={aktif}
                onClick={() => setTab(item)}
                className={`min-h-[40px] rounded-[9px] text-isi font-medium transition-colors ${
                  aktif ? "bg-kartu text-teks shadow-xs" : "text-teks-2"
                }`}
              >
                {item === "masuk" ? "Masuk" : "Pulang"}
              </button>
            );
          })}
        </div>

        {galatSimpan && (
          <div role="alert" className="rounded-daftar border border-bahaya/30 bg-[#FEF2F2] p-3 text-label text-bahaya">
            {galatSimpan}
          </div>
        )}

        {/* Kartu peta geofence (hal-02) */}
        <section className="kartu overflow-hidden">
          <div className="relative h-[148px] w-full bg-[#EDF2F7]">
            <svg viewBox="0 0 320 148" className="h-full w-full" aria-label="Peta radius area kerja">
              {/* Jalan grid samar */}
              <path d="M0 44 L320 86 M0 118 L320 100 M92 0 L122 148 M234 0 L212 148" stroke="#FFFFFF" strokeWidth="6" />
              <path d="M0 16 L320 34" stroke="#FFFFFF" strokeWidth="3" />
              {/* Lingkaran geofence site */}
              <circle
                cx="160"
                cy="74"
                r="52"
                fill="rgba(21, 73, 154, 0.12)"
                stroke="#15499A"
                strokeWidth="1.5"
                strokeDasharray="4 4"
              />
              {/* Titik pusat site */}
              <circle cx="160" cy="74" r="4" fill="#18181B" />
              <text x="160" y="92" textAnchor="middle" fontSize="10" fill="#52525B" fontFamily="Inter, sans-serif">
                {data.site.nama.replace("150 kV ", "")}
              </text>
              {/* Titik posisi teknisi */}
              {posisi && (
                <g>
                  <circle
                    cx={titikX}
                    cy={titikY}
                    r="9"
                    fill={
                      !hasilLokasi?.valid
                        ? "rgba(185, 28, 28, 0.25)"
                        : hasilLokasi.dalamArea
                          ? "rgba(21, 73, 154, 0.25)"
                          : "rgba(154, 88, 0, 0.25)"
                    }
                  />
                  <circle
                    cx={titikX}
                    cy={titikY}
                    r="4.5"
                    fill={
                      !hasilLokasi?.valid
                        ? "#B91C1C"
                        : hasilLokasi.dalamArea
                          ? "#15499A"
                          : "#9A5800"
                    }
                    stroke="#FFFFFF"
                    strokeWidth="1.5"
                  />
                </g>
              )}
            </svg>
          </div>

          <div className="space-y-3 p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-0.5">
                <p className="text-isi font-semibold text-teks">
                  {galatGps
                    ? "Lokasi tidak tersedia"
                    : !hasilLokasi
                      ? "Mencari titik GPS..."
                      : !hasilLokasi.valid
                        ? "Lokasi ditolak"
                        : hasilLokasi.dalamArea
                          ? "Di dalam area kerja"
                          : "Di luar area kerja"}
                </p>
                <p className="text-label text-teks-2">
                  {galatGps
                    ? galatGps
                    : !hasilLokasi || !posisi
                      ? "Pastikan GPS aktif dan berada di area terbuka."
                      : !hasilLokasi.valid
                        ? hasilLokasi.pesanAnomali
                        : `${hasilLokasi.jarakM} m dari titik pusat, batas ${data.site.radiusM} m. GPS asli, akurasi ${Math.round(posisi.akurasi)} m.`}
                </p>
              </div>

              {hasilLokasi && (
                <span
                  className={`shrink-0 rounded-md px-2.5 py-1 text-[12px] font-medium ${
                    !hasilLokasi.valid
                      ? "bg-[#FEE2E2] text-bahaya"
                      : hasilLokasi.dalamArea
                        ? "bg-[#E8F5EC] text-baik"
                        : "bg-[#FEF3C7] text-peringatan"
                  }`}
                >
                  {!hasilLokasi.valid ? "Ditolak" : hasilLokasi.dalamArea ? "Siap" : "Luar area"}
                </span>
              )}
            </div>

            {/* Alasan wajib bila di luar radius site */}
            {diLuarArea && (
              <div className="space-y-1.5 border-t border-garis pt-3">
                <label htmlFor="alasan-luar" className="block text-label font-medium text-teks">
                  Alasan absen di luar area (wajib)
                </label>
                <input
                  id="alasan-luar"
                  type="text"
                  value={alasanLuarArea}
                  onChange={(e) => setAlasanLuarArea(e.target.value)}
                  placeholder="mis. survei lahan tambahan di sisi timur gardu"
                  className="h-12 w-full rounded-tombol border border-garis bg-kartu px-3.5 text-isi focus:border-aksen focus:outline-none"
                />
                <p className="text-[12px] text-peringatan">
                  Absen di luar radius akan berstatus menunggu persetujuan site lead.
                </p>
              </div>
            )}
          </div>
        </section>

        {/* Ringkasan sebelum absen pulang (PRD 1.2) */}
        {tab === "pulang" && (
          <section className="space-y-1.5">
            <h2 className="px-1 text-label text-samar">Ringkasan sebelum pulang</h2>
            <div className="daftar">
              <div className="flex items-center justify-between px-4 py-3">
                <span className="text-isi text-teks">Jam kerja hari ini</span>
                <span className="text-label font-medium text-teks">{durasiKerjaTeks}</span>
              </div>
              <div className="flex items-center justify-between px-4 py-3">
                <span className="text-isi text-teks">Laporan harian</span>
                <span
                  className={`text-label font-medium ${
                    data.ringkasanPulang.laporanHarianTerkirim ? "text-baik" : "text-peringatan"
                  }`}
                >
                  {data.ringkasanPulang.laporanHarianTerkirim ? "Sudah dikirim" : "Belum dikirim"}
                </span>
              </div>
              <div className="px-4 py-3">
                <div className="flex items-center justify-between">
                  <span className="text-isi text-teks">Alat yang masih dipinjam</span>
                  <span className="text-label text-samar">
                    {data.ringkasanPulang.alatDipinjam.length} alat
                  </span>
                </div>
                {data.ringkasanPulang.alatDipinjam.map((alat) => (
                  <p key={alat.nama} className="mt-1 text-label text-teks-2">
                    {alat.nama} · {alat.batasKembali}
                  </p>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Tombol tahan untuk absen masuk / pulang */}
        <section className="space-y-2">
          <TombolTahan
            label={tab === "masuk" ? "Tahan untuk absen masuk" : "Tahan untuk absen pulang"}
            labelMenahan="Tahan sebentar..."
            disabled={!bolehMulaiAbsen}
            onSelesai={() => {
              setGalatSimpan(null);
              setAlur("apd");
            }}
          />
          <p className="px-2 text-center text-label text-samar">
            Ditahan sebentar agar tidak terkirim tanpa sengaja. Setelah ini cek APD dan foto wajah.
          </p>
        </section>

        {/* Riwayat Minggu ini (hal-02) */}
        <section className="space-y-1.5 pt-1">
          <h2 className="px-1 text-label text-samar">Minggu ini</h2>
          <div className="daftar">
            {data.mingguIni.map((baris) => (
              <div
                key={baris.hari}
                className="flex min-h-[48px] items-center justify-between gap-3 px-4 py-3"
              >
                <div className="flex items-center gap-3">
                  <span className="w-10 text-isi font-semibold text-teks">{baris.hari}</span>
                  <span className="text-isi text-teks-2">{baris.keterangan}</span>
                </div>
                <span
                  className={`shrink-0 rounded-md px-2 py-0.5 text-[12px] font-medium ${
                    baris.jenisStatus === "baik"
                      ? "bg-[#E8F5EC] text-baik"
                      : baris.jenisStatus === "aksen"
                        ? "bg-aksen/10 text-aksen"
                        : baris.jenisStatus === "peringatan"
                          ? "bg-[#FEF3C7] text-peringatan"
                          : "bg-latar text-samar"
                  }`}
                >
                  {baris.labelStatus}
                </span>
              </div>
            ))}
          </div>
          <p className="px-1 text-label text-samar">{data.ringkasanBulan}</p>
        </section>

        {/* Panel simulasi khusus mode uji lokal (tidak muncul jika Supabase terhubung) */}
        {data.modeDemo && (
          <details className="kartu p-3.5 text-label text-teks-2">
            <summary className="cursor-pointer font-medium text-teks">
              Simulasi kondisi lapangan (mode uji lokal)
            </summary>
            <div className="mt-3 space-y-2.5">
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    ["dalam", "Dalam area (42 m)"],
                    ["luar", "Luar area (312 m)"],
                    ["palsu", "GPS palsu (mock)"],
                    ["otomatis", "GPS perangkat"],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setSimulasiGps(id)}
                    className={`min-h-[40px] rounded-tombol border px-2.5 text-label ${
                      simulasiGps === id
                        ? "border-aksen bg-aksen/10 font-medium text-aksen"
                        : "border-garis bg-kartu text-teks-2"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <label className="flex min-h-[40px] cursor-pointer items-center gap-2.5 rounded-tombol border border-garis px-3">
                <input
                  type="checkbox"
                  checked={simulasiOffline}
                  onChange={(e) => setSimulasiOffline(e.target.checked)}
                  className="h-4 w-4 accent-[#15499A]"
                />
                <span>Simulasi tanpa sinyal (simpan ke antrean offline)</span>
              </label>
            </div>
          </details>
        )}
      </div>
    </main>
  );
}
