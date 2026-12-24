/** Peran sesuai enum app_role di supabase/migrations. */
export const PERAN = [
  "teknisi",
  "site_lead",
  "hse",
  "pm",
  "finance",
  "hr",
  "direktur",
  "klien",
] as const;

export type Peran = (typeof PERAN)[number];

export const LABEL_PERAN: Record<Peran, string> = {
  teknisi: "Teknisi dan helper",
  site_lead: "Site lead",
  hse: "HSE",
  pm: "Project manager",
  finance: "Finance",
  hr: "HR",
  direktur: "Direktur (admin)",
  klien: "Klien",
};

/** Peran global (project_id null di user_roles). */
export const PERAN_GLOBAL: Peran[] = ["finance", "hr", "direktur"];

/** Area aplikasi yang dibuka per peran. */
export const AREA: Record<"hp" | "kantor" | "portal", Peran[]> = {
  hp: ["teknisi", "site_lead", "hse", "pm", "direktur"],
  kantor: ["hse", "pm", "finance", "hr", "direktur"],
  portal: ["klien"],
};
