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

/** Tangkapan layar asli dari aplikasi yang diunduh. */
export function GambarAplikasi({ alt }: { alt: string }) {
  const bingkai = "absolute overflow-hidden rounded-[22px] border-[5px] border-[#0B192F] bg-white shadow-[0_26px_50px_-20px_rgba(11,25,47,0.65)]";
  return (
    <div role="img" aria-label={alt} className="relative aspect-[4/3] overflow-hidden bg-[#DCE5F1]">
      <div className={`${bingkai} top-[20%] right-[9%] w-[34%]`}>
        <img src="/assets/unduhan/aplikasi-laporan.webp" alt="" className="block w-full" />
      </div>
      <div className={`${bingkai} top-[9%] left-[22%] w-[37%]`}>
        <img src="/assets/unduhan/aplikasi-beranda.webp" alt="" className="block w-full" />
      </div>
    </div>
  );
}
