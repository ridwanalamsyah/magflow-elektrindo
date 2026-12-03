"use client";

import { useEffect, useState } from "react";
import { bacaState23, ubahState23, type StateFase23 } from "@/lib/fase23/store";
import { useBahasa } from "@/lib/bahasa";

/** Layar W-Sistem (Keamanan 2FA web, bahasa ID/EN, WhatsApp ringkasan 18.00, cadangan data) — hal-41. */
export default function HalamanSistemKantor() {
  const { bahasa, setBahasa, t } = useBahasa();
  const [state, setState] = useState<StateFase23 | null>(null);
  const [tab, setTab] = useState<"keamanan" | "wa" | "data">("keamanan");

  useEffect(() => {
    const muat = () => setState(bacaState23());
    muat();
    window.addEventListener("magflow-sync-fase23", muat);
    return () => window.removeEventListener("magflow-sync-fase23", muat);
  }, []);

  if (!state) return null;

  function toggle(kunci: keyof StateFase23["sistem"]) {
    setState(
      ubahState23((s) => ({
        ...s,
        sistem: { ...s.sistem, [kunci]: !s.sistem[kunci] },
      })),
    );
  }

  return (
    <main className="space-y-5">
      <div>
        <h1 className="text-judul font-semibold text-teks">Sistem dan integrasi</h1>
        <p className="text-label text-samar">
          Keamanan masuk (verifikasi dua langkah web), WhatsApp otomatis 18.00, dan cadangan data.
        </p>
      </div>

      <div className="inline-flex rounded-tombol bg-[#E4E4E7]/80 p-1">
        {(
          [
            ["keamanan", "Keamanan"],
            ["wa", "WhatsApp"],
            ["data", "Data"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`min-h-[36px] rounded-[7px] px-4 text-label font-medium ${
              tab === id ? "bg-kartu text-teks shadow-xs" : "text-teks-2"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "keamanan" && (
        <section className="kartu divide-y divide-garis text-label">
          <div className="flex items-center justify-between gap-4 px-5 py-4">
            <div>
              <p className="text-isi font-semibold text-teks">Verifikasi dua langkah (2FA)</p>
              <p className="text-samar">Wajib untuk semua pengguna web kantor via WhatsApp / authenticator.</p>
            </div>
            <button
              type="button"
              onClick={() => toggle("verifikasi2fa")}
              className={`rounded-tombol px-3.5 py-1.5 font-medium ${
                state.sistem.verifikasi2fa ? "bg-[#E8F5EC] text-baik" : "bg-latar text-samar"
              }`}
            >
              {state.sistem.verifikasi2fa ? "Wajib · Aktif" : "Nonaktif"}
            </button>
          </div>
          <div className="flex items-center justify-between px-5 py-4">
            <div><p className="text-isi font-medium text-teks">Keluar otomatis</p><p className="text-samar">Sesi web kantor idle 30 menit</p></div>
            <span className="font-medium text-baik">Aktif</span>
          </div>
          <div className="flex items-center justify-between px-5 py-4">
            <div><p className="text-isi font-medium text-teks">Masuk dari negara lain</p><p className="text-samar">Diblokir otomatis untuk seluruh akun</p></div>
            <span className="font-medium text-baik">Aktif</span>
          </div>
          <div className="flex items-center justify-between gap-4 px-5 py-4">
            <div>
              <p className="text-isi font-semibold text-teks">{t("Bahasa aplikasi", "Application language")}</p>
              <p className="text-samar">{t("Pilih Bahasa Indonesia atau English", "Switch between Indonesian and English")}</p>
            </div>
            <div className="inline-flex rounded-tombol bg-[#E4E4E7]/80 p-1">
              {(["id", "en"] as const).map((kode) => (
                <button
                  key={kode}
                  type="button"
                  onClick={() => setBahasa(kode)}
                  className={`min-h-[32px] rounded-[7px] px-3 text-[12px] font-medium ${
                    bahasa === kode ? "bg-kartu text-teks shadow-xs" : "text-teks-2"
                  }`}
                >
                  {kode === "id" ? "Indonesia" : "English"}
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {tab === "wa" && (
        <section className="kartu divide-y divide-garis text-label">
          <div className="flex items-center justify-between gap-4 px-5 py-4">
            <div>
              <p className="text-isi font-semibold text-teks">Ringkasan harian 18.00 ke Direktur & PM</p>
              <p className="text-samar">Terkirim otomatis setiap hari kerja tanpa diklik via WhatsApp Business API.</p>
            </div>
            <button
              type="button"
              onClick={() => toggle("ringkasanWa18")}
              className={`rounded-tombol px-3.5 py-1.5 font-medium ${
                state.sistem.ringkasanWa18 ? "bg-[#E8F5EC] text-baik" : "bg-latar text-samar"
              }`}
            >
              {state.sistem.ringkasanWa18 ? "Otomatis · Aktif" : "Nonaktif"}
            </button>
          </div>
          <div className="flex items-center justify-between px-5 py-4">
            <div><p className="text-isi font-medium text-teks">Pengingat laporan harian 17.00</p><p className="text-samar">Dikirim ke teknisi yang belum mengirim laporan</p></div>
            <span className="font-medium text-baik">Aktif</span>
          </div>
        </section>
      )}

      {tab === "data" && (
        <section className="kartu divide-y divide-garis text-label">
          <div className="flex items-center justify-between px-5 py-4">
            <div><p className="text-isi font-semibold text-teks">Cadangan data harian otomatis</p><p className="text-samar">Disimpan 30 hari, terakhir hari ini 02.00 WIB</p></div>
            <span className="font-medium text-baik">Aktif</span>
          </div>
          <div className="flex items-center justify-between px-5 py-4">
            <div><p className="text-isi font-medium text-teks">Retensi foto absen 90 hari (UU PDP)</p><p className="text-samar">Dihapus otomatis lewat fungsi hapus_foto_absen_lama()</p></div>
            <span className="font-medium text-baik">Aktif</span>
          </div>
        </section>
      )}
    </main>
  );
}
