import { config, type core } from "zod";

/** Nama isian di pesan galat: `namaPerangkat` menjadi "nama perangkat". */
const sebut = (path: PropertyKey[] | undefined) => {
  const nama = (path ?? []).filter((x) => typeof x === "string").at(-1) as string | undefined;
  return nama ? nama.replace(/([A-Z])/g, " $1").replace(/_/g, " ").toLowerCase() : "";
};

/** Pesan bawaan validasi dalam bahasa sehari-hari. Pesan yang ditulis khusus di skema tetap didahulukan. */
export function pesanIsian(i: core.$ZodRawIssue): string {
  const n = sebut(i.path as PropertyKey[] | undefined);
  const isian = n ? `Isian ${n}` : "Isian";
  if (i.code === "too_small") return `${isian} terlalu ${i.origin === "string" || i.origin === "array" ? "pendek" : "kecil"}.`;
  if (i.code === "too_big") return `${isian} terlalu ${i.origin === "string" || i.origin === "array" ? "panjang" : "besar"}.`;
  if (i.code === "invalid_format") return `Format ${n || "isian"} tidak sesuai.`;
  return n ? `Isian belum lengkap: ${n}.` : "Isian belum lengkap.";
}

config({ customError: pesanIsian });
