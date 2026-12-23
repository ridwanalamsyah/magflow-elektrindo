// Memecah APK rilis menjadi potongan di public/unduh/bagian dan memperbarui jumlah serta ukurannya di lib/versi-aplikasi.ts.
// Pakai: npm run pecah-apk -- /lokasi/magflow-fieldops.apk
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";

const isi = readFileSync(process.argv[2]);
const POTONG = 15 * 1024 * 1024;
const dir = "public/unduh/bagian";
rmSync(dir, { recursive: true, force: true });
mkdirSync(dir, { recursive: true });
const jumlah = Math.ceil(isi.length / POTONG);
for (let i = 0; i < jumlah; i++) writeFileSync(`${dir}/${i + 1}.bin`, isi.subarray(i * POTONG, (i + 1) * POTONG));
const f = "lib/versi-aplikasi.ts";
const lama = readFileSync(f, "utf8");
writeFileSync(f, lama.replace(/bagian: \d+/, `bagian: ${jumlah}`).replace(/ukuran: \d+/, `ukuran: ${isi.length}`));
console.log(`${jumlah} potongan, ${isi.length} byte`);
