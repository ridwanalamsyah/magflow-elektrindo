import { DurableObject } from "cloudflare:workers";
import type { DurableObjectState } from "@cloudflare/workers-types";
import { DAFTAR_SQL_SEED, DAFTAR_SQL_SKEMA } from "./sql-bundle.ts";

/**
 * Cloudflare SQLite-backed Durable Object (`MagflowSqliteDO`):
 * Menjalankan engine SQLite native Cloudflare (`ctx.storage.sql` — engine yang sama dengan D1)
 * lengkap dengan seluruh 69 tabel, indeks unik, kolom generated, trigger penjaga integritas,
 * dan inisialisasi data awal otomatis saat pertama kali menyala.
 */
export class MagflowSqliteDO extends DurableObject<CloudflareEnv> {
  protected declare ctx: DurableObjectState;
  private sudahSiap = false;

  constructor(ctx: DurableObjectState, env: CloudflareEnv) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => {
      this.pastikanSkema();
    });
  }

  private pastikanSkema() {
    if (this.sudahSiap) return;
    const sql = this.ctx.storage.sql;
    try {
      sql.exec("PRAGMA foreign_keys = ON;");
    } catch {
      // Abaikan bila runtime sudah mengatur foreign_keys secara bawaan
    }

    const cek = sql
      .exec<{ ada: number }>(
        "SELECT COUNT(*) AS ada FROM sqlite_master WHERE type = 'table' AND name = 'profil_perusahaan'",
      )
      .toArray();

    if ((cek[0]?.ada ?? 0) === 0) {
      this.ctx.storage.transactionSync(() => {
        for (const stmt of DAFTAR_SQL_SKEMA) {
          sql.exec(stmt);
        }
        for (const stmt of DAFTAR_SQL_SEED) {
          sql.exec(stmt);
        }
      });
    }
    this.sudahSiap = true;
  }

  async fetch(request: Request): Promise<Response> {
    this.pastikanSkema();
    try {
      this.ctx.storage.sql.exec("PRAGMA foreign_keys = ON;");
    } catch {
      // Abaikan
    }

    try {
      const body = (await request.json()) as {
        sql: string;
        params?: unknown[];
        mode?: "all" | "first" | "run";
      };
      const normParams = (body.params ?? []).map((p) => {
        if (p === undefined) return null;
        if (p instanceof Uint8Array) {
          return p.buffer.slice(p.byteOffset, p.byteOffset + p.byteLength);
        }
        return p;
      });

      const cursor = this.ctx.storage.sql.exec(body.sql, ...normParams);
      if (body.mode === "run") {
        // Konsumsi kursor bila statement memiliki RETURNING, lalu kembalikan jumlah perubahan
        cursor.toArray();
        return Response.json({ ok: true, changes: cursor.rowsWritten });
      }
      const rows = cursor.toArray();
      if (body.mode === "first") {
        return Response.json({ ok: true, row: rows[0] ?? null });
      }
      return Response.json({ ok: true, results: rows });
    } catch (e) {
      const pesan = e instanceof Error ? e.message : String(e);
      return Response.json({ ok: false, error: `D1_ERROR: ${pesan}` }, { status: 400 });
    }
  }
}
