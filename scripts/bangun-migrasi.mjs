// Membangkitkan cloudflare/sql-migrasi.ts dari cloudflare/migrations/0002_*.sql dst.
// 0001 (skema dasar) tetap lewat sql-bundle.ts. Jalankan: node scripts/bangun-migrasi.mjs
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const dir = "cloudflare/migrations";
const berkas = readdirSync(dir).filter((f) => /^\d{4}_.+\.sql$/.test(f) && !f.startsWith("0001_")).sort();
const migrasi = berkas.map((f) => {
  const isi = readFileSync(join(dir, f), "utf8")
    .split("\n")
    .filter((b) => !b.trim().startsWith("--"))
    .join("\n");
  // Pemecah di bawah memisah di akhir baris, jadi satu trigger harus ditulis dalam satu baris.
  if (isi.split("\n").some((b) => /CREATE\s+TRIGGER/i.test(b) && !/\bEND;\s*$/i.test(b))) throw new Error(`${f}: tulis trigger dalam satu baris`);
  const sql = isi.split(/;\s*\n/).map((s) => s.trim().replace(/;$/, "")).filter(Boolean).map((s) => `${s};`);
  return { id: f.replace(/\.sql$/, ""), sql };
});
const keluaran = `// Berkas ini dibangkitkan oleh scripts/bangun-migrasi.mjs dari cloudflare/migrations/0002+ — jangan diedit manual.
export const MIGRASI: readonly { id: string; sql: readonly string[] }[] = ${JSON.stringify(migrasi, null, 2)};
`;
writeFileSync("cloudflare/sql-migrasi.ts", keluaran);
console.log(migrasi.map((m) => `${m.id}: ${m.sql.length} pernyataan`).join("\n"));
