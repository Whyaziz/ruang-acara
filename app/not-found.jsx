import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return <main id="main" className="not-found"><h1>Halaman tidak tersedia</h1><p>Periksa alamat atau penugasan event Anda.</p><Button asChild><Link href="/dashboard">Kembali ke dashboard</Link></Button></main>;
}
