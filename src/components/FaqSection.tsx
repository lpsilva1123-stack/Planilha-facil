import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { FAQ_ITEMS } from '../data/salesData';

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section id="duvidas" className="bg-[#F6FAF7] py-20 lg:py-24">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="text-sm font-semibold text-[#087653]">Dúvidas frequentes</p>
          <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[#0F241D] sm:text-4xl">
            Tudo o que você precisa saber antes de assinar.
          </h2>
          <p className="mt-3 text-base text-[#4F645B]">
            Respostas diretas sobre uso, compatibilidade, desconto do plano anual e garantia.
          </p>
        </div>

        <div className="mt-10 divide-y divide-[#DCE7E0] overflow-hidden rounded-2xl border border-[#DCE7E0] bg-white">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div key={item.question}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="flex w-full cursor-pointer items-center justify-between gap-4 px-6 py-5 text-left transition-colors duration-150 hover:bg-[#FAFDFB]"
                >
                  <span className="font-display text-base font-bold text-[#0F241D]">
                    {item.question}
                  </span>
                  <ChevronDown
                    className={`h-5 w-5 shrink-0 text-[#087653] transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-6 pb-5 text-sm leading-relaxed text-[#4C6158]">
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
