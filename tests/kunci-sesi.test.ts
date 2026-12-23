import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import type { D1Database } from "@cloudflare/workers-types";
import { kunciDariDatabase, kunciLayak } from "../lib/cloudflare/rahasia.ts";

test("kunci yang pernah tertulis di repo, kosong, atau pendek ditolak", () => {
  for (const k of [undefined, "", "pendek", "magflow-dev-secret-cloudflare-lokal-minimal-32-byte", "ganti-dengan-kunci-acak-minimal-32-karakter-produksi"]) {
    assert.equal(kunciLayak(k), null);
  }
  const acak = "x9".repeat(20);
  assert.equal(kunciLayak(acak), acak);
});

test("tanpa AUTH_SECRET, kunci acak dibuat sekali dan dipakai bersama", async () => {
  const s = new DatabaseSync(":memory:");
  s.exec("CREATE TABLE _magflow_meta (k TEXT PRIMARY KEY, v TEXT)");
  const stmt = (sql: string, p: string[] = []) => ({
    bind: (...a: string[]) => stmt(sql, a),
    first: async () => s.prepare(sql).get(...p) ?? null,
    run: async () => s.prepare(sql).run(...p),
  });
  const db = { prepare: (q: string) => stmt(q) } as unknown as D1Database;
  const [a, b] = await Promise.all([kunciDariDatabase(db), kunciDariDatabase(db)]);
  assert.equal(a, b);
  assert.ok(a.length >= 48);
  assert.equal((s.prepare("SELECT count(*) n FROM _magflow_meta").get() as { n: number }).n, 1);
});

test("tidak ada kunci sesi cadangan di kode yang menandatangani sesi", () => {
  const akar = path.resolve(import.meta.dirname, "..", "lib");
  for (const f of readdirSync(akar, { recursive: true, encoding: "utf8" }).filter((x) => x.endsWith(".ts"))) {
    assert.doesNotMatch(readFileSync(path.join(akar, f), "utf8"), /AUTH_SECRET\s*\?\?\s*["'`]/, f);
  }
});
