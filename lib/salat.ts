/**
 * Waktu salat astronomis dengan parameter Kementerian Agama RI:
 * Subuh 20°, Isya 18°, Asar mazhab Syafi'i (bayangan = 1x), ihtiyath +2 menit.
 * Hasil berupa "HH.mm" di zona waktu site (WIB/WITA/WIT).
 */

const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;

function posisiMatahari(jd: number) {
  const d = jd - 2451545.0;
  const g = (357.529 + 0.98560028 * d) % 360;
  const q = (280.459 + 0.98564736 * d) % 360;
  const L = (q + 1.915 * Math.sin(rad(g)) + 0.02 * Math.sin(rad(2 * g))) % 360;
  const e = 23.439 - 0.00000036 * d;
  const RA = deg(Math.atan2(Math.cos(rad(e)) * Math.sin(rad(L)), Math.cos(rad(L)))) / 15;
  const dekl = deg(Math.asin(Math.sin(rad(e)) * Math.sin(rad(L))));
  let eqt = q / 15 - ((RA + 24) % 24);
  if (eqt > 12) eqt -= 24;
  if (eqt < -12) eqt += 24;
  return { dekl, eqt };
}

function julian(y: number, m: number, d: number) {
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const A = Math.floor(y / 100);
  const B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5;
}

export const OFFSET_ZONA: Record<string, number> = {
  "Asia/Jakarta": 7,
  "Asia/Makassar": 8,
  "Asia/Jayapura": 9,
};

export interface WaktuSalat {
  subuh: string;
  terbit: string;
  dzuhur: string;
  ashar: string;
  maghrib: string;
  isya: string;
}

function format(jam: number): string {
  const menitTotal = Math.ceil(jam * 60);
  const h = Math.floor(menitTotal / 60) % 24;
  const m = menitTotal % 60;
  return `${String(h).padStart(2, "0")}.${String(m).padStart(2, "0")}`;
}

/** tanggal = "YYYY-MM-DD" (tanggal lokal site). */
export function hitungWaktuSalat(tanggal: string, lat: number, lng: number, zona = "Asia/Jakarta"): WaktuSalat {
  const [y, mo, d] = tanggal.split("-").map(Number);
  const tz = OFFSET_ZONA[zona] ?? 7;
  const jd = julian(y, mo, d) - lng / 360;
  const { dekl, eqt } = posisiMatahari(jd + 0.5);
  const tengahHari = 12 + tz - lng / 15 - eqt;

  const sudutJam = (sudut: number) => {
    const cos =
      (-Math.sin(rad(sudut)) - Math.sin(rad(lat)) * Math.sin(rad(dekl))) /
      (Math.cos(rad(lat)) * Math.cos(rad(dekl)));
    return deg(Math.acos(Math.max(-1, Math.min(1, cos)))) / 15;
  };
  const asarSudut = -deg(Math.atan(1 / (1 + Math.tan(rad(Math.abs(lat - dekl))))));
  const ihtiyath = 2 / 60;

  return {
    subuh: format(tengahHari - sudutJam(20) + ihtiyath),
    terbit: format(tengahHari - sudutJam(0.833)),
    dzuhur: format(tengahHari + ihtiyath),
    ashar: format(tengahHari + sudutJam(asarSudut) + ihtiyath),
    maghrib: format(tengahHari + sudutJam(0.833) + ihtiyath),
    isya: format(tengahHari + sudutJam(18) + ihtiyath),
  };
}

/** Tanggal & jam lokal untuk zona IANA tertentu. */
export function tanggalLokal(zona: string, waktu = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: zona, year: "numeric", month: "2-digit", day: "2-digit" }).format(waktu);
}
