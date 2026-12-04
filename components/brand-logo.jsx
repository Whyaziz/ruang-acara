import Image from "next/image";

const logos = {
  horizontal: { width: 240, height: 92 },
  stacked: { width: 246, height: 146 },
  symbol: { width: 100, height: 100 },
};

export function BrandLogo({ variant = "horizontal", className, alt = "Ruang Acara" }) {
  return (
    <Image
      src={`/brand/ruang-acara-${variant}.svg`}
      {...logos[variant]}
      alt={alt}
      className={className}
      loading="eager"
      unoptimized
    />
  );
}
