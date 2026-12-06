"use client";

export type FolderMedia = "absen" | "laporan" | "insiden" | "tbm" | "reimburse" | "bast" | "dokumen";

/**
 * Mengunggah Blob foto (hasil kompresi & watermark) ke Supabase Storage lewat /api/media/upload.
 * Bila perangkat sedang tanpa sinyal, mengembalikan fallback data URL sementara agar tetap masuk antrean offline.
 */
export async function unggahBlobKeCloud(
  blob: Blob,
  folder: FolderMedia,
  namaFile = "foto.jpg",
): Promise<{ url: string; cloud: boolean; kb: number }> {
  const kb = Math.max(1, Math.round(blob.size / 1024));
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return { url: URL.createObjectURL(blob), cloud: false, kb };
  }

  try {
    const fd = new FormData();
    fd.append("file", blob, namaFile);
    fd.append("folder", folder);

    const res = await fetch("/api/media/upload", {
      method: "POST",
      body: fd,
    });
    if (res.ok) {
      const json = (await res.json()) as { ok?: boolean; url?: string };
      if (json.ok && json.url) {
        return { url: json.url, cloud: true, kb };
      }
    }
  } catch {
    // Fallback ke objek lokal jika koneksi terputus saat mengunggah
  }

  return { url: URL.createObjectURL(blob), cloud: false, kb };
}
