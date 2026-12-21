import type { KlienCloudflare } from "@/lib/cloudflare/client";
import { PROYEK_LIST, type ProyekItem } from "@/components/situs/data";

/**
 * Konten situs publik yang bisa diedit dari Panel Kantor (menu Situs web).
 * Nilai yang belum pernah diedit memakai bawaan di bawah, jadi situs tetap tampil walau tabel kosong.
 */

export interface KontenHero {
  judul_id: string;
  judul_en: string;
  sub_id: string;
  sub_en: string;
  kartu_judul_id: string;
  kartu_judul_en: string;
  kartu_isi_id: string;
  kartu_isi_en: string;
  kartu_tautan: string;
  video: string;
  poster: string;
}
export interface KontenPernyataan {
  id: string;
  en: string;
}
export interface KontenKontak {
  wa: string;
  telepon: string;
  email: string;
  alamat: string;
}
export interface KontenDokumen {
  compro: string;
}
export interface KontenSitus {
  hero: KontenHero;
  pernyataan: KontenPernyataan;
  kontak: KontenKontak;
  dokumen: KontenDokumen;
}

export const KONTEN_BAWAAN: KontenSitus = {
  hero: {
    judul_id: "Lapisan daya\nuntuk jaringan Indonesia.",
    judul_en: "The power layer\nfor Indonesia’s grid.",
    sub_id: "Gardu induk, pengujian, dan PLTS industri — selesai tepat jadwal di seluruh Indonesia.",
    sub_en: "Substations, testing and industrial solar — delivered on schedule across Indonesia.",
    kartu_judul_id: "Lihat pengujian",
    kartu_judul_en: "Explore testing",
    kartu_isi_id: "Setiap peralatan dicek sebelum dinyalakan.",
    kartu_isi_en: "Every device checked before it goes live.",
    kartu_tautan: "/tc",
    video: "/assets/hero-gardu.mp4",
    poster: "/assets/generated/img-e58d3287bac51485.jpg",
  },
  pernyataan: {
    id: "PT. Magflow Elektrindo Persada melaksanakan instalasi gardu induk 70–500 kV, pengujian proteksi terkalibrasi standar IEC dan SPLN, serta pembangkit surya industri di seluruh Indonesia tepat jadwal.",
    en: "PT. Magflow Elektrindo Persada executes 70–500 kV substation installations, calibrated IEC and SPLN protection testing, and industrial solar plants across Indonesia on schedule.",
  },
  kontak: {
    wa: "6281210616143",
    telepon: "+62 812-1061-6143",
    email: "magflow.e.persada@gmail.com",
    alamat: "Jl. Cangkuang Cikalong, Kab. Bandung, Jawa Barat",
  },
  dokumen: {
    compro: "/assets/docs/company-profile-magflow-elektrindo-persada.pdf",
  },
};

export const KUNCI_KONTEN = Object.keys(KONTEN_BAWAAN) as (keyof KontenSitus)[];

/** URL publik untuk berkas situs yang diunggah dari panel (prefiks `situs/`). */
export const urlMediaSitus = (path: string | null | undefined) => (!path ? "" : path.startsWith("/") || path.startsWith("http") ? path : `/api/publik/media?path=${encodeURIComponent(path)}`);

export async function muatKontenSitus(db: KlienCloudflare): Promise<KontenSitus> {
  const hasil: KontenSitus = structuredClone(KONTEN_BAWAAN);
  try {
    const { data } = await db.from("site_content").select("kunci, nilai");
    for (const r of data ?? []) {
      const k = r.kunci as keyof KontenSitus;
      if (!(k in hasil) || !r.nilai || typeof r.nilai !== "object") continue;
      for (const [f, v] of Object.entries(r.nilai as Record<string, unknown>)) {
        if (typeof v === "string" && v.trim() && f in hasil[k]) (hasil[k] as unknown as Record<string, string>)[f] = v;
      }
    }
  } catch {
    // Tabel belum ada (migrasi belum jalan): pakai bawaan.
  }
  hasil.hero.video = urlMediaSitus(hasil.hero.video);
  hasil.hero.poster = urlMediaSitus(hasil.hero.poster);
  hasil.dokumen.compro = urlMediaSitus(hasil.dokumen.compro);
  return hasil;
}

export interface ProyekSitusBaris {
  id: string;
  kategori: ProyekItem["cat"];
  judul_id: string;
  judul_en: string | null;
  desk_id: string;
  desk_en: string | null;
  klien: string;
  tahun: string;
  label: string;
  tags: string[];
  foto_url: string | null;
  urutan: number;
  tampil: boolean;
  sorotan: boolean;
}

const RASIO: ProyekItem["ratio"][] = ["tall", "mid", "short"];
const LABEL_KAT: Record<ProyekItem["cat"], string> = { hv: "Gardu Induk", solar: "Solar PV", maint: "Pemeliharaan", install: "Instalasi", ongoing: "Berjalan" };

export function keProyekItem(r: ProyekSitusBaris, i: number): ProyekItem {
  return {
    id: `cms-${r.id}`,
    cat: r.kategori,
    badge: r.label || LABEL_KAT[r.kategori],
    year: r.tahun,
    client: r.klien,
    img: urlMediaSitus(r.foto_url) || "/assets/generated/img-e58d3287bac51485.jpg",
    ratio: RASIO[i % 3],
    tags: r.tags ?? [],
    idText: { title: r.judul_id, desc: r.desk_id },
    enText: { title: r.judul_en || r.judul_id, desc: r.desk_en || r.desk_id },
  };
}

/** Proyek situs dari panel (tampil, urut) di depan daftar bawaan. */
export async function muatProyekSitus(db: KlienCloudflare): Promise<{ semua: ProyekItem[]; sorotan: string[] }> {
  try {
    const { data } = await db.from("site_projects").select("*").eq("tampil", true).order("urutan").order("created_at", { ascending: false });
    const rows = (data ?? []) as unknown as ProyekSitusBaris[];
    const cms = rows.map(keProyekItem);
    return { semua: [...cms, ...PROYEK_LIST], sorotan: rows.filter((r) => r.sorotan).map((r) => `cms-${r.id}`) };
  } catch {
    return { semua: PROYEK_LIST, sorotan: [] };
  }
}
