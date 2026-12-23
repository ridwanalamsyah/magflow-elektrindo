import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import { hapusFotoAbsenLama } from "../lib/server/retensi.ts";

const HARI = 86_400_000;

test("semua foto absen lewat 90 hari dihapus walau ribuan, yang baru tetap ada", async () => {
  const sql = new DatabaseSync(":memory:");
  sql.exec("CREATE TABLE attendance (id TEXT PRIMARY KEY, foto_url TEXT, created_at TEXT)");
  const isi = new Map<string, number>();
  const catat = sql.prepare("INSERT INTO attendance VALUES (?, ?, ?)");
  for (let i = 0; i < 1300; i++) {
    const umur = i < 1200 ? 100 : 10;
    isi.set(`absen/x/${i}.jpg`, Date.now() - umur * HARI);
    catat.run(String(i), `absen/x/${i}.jpg`, new Date(Date.now() - umur * HARI).toISOString());
  }
  for (let i = 0; i < 1100; i++) isi.set(`absen/yatim/${i}.jpg`, Date.now() - (i % 2 ? 200 : 1) * HARI);
  isi.set("laporan/lama.jpg", 0);
  const db = {
    prepare: (q: string) => ({
      bind: (...p: string[]) => ({
        all: async () => ({ results: sql.prepare(q).all(...p) }),
        run: async () => sql.prepare(q).run(...p),
      }),
    }),
  };
  const media = {
    delete: async (k: string[]) => k.forEach((x) => isi.delete(x)),
    list: async ({ prefix, limit, cursor }: { prefix: string; limit: number; cursor?: string }) => {
      const semua = [...isi].filter(([k]) => k.startsWith(prefix) && (!cursor || k > cursor)).sort(([a], [b]) => (a < b ? -1 : 1));
      const objects = semua.slice(0, limit).map(([key, t]) => ({ key, uploaded: new Date(t) }));
      return { objects, truncated: semua.length > limit, cursor: objects.at(-1)?.key };
    },
  };
  await hapusFotoAbsenLama(db as never, media as never);
  assert.equal([...isi.keys()].filter((k) => k.startsWith("absen/x/")).length, 100);
  assert.equal([...isi.keys()].filter((k) => k.startsWith("absen/yatim/")).length, 550);
  assert.ok(isi.has("laporan/lama.jpg"));
  assert.equal((sql.prepare("SELECT count(*) n FROM attendance WHERE foto_url IS NOT NULL").get() as { n: number }).n, 100);
});

test("kunci 2FA dan sidik sandi tidak tersalin ke catatan perubahan", async () => {
  const { isiAudit } = await import("../lib/cloudflare/rpc.ts");
  const isi = isiAudit({ employee_id: "a", rahasia: "JBSW", kode_cadangan: ["x"], aktif: true, dalam: { password_hash: "h", pin_hash: "p" } });
  assert.deepEqual(JSON.parse(isi!), { employee_id: "a", aktif: true, dalam: {} });
  assert.equal(isiAudit(null), null);
});
