/* eslint-disable @next/next/no-img-element */
/** Halaman asli dari berkas company profile. */
export function GambarCompro({ alt }: { alt: string }) {
  return (
    <div role="img" aria-label={alt} className="relative aspect-[4/3] overflow-hidden bg-[#DCE5F1]">
      <img src="/assets/unduhan/compro-alat.webp" alt="" className="absolute top-[24%] right-[4%] w-[35%] rotate-[7deg] rounded-[4px] shadow-[0_18px_40px_-18px_rgba(11,25,47,0.55)]" />
      <img src="/assets/unduhan/compro-layanan.webp" alt="" className="absolute top-[17%] right-[18%] w-[37%] rotate-[3deg] rounded-[4px] shadow-[0_18px_40px_-18px_rgba(11,25,47,0.55)]" />
      <img src="/assets/unduhan/compro-sampul.webp" alt="" className="absolute top-[10%] left-[19%] w-[41%] rounded-[4px] shadow-[0_24px_50px_-18px_rgba(11,25,47,0.6)]" />
    </div>
  );
}

/** Rancangan baru FieldOps di iPhone 18 Pro Max. Ketiga HP tampil utuh, tidak terpotong tepi gambar. */
export function GambarAplikasi({ alt }: { alt: string }) {
  const hp = "absolute w-[25.5%] drop-shadow-[0_20px_22px_rgba(11,25,47,0.28)]";
  return (
    <div role="img" aria-label={alt} className="relative aspect-[4/3] overflow-hidden bg-[#DCE5F1]">
      <img src="/assets/unduhan/hp-absen.webp" alt="" className={`${hp} top-[17%] left-[9%]`} />
      <img src="/assets/unduhan/hp-laporan.webp" alt="" className={`${hp} top-[17%] right-[9%]`} />
      <img src="/assets/unduhan/hp-beranda.webp" alt="" className="absolute top-[7%] left-1/2 w-[31%] -translate-x-1/2 drop-shadow-[0_26px_28px_rgba(11,25,47,0.38)]" />
    </div>
  );
}
