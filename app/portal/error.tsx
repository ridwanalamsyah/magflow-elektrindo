"use client";

import { HalamanGalat } from "@/components/galat";

export default function Galat(props: { error: Error & { digest?: string }; reset: () => void }) {
  return <HalamanGalat {...props} beranda={{ href: "/portal", label: "Ke awal portal" }} penuh />;
}
