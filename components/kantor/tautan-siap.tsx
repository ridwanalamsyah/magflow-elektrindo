"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { PrefetchKind } from "next/dist/client/components/router-reducer/router-reducer-types";
import { useRef, type ComponentProps } from "react";

/**
 * Tautan yang halamannya disiapkan saat ditunjuk, disentuh, atau difokus. Tetap terasa seketika, tetapi server tidak
 * diminta menyusun seluruh isi menu setiap kali satu halaman dibuka.
 */
export function TautanSiap({ href, onPointerEnter, onFocus, onTouchStart, ...sisa }: ComponentProps<typeof Link> & { href: string }) {
  const router = useRouter();
  const terakhir = useRef(0);
  const siapkan = () => {
    if (Date.now() - terakhir.current < 20_000) return;
    terakhir.current = Date.now();
    router.prefetch(href, { kind: PrefetchKind.FULL });
  };
  return (
    <Link
      {...sisa}
      href={href}
      prefetch={false}
      onPointerEnter={(e) => {
        siapkan();
        onPointerEnter?.(e);
      }}
      onTouchStart={(e) => {
        siapkan();
        onTouchStart?.(e);
      }}
      onFocus={(e) => {
        siapkan();
        onFocus?.(e);
      }}
    />
  );
}
