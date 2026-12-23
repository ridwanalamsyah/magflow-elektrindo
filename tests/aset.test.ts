import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { AWALAN_SKRIP, sajikanSkrip } from "../lib/cloudflare/aset.ts";

/** Tiruan penyaji berkas Cloudflare: hanya bentuk baku yang dijawab 200, selain itu dialihkan. */
const penyaji = async (r: Request) => {
  const p = new URL(r.url).pathname;
  const baku = "/_next/static/chunks/app/(situs)/proyek/%5Bid%5D/page-1.js";
  if (p === baku) return new Response("isi");
  if (decodeURIComponent(p) === decodeURIComponent(baku)) return new Response(null, { status: 307, headers: { location: baku } });
  return new Response(null, { status: 404 });
};

test("skrip halaman tersaji langsung untuk semua penulisan tanda kurung", async () => {
  for (const p of ["(situs)/proyek/[id]", "%28situs%29/proyek/%5Bid%5D", "(situs)/proyek/%5Bid%5D"]) {
    const r = await sajikanSkrip(new Request(`https://contoh.id${AWALAN_SKRIP}${p}/page-1.js`), penyaji);
    assert.equal(r.status, 200, p);
  }
  assert.equal((await sajikanSkrip(new Request(`https://contoh.id${AWALAN_SKRIP}tidak-ada.js`), penyaji)).status, 404);
});

test("skrip halaman dilewatkan ke worker", () => {
  assert.match(readFileSync("wrangler.jsonc", "utf8"), new RegExp(`"run_worker_first": \\["${AWALAN_SKRIP}\\*"\\]`));
});
