import type { D1Database } from "@cloudflare/workers-types";
import {
  buatJwt,
  buatTokenAcak,
  hashSandi,
  NAMA_COOKIE_SESI,
  sha256Hex,
  verifikasiJwt,
  verifikasiSandi,
  type KlaimJwt,
} from "./jwt.ts";

export interface PenggunaAuth {
  id: string;
  email: string;
  user_metadata: Record<string, unknown>;
}

export interface SesiAuth {
  access_token: string;
  refresh_token: string;
  expires_at: number;
}

export interface AdapterCookieAuth {
  ambil(): string | undefined;
  simpan(token: string, maksDetik: number): void;
  hapus(): void;
}

interface BarisAuthUser {
  id: string;
  email: string;
  password_hash: string;
  user_metadata: string;
  token_version: number;
}

function kePengguna(baris: BarisAuthUser): PenggunaAuth {
  let meta: Record<string, unknown> = {};
  try {
    meta = JSON.parse(baris.user_metadata || "{}") as Record<string, unknown>;
  } catch {
    meta = {};
  }
  return { id: baris.id, email: baris.email, user_metadata: meta };
}

class D1AuthAdminClient {
  private readonly db: D1Database;
  private readonly rahasia: string;

  constructor(db: D1Database, rahasia: string) {
    this.db = db;
    this.rahasia = rahasia;
  }

  async getUserById(id: string): Promise<{ data: { user: PenggunaAuth | null }; error: { message: string } | null }> {
    const u = await this.db
      .prepare("SELECT id, email, password_hash, user_metadata, token_version FROM auth_users WHERE id = ? LIMIT 1")
      .bind(id)
      .first<BarisAuthUser>();
    if (!u) return { data: { user: null }, error: { message: "Pengguna tidak ditemukan." } };
    return { data: { user: kePengguna(u) }, error: null };
  }

  async memakaiHash(id: string, hash: string): Promise<boolean> {
    const u = await this.db.prepare("SELECT 1 AS ada FROM auth_users WHERE id = ? AND password_hash = ? LIMIT 1").bind(id, hash).first<{ ada: number }>();
    return Boolean(u);
  }

  async createUser(input: {
    email: string;
    password: string;
    email_confirm?: boolean;
    user_metadata?: Record<string, unknown>;
  }): Promise<{ data: { user: PenggunaAuth | null }; error: { message: string } | null }> {
    try {
      const email = input.email.trim().toLowerCase();
      const ada = await this.db
        .prepare("SELECT id FROM auth_users WHERE lower(email) = lower(?) LIMIT 1")
        .bind(email)
        .first<{ id: string }>();
      if (ada) {
        return { data: { user: null }, error: { message: "Email sudah terdaftar." } };
      }
      const id = crypto.randomUUID();
      const pwHash = await hashSandi(input.password);
      const kini = new Date().toISOString();
      const meta = JSON.stringify(input.user_metadata ?? {});
      await this.db
        .prepare(
          `INSERT INTO auth_users (id, email, password_hash, user_metadata, token_version, created_at, updated_at)
           VALUES (?, ?, ?, ?, 1, ?, ?)`,
        )
        .bind(id, email, pwHash, meta, kini, kini)
        .run();
      return {
        data: { user: { id, email, user_metadata: input.user_metadata ?? {} } },
        error: null,
      };
    } catch (e) {
      return { data: { user: null }, error: { message: e instanceof Error ? e.message : "Gagal membuat akun." } };
    }
  }

  async updateUserById(
    id: string,
    perubahan: {
      email?: string;
      password?: string;
      email_confirm?: boolean;
      user_metadata?: Record<string, unknown>;
    },
  ): Promise<{ data: { user: PenggunaAuth | null }; error: { message: string } | null }> {
    try {
      const u = await this.db
        .prepare("SELECT id, email, password_hash, user_metadata, token_version FROM auth_users WHERE id = ? LIMIT 1")
        .bind(id)
        .first<BarisAuthUser>();
      if (!u) return { data: { user: null }, error: { message: "Pengguna tidak ditemukan." } };

      const emailBaru = perubahan.email ? perubahan.email.trim().toLowerCase() : u.email;
      if (emailBaru !== u.email.toLowerCase()) {
        const bentrok = await this.db
          .prepare("SELECT id FROM auth_users WHERE lower(email) = lower(?) AND id <> ? LIMIT 1")
          .bind(emailBaru, id)
          .first<{ id: string }>();
        if (bentrok) {
          return { data: { user: null }, error: { message: "Email sudah dipakai akun lain." } };
        }
      }

      const pwBaru = perubahan.password ? await hashSandi(perubahan.password) : u.password_hash;
      const versiBaru = perubahan.password ? u.token_version + 1 : u.token_version;
      const metaBaru = perubahan.user_metadata ? JSON.stringify(perubahan.user_metadata) : u.user_metadata;
      const kini = new Date().toISOString();

      await this.db
        .prepare(
          "UPDATE auth_users SET email = ?, password_hash = ?, user_metadata = ?, token_version = ?, updated_at = ? WHERE id = ?",
        )
        .bind(emailBaru, pwBaru, metaBaru, versiBaru, kini, id)
        .run();

      if (perubahan.password) {
        await this.db.prepare("UPDATE auth_sessions SET revoked = 1 WHERE user_id = ?").bind(id).run();
      }

      return {
        data: {
          user: kePengguna({
            id,
            email: emailBaru,
            password_hash: pwBaru,
            user_metadata: metaBaru,
            token_version: versiBaru,
          }),
        },
        error: null,
      };
    } catch (e) {
      return { data: { user: null }, error: { message: e instanceof Error ? e.message : "Gagal memperbarui akun." } };
    }
  }

  /**
   * Mencabut sesi berdasarkan `userId` UUID (mis. saat menonaktifkan karyawan)
   * atau berdasarkan Bearer `accessToken` JWT (mis. `DELETE /api/hp/sesi`).
   */
  async signOut(idAtauToken: string, lingkup?: string): Promise<{ error: null }> {
    void lingkup;
    if (idAtauToken.includes(".")) {
      const klaim = await verifikasiJwt(idAtauToken, this.rahasia);
      if (klaim?.sid) {
        await this.db.prepare("UPDATE auth_sessions SET revoked = 1 WHERE id = ?").bind(klaim.sid).run();
      } else if (klaim?.sub) {
        await this.db.prepare("UPDATE auth_sessions SET revoked = 1 WHERE user_id = ?").bind(klaim.sub).run();
      }
    } else if (idAtauToken) {
      await this.db
        .prepare("UPDATE auth_users SET token_version = token_version + 1, updated_at = ? WHERE id = ?")
        .bind(new Date().toISOString(), idAtauToken)
        .run();
      await this.db.prepare("UPDATE auth_sessions SET revoked = 1 WHERE user_id = ?").bind(idAtauToken).run();
    }
    return { error: null };
  }
}

export class D1AuthClient {
  public readonly admin: D1AuthAdminClient;
  private readonly db: D1Database;
  private readonly rahasia: string;
  private readonly tokenBearer?: string;
  private readonly cookie?: AdapterCookieAuth;

  constructor(
    db: D1Database,
    rahasia: string,
    tokenBearer?: string,
    cookie?: AdapterCookieAuth,
  ) {
    this.db = db;
    this.rahasia = rahasia;
    this.tokenBearer = tokenBearer;
    this.cookie = cookie;
    this.admin = new D1AuthAdminClient(db, rahasia);
  }

  private ambilTokenAktif(tokenOpsional?: string): string | undefined {
    return tokenOpsional || this.tokenBearer || this.cookie?.ambil();
  }

  async getClaims(): Promise<{ data: { claims: KlaimJwt } | null; error: null }> {
    const token = this.ambilTokenAktif();
    if (!token) return { data: null, error: null };
    const klaim = await verifikasiJwt(token, this.rahasia);
    // Setiap token terikat satu sesi di database; tanpa itu tidak bisa dicabut, jadi ditolak.
    if (!klaim?.sid) return { data: null, error: null };

    // Validasi pencabutan sesi / rotasi versi token di D1 agar signOut langsung berlaku.
    const u = await this.db
      .prepare("SELECT token_version FROM auth_users WHERE id = ? LIMIT 1")
      .bind(klaim.sub)
      .first<{ token_version: number }>();
    if (!u || (klaim.ver !== undefined && u.token_version !== klaim.ver)) {
      return { data: null, error: null };
    }
    let duaLangkah = false;
    if (klaim.sid) {
      const s = await this.db
        .prepare("SELECT revoked, expires_at, dua_langkah, dilihat_at FROM auth_sessions WHERE id = ? LIMIT 1")
        .bind(klaim.sid)
        .first<{ revoked: number; expires_at: number; dua_langkah: number; dilihat_at: string | null }>();
      if (!s || s.revoked === 1 || s.expires_at <= Math.floor(Date.now() / 1000)) {
        return { data: null, error: null };
      }
      duaLangkah = s.dua_langkah === 1;
      // Terakhir dipakai, untuk daftar perangkat. Ditulis paling sering tiap 10 menit.
      if (!s.dilihat_at || Date.parse(s.dilihat_at) < Date.now() - 600_000) {
        await this.db.prepare("UPDATE auth_sessions SET dilihat_at = ? WHERE id = ?").bind(new Date().toISOString(), klaim.sid).run();
      }
    }
    return { data: { claims: { ...klaim, duaLangkah } }, error: null };
  }

  async getUser(tokenOpsional?: string): Promise<{
    data: { user: PenggunaAuth | null };
    error: { message: string } | null;
  }> {
    const token = this.ambilTokenAktif(tokenOpsional);
    if (!token) return { data: { user: null }, error: { message: "Tidak ada token sesi." } };
    const klaim = await verifikasiJwt(token, this.rahasia);
    if (!klaim?.sid) return { data: { user: null }, error: { message: "Token sesi kedaluwarsa atau tidak sah." } };

    const u = await this.db
      .prepare("SELECT id, email, password_hash, user_metadata, token_version FROM auth_users WHERE id = ? LIMIT 1")
      .bind(klaim.sub)
      .first<BarisAuthUser>();
    if (!u || (klaim.ver !== undefined && u.token_version !== klaim.ver)) {
      return { data: { user: null }, error: { message: "Sesi sudah dicabut." } };
    }
    if (klaim.sid) {
      const s = await this.db
        .prepare("SELECT revoked, expires_at FROM auth_sessions WHERE id = ? LIMIT 1")
        .bind(klaim.sid)
        .first<{ revoked: number; expires_at: number }>();
      if (!s || s.revoked === 1 || s.expires_at <= Math.floor(Date.now() / 1000)) {
        return { data: { user: null }, error: { message: "Sesi sudah dicabut." } };
      }
    }
    return { data: { user: kePengguna(u) }, error: null };
  }

  async signInWithPassword(input: { email: string; password: string }): Promise<{
    data: { user: PenggunaAuth | null; session: SesiAuth | null };
    error: { message: string } | null;
  }> {
    const email = input.email.trim().toLowerCase();
    const u = await this.db
      .prepare("SELECT id, email, password_hash, user_metadata, token_version FROM auth_users WHERE lower(email) = lower(?) LIMIT 1")
      .bind(email)
      .first<BarisAuthUser>();
    if (!u) {
      return { data: { user: null, session: null }, error: { message: "Email atau kata sandi salah." } };
    }
    const cocok = await verifikasiSandi(input.password, u.password_hash);
    if (!cocok) {
      return { data: { user: null, session: null }, error: { message: "Email atau kata sandi salah." } };
    }

    const sekarang = Math.floor(Date.now() / 1000);
    const durasiJwt = this.cookie ? 60 * 60 * 24 * 7 : 3600; // Cookie web 7 hari; Bearer Android 1 jam + refresh 30 hari
    // Web tidak memperpanjang sesinya, jadi sesinya habis bersama cookie.
    const durasiRefresh = this.cookie ? durasiJwt : 60 * 60 * 24 * 30;
    const sid = crypto.randomUUID();
    const refreshMentah = `${sid}.${buatTokenAcak(32)}`;
    const refreshHash = await sha256Hex(refreshMentah);

    await this.db
      .prepare(
        "INSERT INTO auth_sessions (id, user_id, refresh_token_hash, expires_at, revoked, created_at) VALUES (?, ?, ?, ?, 0, ?)",
      )
      .bind(sid, u.id, refreshHash, sekarang + durasiRefresh, new Date().toISOString())
      .run();

    const exp = sekarang + durasiJwt;
    const accessToken = await buatJwt(
      { sub: u.id, email: u.email, sid, ver: u.token_version, iat: sekarang, exp },
      this.rahasia,
    );

    if (this.cookie) {
      this.cookie.simpan(accessToken, durasiJwt);
    }

    return {
      data: {
        user: kePengguna(u),
        session: { access_token: accessToken, refresh_token: refreshMentah, expires_at: exp },
      },
      error: null,
    };
  }

  async refreshSession(input: { refresh_token: string }): Promise<{
    data: { user: PenggunaAuth | null; session: SesiAuth | null };
    error: { message: string } | null;
  }> {
    const hashLama = await sha256Hex(input.refresh_token);
    const sekarang = Math.floor(Date.now() / 1000);
    const sesi = await this.db
      .prepare(
        "SELECT id, user_id, expires_at, revoked FROM auth_sessions WHERE refresh_token_hash = ? LIMIT 1",
      )
      .bind(hashLama)
      .first<{ id: string; user_id: string; expires_at: number; revoked: number }>();

    if (!sesi || sesi.revoked === 1 || sesi.expires_at <= sekarang) {
      return { data: { user: null, session: null }, error: { message: "Sesi berakhir." } };
    }

    const u = await this.db
      .prepare("SELECT id, email, password_hash, user_metadata, token_version FROM auth_users WHERE id = ? LIMIT 1")
      .bind(sesi.user_id)
      .first<BarisAuthUser>();
    if (!u) {
      return { data: { user: null, session: null }, error: { message: "Pengguna tidak ditemukan." } };
    }

    const refreshBaru = `${sesi.id}.${buatTokenAcak(32)}`;
    const hashBaru = await sha256Hex(refreshBaru);
    const expRefreshBaru = sekarang + 60 * 60 * 24 * 30;
    await this.db
      .prepare("UPDATE auth_sessions SET refresh_token_hash = ?, expires_at = ?, dilihat_at = ? WHERE id = ?")
      .bind(hashBaru, expRefreshBaru, new Date().toISOString(), sesi.id)
      .run();

    const expJwt = sekarang + 3600;
    const accessToken = await buatJwt(
      { sub: u.id, email: u.email, sid: sesi.id, ver: u.token_version, iat: sekarang, exp: expJwt },
      this.rahasia,
    );

    return {
      data: {
        user: kePengguna(u),
        session: { access_token: accessToken, refresh_token: refreshBaru, expires_at: expJwt },
      },
      error: null,
    };
  }

  /** Menandai sesi web ini sudah lolos kode dua langkah. Token dari aplikasi HP tidak pernah ditandai. */
  async tandaiDuaLangkah(tokenOpsional?: string): Promise<void> {
    const token = this.ambilTokenAktif(tokenOpsional);
    const klaim = token ? await verifikasiJwt(token, this.rahasia) : null;
    if (klaim?.sid) await this.db.prepare("UPDATE auth_sessions SET dua_langkah = 1 WHERE id = ?").bind(klaim.sid).run();
  }

  async signOut(): Promise<{ error: null }> {
    const token = this.ambilTokenAktif();
    if (token) {
      const klaim = await verifikasiJwt(token, this.rahasia);
      if (klaim?.sid) {
        await this.db.prepare("UPDATE auth_sessions SET revoked = 1 WHERE id = ?").bind(klaim.sid).run();
      }
    }
    this.cookie?.hapus();
    return { error: null };
  }
}

export { NAMA_COOKIE_SESI };
