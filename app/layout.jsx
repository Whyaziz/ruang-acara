import "./globals.css";

export const metadata = {
  title: { default: "Ruang Acara", template: "%s | Ruang Acara" },
  description: "Pengelolaan event, peserta, dan presensi.",
  icons: { icon: { url: "/brand/ruang-acara-symbol.svg", type: "image/svg+xml", sizes: "any" } },
};

export default function RootLayout({ children }) {
  return <html lang="id"><body><a className="skip" href="#main">Ke konten utama</a>{children}</body></html>;
}
