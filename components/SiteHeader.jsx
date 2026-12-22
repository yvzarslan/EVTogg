"use client";

import ScrollLink from "./ScrollLink";
import { useLanguage } from "./LanguageProvider";
import { getMessage } from "@/lib/i18n";
import Link from "next/link";
import { MessageCircle } from "lucide-react";

export default function SiteHeader() {
  const { language } = useLanguage();

  return (
    <header className="site-header sticky top-0 z-50 border-b border-slate-200/70 bg-white/90 backdrop-blur-xl">
      <nav aria-label={getMessage(language, "home")} className="mx-auto flex h-[72px] max-w-[1320px] items-center justify-between px-5 lg:px-8">
        <ScrollLink targetId="hero" className="brand-mark flex shrink-0 items-center" aria-label="EV Platform">
          <span className="brand-ev-badge">EV</span><span className="ml-1.5">Platform</span>
        </ScrollLink>
        <Link
          href="/asistan"
          className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-[#142746] transition hover:border-lime-400 hover:bg-lime-50 sm:px-4 sm:text-sm"
        >
          <MessageCircle size={16} className="text-lime-700" />
          EV Asistanı
        </Link>
      </nav>
    </header>
  );
}
