import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { APP_URL } from '../data/salesData';

interface NavbarProps {
  onSelectPlanClick: () => void;
}

const NAV_LINKS = [
  { label: 'Benefícios', href: '#beneficios' },
  { label: 'Recursos', href: '#recursos' },
  { label: 'Modelos', href: '#modelos' },
  { label: 'Depoimentos', href: '#depoimentos' },
  { label: 'Planos', href: '#planos' },
];

export function Navbar({ onSelectPlanClick }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[#DDE7E1] bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Brand wordmark only */}
        <a
          href="#inicio"
          className="flex shrink-0 items-center gap-2.5 whitespace-nowrap font-display text-lg font-extrabold tracking-tight text-[#0F241D] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#087653]"
        >
          <span
            aria-hidden="true"
            className="grid h-8 w-8 place-items-center rounded-lg bg-[#087653] text-white"
          >
            <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="4" y="3" width="16" height="18" rx="2" />
              <path d="M8 8h8M8 12h3M15 12h1M8 16h3M15 16h1" />
            </svg>
          </span>
          <span>
            Planilha <span className="text-[#087653]">Fácil</span>
          </span>
        </a>

        {/* Zone 2: Clean single-line nav links */}
        <nav aria-label="Navegação principal" className="hidden items-center gap-7 md:flex">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="shrink-0 whitespace-nowrap text-sm font-medium text-[#475C53] transition-colors duration-150 hover:text-[#087653] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#087653]"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex shrink-0 items-center gap-2">
          <a
            href={APP_URL}
            className="hidden shrink-0 whitespace-nowrap rounded-lg border border-[#087653] px-4 py-2.5 text-sm font-semibold text-[#087653] transition-colors duration-150 hover:bg-[#F2F7F4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087653] sm:inline-flex"
          >
            Acessar o app
          </a>
          <button
            type="button"
            onClick={onSelectPlanClick}
            className="hidden shrink-0 cursor-pointer whitespace-nowrap rounded-lg bg-[#087653] px-5 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#065E43] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087653] sm:inline-flex"
          >
            Ver planos com desconto
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Fechar menu' : 'Abrir menu'}
            className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border border-[#DDE7E1] bg-[#F7FAF8] text-[#0F241D] md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="border-t border-[#DDE7E1] bg-white px-4 py-4 md:hidden">
          <nav className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2.5 text-base font-medium text-[#1E352D] hover:bg-[#F2F7F4]"
              >
                {link.label}
              </a>
            ))}
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onSelectPlanClick();
              }}
              className="mt-2 w-full cursor-pointer rounded-lg bg-[#087653] px-4 py-3 text-center text-sm font-semibold text-white hover:bg-[#065E43]"
            >
              Ver planos com 50% OFF
            </button>
            <a
              href={APP_URL}
              onClick={() => setMobileOpen(false)}
              className="mt-2 w-full rounded-lg border border-[#087653] px-4 py-3 text-center text-sm font-semibold text-[#087653] hover:bg-[#F2F7F4]"
            >
              Acessar o app
            </a>
          </nav>
        </div>
      )}
    </header>
  );
}
