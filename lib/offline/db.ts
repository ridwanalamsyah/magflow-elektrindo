import Dexie, { type EntityTable } from "dexie";

/**
 * Penyimpanan lokal di HP (IndexedDB lewat Dexie).
 * Semua data yang dibuat tanpa sinyal (absen, laporan, foto, insiden, SOS)
 * masuk ke `antrean` dan dikirim otomatis saat sinyal kembali.
 */

/** Status sinkron yang selalu terlihat di HP (PRD › Offline dan jaringan). */
export type StatusSinkron = "tersimpan" | "dikirim" | "terkirim" | "gagal";

export type TabelTujuan =
  | "attendance"
  | "apd_checks"
  | "daily_reports"
  | "incidents"
  | "sos_events"
  | "requests";

export interface ItemAntrean {
  id: string; // uuid dibuat di HP, juga dipakai sebagai id baris di server
  tabel: TabelTujuan;
  data: Record<string, unknown>;
  dibuat: number; // epoch ms, jam HP
  status: StatusSinkron;
  percobaan: number;
  galat?: string;
}

export interface FotoLokal {
  id: string;
  antreanId: string; // milik item antrean mana
  bucket: "foto-absen" | "foto-laporan" | "foto-insiden";
  path: string; // <employee_id>/<tanggal>/<uuid>.jpg
  blob: Blob;
  status: StatusSinkron;
}

/** Salinan vektor wajah di HP agar pencocokan absen tetap jalan tanpa sinyal. */
export interface WajahLokal {
  sudut: "depan" | "kiri" | "kanan";
  embedding: number[];
  dibuat: string;
}

class DbLokal extends Dexie {
  antrean!: EntityTable<ItemAntrean, "id">;
  foto!: EntityTable<FotoLokal, "id">;
  wajah!: EntityTable<WajahLokal, "sudut">;

  constructor() {
    super("magflow");
    this.version(1).stores({
      antrean: "id, status, tabel, dibuat",
      foto: "id, antreanId, status",
    });
    this.version(2).stores({
      antrean: "id, status, tabel, dibuat",
      foto: "id, antreanId, status",
      wajah: "sudut",
    });
  }
}

export const dbLokal = new DbLokal();
