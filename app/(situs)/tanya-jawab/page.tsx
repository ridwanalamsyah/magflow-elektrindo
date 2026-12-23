import type { Metadata } from "next";
import { TanyaJawab } from "@/components/situs/HalamanInfo";
import { TANYA_JAWAB } from "@/components/situs/isi-layanan";

export const metadata: Metadata = {
  title: "Tanya jawab",
  description: "Jawaban atas pertanyaan yang paling sering diajukan calon klien: penawaran, jadwal padam, dokumen, dan garansi.",
};

const JSON_LD = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: TANYA_JAWAB.flatMap((g) => g.isi).map((x) => ({ "@type": "Question", name: x.t[0], acceptedAnswer: { "@type": "Answer", text: x.d[0] } })),
};

export default function HalamanTanyaJawab() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }} />
      <TanyaJawab />
    </>
  );
}
