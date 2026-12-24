import Link from "next/link";
import { BrandLogo } from "@/components/brand-logo";
import { EventNavigation } from "./event-navigation";
import { loadEventWebsite } from "./event-website";

export default async function EventWebsiteLayout({ children, params }) {
  const { eventSlug } = await params;
  const event = await loadEventWebsite(eventSlug);
  const root = `/${event.public_slug}`;
  const useEventLogo = event.has_logo && event.public_slug === "ngopi-sukses-vol-2";
  return <div className="flex min-h-svh flex-col bg-slate-50 text-slate-900">
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-3 gap-y-1 px-4 py-2 sm:px-8 sm:py-3 lg:px-12">
        <Link href={`${root}/registrasi`} aria-label={`Registrasi ${event.name}`} className="shrink-0">
          {useEventLogo ? <img src={`${root}/logo`} alt="Ngopi Sukses" className="h-11 w-auto max-w-36 object-contain" /> : <BrandLogo className="h-auto w-28 sm:w-36" />}
        </Link>
        <EventNavigation root={root} />
      </div>
    </header>
    <main id="main" className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-8 sm:py-10 lg:px-12 lg:py-12">
      {children}
    </main>
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl items-center px-4 py-4 sm:px-8 lg:px-12">
        {useEventLogo ? <img src={`${root}/logo`} alt="Ngopi Sukses" className="h-9 w-auto" /> : <BrandLogo className="h-auto w-24" />}
      </div>
    </footer>
  </div>;
}

