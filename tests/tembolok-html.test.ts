import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { bolehTembolok, buangSalinan, kosongkanMemori, sajikanHalaman } from "../lib/cloudflare/tembolok-html.ts";

const SESI = "magflow_sesi";
const minta = (jalur: string, kepala: Record<string, string> = {}, method = "GET") => new Request(`https://x.id${jalur}`, { method, headers: kepala });
function kvPalsu() {
  const isi = new Map<string, string>();
  let tulis = 0;
  return {
    isi, tulis: () => tulis,
    get: async (k: string) => (isi.has(k) ? JSON.parse(isi.get(k)!) : null),
    put: async (k: string, v: string) => { tulis++; isi.set(k, v); },
    list: async ({ prefix }: { prefix: string }) => ({ keys: [...isi.keys()].filter((k) => k.startsWith(prefix)).map((name) => ({ name })) }),
    delete: async (k: string) => { isi.delete(k); },
  };
}
function alat(kv: ReturnType<typeof kvPalsu>, sajikan: (r: Request) => Promise<Response>, versi = "v1") {
  const tunggu: Promise<unknown>[] = [];
  return { a: { kv: kv as never, versi, ctx: { waitUntil: (p: Promise<unknown>) => void tunggu.push(p) }, sajikan }, beres: () => Promise.all(tunggu) };
}
const html = (t: string, kepala: Record<string, string> = {}) => new Response(t, { headers: { "content-type": "text/html; charset=utf-8", ...kepala } });
beforeEach(() => kosongkanMemori());

test("hanya halaman publik tanpa sesi yang memakai salinan", () => {
  for (const j of ["/", "/tentang", "/proyek", "/proyek/p-12", "/layanan/plts", "/kontak"]) assert.equal(bolehTembolok(minta(j), SESI), true, j);
  for (const j of ["/kantor", "/kantor/tim", "/portal", "/investor", "/portal-masuk", "/api/sehat", "/?x=1", "/proyek/a/b", "/tentang/", "/kantor/../portal"]) assert.equal(bolehTembolok(minta(j), SESI), false, j);
  assert.equal(bolehTembolok(minta("/", { cookie: "a=1; magflow_sesi=abc" }), SESI), false);
  assert.equal(bolehTembolok(minta("/", { cookie: "a=1; tema=x" }), SESI), true);
  assert.equal(bolehTembolok(minta("/", { rsc: "1" }), SESI), false);
  assert.equal(bolehTembolok(minta("/", {}, "POST"), SESI), false);
});

test("kunjungan kedua tidak menyusun ulang, dan rilis baru tidak memakai salinan lama", async () => {
  const kv = kvPalsu();
  let n = 0;
  const { a, beres } = alat(kv, async () => html(`isi ${++n}`));
  assert.equal(await (await sajikanHalaman(minta("/"), a)).text(), "isi 1");
  assert.equal(await (await sajikanHalaman(minta("/"), a)).text(), "isi 1");
  await beres();
  kosongkanMemori();
  const dariKv = await sajikanHalaman(minta("/"), a);
  assert.equal(await dariKv.text(), "isi 1");
  assert.equal(dariKv.headers.get("x-salinan"), "simpan");
  assert.equal(n, 1);
  assert.equal(await (await sajikanHalaman(minta("/"), { ...a, versi: "v2" })).text(), "isi 2");
});

test("salinan yang tua tetap dikirim lalu disusun ulang di belakang", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: 1_000_000 });
  const kv = kvPalsu();
  let n = 0;
  const { a, beres } = alat(kv, async () => html(`isi ${++n}`));
  await sajikanHalaman(minta("/"), a);
  t.mock.timers.setTime(1_000_000 + 61_000);
  assert.equal(await (await sajikanHalaman(minta("/"), a)).text(), "isi 1");
  await beres();
  assert.equal(await (await sajikanHalaman(minta("/"), a)).text(), "isi 2");
});

test("halaman yang sama tidak ditulis berulang ke penyimpanan", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: 1_000_000 });
  const kv = kvPalsu();
  const { a, beres } = alat(kv, async () => html("tetap"));
  for (let i = 0; i < 5; i++) {
    t.mock.timers.setTime(1_000_000 + i * 120_000);
    await sajikanHalaman(minta("/"), a);
    await beres();
  }
  assert.equal(kv.tulis(), 1);
});

test("galat, pengalihan, dan balasan bercookie tidak disimpan", async () => {
  for (const res of [() => new Response("x", { status: 500, headers: { "content-type": "text/html" } }), () => new Response("x", { status: 404, headers: { "content-type": "text/html" } }), () => html("x", { "set-cookie": "a=1" })]) {
    const kv = kvPalsu();
    let n = 0;
    const { a, beres } = alat(kv, async () => (n++, res()));
    await sajikanHalaman(minta("/"), a);
    await sajikanHalaman(minta("/"), a);
    await beres();
    assert.equal(kv.isi.size, 0);
    assert.equal(n, 2);
  }
});

test("cookie pengunjung tidak ikut saat menyusun salinan, dan perubahan isi situs membuangnya", async () => {
  const kv = kvPalsu();
  let cookie: string | null = "belum";
  let n = 0;
  const { a, beres } = alat(kv, async (r) => ((cookie = r.headers.get("cookie")), html(`isi ${++n}`)));
  await sajikanHalaman(minta("/", { cookie: "lain=1" }), a);
  await beres();
  assert.equal(cookie, null);
  await buangSalinan(kv as never);
  assert.equal(kv.isi.size, 0);
  assert.equal(await (await sajikanHalaman(minta("/"), a)).text(), "isi 2");
});
