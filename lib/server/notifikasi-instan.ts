import { getCloudflareContext } from "@opennextjs/cloudflare";

interface KonfigNotif {
  siteUrl: string;
  telegramToken?: string;
  telegramChatId?: string;
  fonnteToken?: string;
  whatsappApiUrl?: string;
  whatsappApiToken?: string;
  waTujuan: string;
  resendApiKey?: string;
  emailTujuan: string;
  emailDari: string;
  webhookUrl?: string;
}

async function bacaKonfigNotif(): Promise<{ konfig: KonfigNotif; waitUntil?: (p: Promise<unknown>) => void }> {
  let env: Partial<CloudflareEnv> = {};
  let waitUntil: ((p: Promise<unknown>) => void) | undefined;
  try {
    const ctx = await getCloudflareContext({ async: true });
    env = (ctx.env ?? {}) as Partial<CloudflareEnv>;
    if (ctx.ctx && typeof ctx.ctx.waitUntil === "function") {
      waitUntil = (p) => ctx.ctx.waitUntil(p);
    }
  } catch {
    // Fallback ke process.env saat pengujian lokal
  }

  const baca = (k: keyof CloudflareEnv): string | undefined => {
    const v = (env[k] as string | undefined) ?? process.env[k];
    return typeof v === "string" && v.trim() ? v.trim() : undefined;
  };

  return {
    waitUntil,
    konfig: {
      siteUrl: (baca("NEXT_PUBLIC_SITE_URL") ?? "https://magflow.ridwanalamsyah122.workers.dev").replace(
        /\/+$/,
        "",
      ),
      telegramToken: baca("TELEGRAM_BOT_TOKEN"),
      telegramChatId: baca("TELEGRAM_CHAT_ID"),
      fonnteToken: baca("FONNTE_TOKEN"),
      whatsappApiUrl: baca("WHATSAPP_API_URL"),
      whatsappApiToken: baca("WHATSAPP_API_TOKEN"),
      waTujuan: baca("NOTIF_WA_TUJUAN") ?? "6281210616143",
      resendApiKey: baca("RESEND_API_KEY"),
      emailTujuan: baca("NOTIF_EMAIL_TUJUAN") ?? "magflow.e.persada@gmail.com",
      emailDari: baca("RESEND_FROM_EMAIL") ?? "PT. Magflow Elektrindo Persada <onboarding@resend.dev>",
      webhookUrl: baca("WEBHOOK_NOTIFIKASI_URL"),
    },
  };
}

async function pancarkanKeSaluran(
  konfig: KonfigNotif,
  muatan: {
    jenis: "prospek_baru" | "lamaran_baru";
    judul: string;
    pesanTeks: string;
    tautanPanel: string;
    balasKe?: string | null;
    detail: Record<string, unknown>;
  },
): Promise<void> {
  const tugas: Promise<unknown>[] = [];
  const teksLengkap = `${muatan.judul}\n\n${muatan.pesanTeks}\n\nBuka Panel Kantor: ${konfig.siteUrl}${muatan.tautanPanel}`;

  // 1. Telegram Bot API
  if (konfig.telegramToken && konfig.telegramChatId) {
    tugas.push(
      fetch(`https://api.telegram.org/bot${konfig.telegramToken}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: konfig.telegramChatId,
          text: teksLengkap,
          disable_web_page_preview: true,
        }),
        signal: AbortSignal.timeout(4000),
      }).catch(() => null),
    );
  }

  // 2. WhatsApp Fonnte Gateway
  if (konfig.fonnteToken) {
    tugas.push(
      fetch("https://api.fonnte.com/send", {
        method: "POST",
        headers: {
          Authorization: konfig.fonnteToken,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          target: konfig.waTujuan,
          message: teksLengkap,
        }),
        signal: AbortSignal.timeout(4000),
      }).catch(() => null),
    );
  }

  // 3. WhatsApp Generic Gateway (`WHATSAPP_API_URL` + `WHATSAPP_API_TOKEN`)
  if (konfig.whatsappApiUrl) {
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (konfig.whatsappApiToken) headers.Authorization = `Bearer ${konfig.whatsappApiToken}`;
    tugas.push(
      fetch(konfig.whatsappApiUrl, {
        method: "POST",
        headers,
        body: JSON.stringify({
          to: konfig.waTujuan,
          target: konfig.waTujuan,
          message: teksLengkap,
          text: teksLengkap,
        }),
        signal: AbortSignal.timeout(4000),
      }).catch(() => null),
    );
  }

  // 4. Resend Email API
  if (konfig.resendApiKey) {
    tugas.push(
      fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${konfig.resendApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: konfig.emailDari,
          to: [konfig.emailTujuan],
          subject: muatan.judul,
          text: teksLengkap,
          ...(muatan.balasKe ? { reply_to: muatan.balasKe } : {}),
        }),
        signal: AbortSignal.timeout(8000),
      })
        .then((r) => { if (!r.ok) console.error("Email pemberitahuan ditolak", r.status); })
        .catch(() => console.error("Email pemberitahuan gagal terkirim")),
    );
  }

  // 5. Generic Webhook (Slack / Discord / n8n / Zapier / Custom)
  if (konfig.webhookUrl) {
    tugas.push(
      fetch(konfig.webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jenis: muatan.jenis,
          judul: muatan.judul,
          content: teksLengkap,
          text: teksLengkap,
          tautan: `${konfig.siteUrl}${muatan.tautanPanel}`,
          detail: muatan.detail,
          waktu: new Date().toISOString(),
        }),
        signal: AbortSignal.timeout(4000),
      }).catch(() => null),
    );
  }

  if (tugas.length > 0) {
    await Promise.allSettled(tugas);
  }
}

export async function kirimNotifikasiProspek(info: {
  id: string;
  sumber: string;
  nama: string;
  perusahaan?: string | null;
  noHp: string;
  email?: string | null;
  layanan?: string | null;
  ringkasan: string;
  estimasiNilai?: number | null;
}): Promise<void> {
  const { konfig, waitUntil } = await bacaKonfigNotif();
  const baris = [
    `Nama: ${info.nama}${info.perusahaan ? ` (${info.perusahaan})` : ""}`,
    `WhatsApp: ${info.noHp}`,
    info.email ? `Email: ${info.email}` : null,
    info.layanan ? `Layanan: ${info.layanan}` : `Sumber: ${info.sumber}`,
    info.estimasiNilai ? `Estimasi: Rp${Number(info.estimasiNilai).toLocaleString("id-ID")}` : null,
    `Ringkasan: ${info.ringkasan}`,
  ]
    .filter(Boolean)
    .join("\n");

  const janji = pancarkanKeSaluran(konfig, {
    jenis: "prospek_baru",
    judul: `[Magflow] Prospek Baru — ${info.nama}${info.perusahaan ? ` · ${info.perusahaan}` : ""}`,
    pesanTeks: baris,
    tautanPanel: "/kantor/penjualan",
    balasKe: info.email,
    detail: info,
  });

  if (waitUntil) waitUntil(janji);
  else void janji;
}

export async function kirimNotifikasiLamaran(info: {
  id: string;
  nama: string;
  noHp: string;
  domisili: string;
  posisi?: string | null;
  punyaAk3: boolean;
}): Promise<void> {
  const { konfig, waitUntil } = await bacaKonfigNotif();
  const baris = [
    `Pelamar: ${info.nama}`,
    `WhatsApp: ${info.noHp}`,
    `Domisili: ${info.domisili}`,
    info.posisi ? `Posisi/Pengalaman: ${info.posisi}` : null,
    `Sertifikat AK3 Listrik: ${info.punyaAk3 ? "Ada" : "Belum"}`,
  ]
    .filter(Boolean)
    .join("\n");

  const janji = pancarkanKeSaluran(konfig, {
    jenis: "lamaran_baru",
    judul: `[Magflow HR] Lamaran Baru — ${info.nama} (${info.domisili})`,
    pesanTeks: baris,
    tautanPanel: "/kantor/rekrutmen",
    detail: info,
  });

  if (waitUntil) waitUntil(janji);
  else void janji;
}
