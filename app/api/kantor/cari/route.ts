import { NextResponse } from "next/server";
import { bacaKonteks, PERAN_KANTOR, punyaPeranGlobal, tangani, wajibInternal, wajibPeran } from "@/lib/server/konteks";

export const dynamic = "force-dynamic";

/** Pencarian cepat Panel Kantor (Ctrl+K): karyawan, proyek, tagihan. Dibaca dengan JWT pengguna, jadi RLS berlaku. */
export const GET = tangani(async (req: Request) => {
  const ctx = await bacaKonteks(req);
  wajibInternal(ctx);
  wajibPeran(ctx, PERAN_KANTOR);
  // Buang karakter yang bermakna di filter PostgREST.
  const q = (new URL(req.url).searchParams.get("q") ?? "").replace(/[%*,()\\]/g, " ").trim().slice(0, 60);
  if (q.length < 2) return NextResponse.json({ ok: true, data: [] });
  const pola = `*${q}*`;

  const [kar, pro, tag] = await Promise.all([
    ctx.sb.from("employees").select("id, nama, jabatan").eq("aktif", true).ilike("nama", pola).limit(5),
    ctx.sb.from("projects").select("id, kode, nama, klien").or(`nama.ilike.${pola},kode.ilike.${pola},klien.ilike.${pola}`).limit(5),
    punyaPeranGlobal(ctx, ["finance", "direktur"])
      ? ctx.sb.from("invoices").select("id, nomor, keterangan, status, batal_at, kontrak_id").ilike("nomor", pola).limit(5)
      : Promise.resolve({ data: [] as { id: string; nomor: string; keterangan: string | null; status: string; batal_at: string | null; kontrak_id: string | null }[] }),
  ]);

  const data = [
    ...(kar.data ?? []).map((r) => ({
      jenis: "Karyawan",
      judul: r.nama as string,
      sub: (r.jabatan as string | null) ?? "",
      href: `/kantor/tim?q=${encodeURIComponent(r.nama as string)}`,
    })),
    ...(pro.data ?? []).map((r) => ({
      jenis: "Proyek",
      judul: r.nama as string,
      sub: [r.kode, r.klien].filter(Boolean).join(" · "),
      href: `/kantor/proyek/${r.id}`,
    })),
    ...(tag.data ?? []).map((r) => ({
      jenis: "Tagihan",
      judul: r.nomor as string,
      sub: [(r.keterangan as string | null) ?? "", r.batal_at ? "dibatalkan" : r.status].filter(Boolean).join(" · "),
      href: r.kontrak_id ? `/kantor/keuangan/kontrak/${r.kontrak_id}` : "/kantor/keuangan",
    })),
  ];
  return NextResponse.json({ ok: true, data });
});
