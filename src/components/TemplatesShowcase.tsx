import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { ALL_CATEGORIES, TEMPLATES_LIST, type TemplateItem } from '../data/salesData';

interface TemplatesShowcaseProps {
  onSelectPlanClick: () => void;
}

type GroupFilter = 'all' | TemplateItem['group'];

const FILTER_TABS: { id: GroupFilter; label: string }[] = [
  { id: 'all', label: 'Todos os 12 modelos' },
  { id: 'estoque', label: 'Operação & Estoque' },
  { id: 'financeiro', label: 'Financeiro & Vendas' },
  { id: 'gestao', label: 'Cadastros & Gestão' },
];

export function TemplatesShowcase({ onSelectPlanClick }: TemplatesShowcaseProps) {
  const [filter, setFilter] = useState<GroupFilter>('all');

  const filteredTemplates =
    filter === 'all'
      ? TEMPLATES_LIST
      : TEMPLATES_LIST.filter((t) => t.group === filter);

  return (
    <section id="modelos" className="border-y border-[#E1EBE5] bg-white py-20 lg:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-[#087653]">
              Biblioteca pronta para usar hoje
            </p>
            <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[#0F241D] sm:text-4xl">
              12 modelos profissionais prontos para você sair da folha em branco em segundos.
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[#4E635A]">
              Abra o modelo ideal, adicione ou remova colunas com um clique, coloque o logotipo da sua empresa e comece a preencher. Sem travas, sem fórmulas quebradas.
            </p>
          </div>

          {/* Interactive Filter Controls */}
          <div
            role="tablist"
            aria-label="Filtrar modelos por área"
            className="inline-flex flex-wrap gap-1 rounded-xl border border-[#DDE7E1] bg-[#F5F9F6] p-1"
          >
            {FILTER_TABS.map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(tab.id)}
                  className={`cursor-pointer whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors duration-150 ${
                    active
                      ? 'bg-[#087653] text-white'
                      : 'text-[#445950] hover:text-[#0F241D]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Templates Grid */}
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredTemplates.map((tpl) => (
            <article
              key={tpl.id}
              className="flex flex-col justify-between rounded-xl border border-[#DFE9E3] bg-[#FAFDFB] p-6 transition-colors duration-150 hover:border-[#087653]/45"
            >
              <div>
                <div className="flex items-center gap-2 text-xs font-medium text-[#556B62]">
                  <span>{tpl.groupLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{tpl.columnsCount}</span>
                </div>
                <h3 className="mt-2.5 font-display text-lg font-bold tracking-tight text-[#0F241D]">
                  {tpl.name}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#4F645B]">
                  {tpl.description}
                </p>
              </div>
              <div className="mt-5 flex items-center justify-between border-t border-[#E8F0EB] pt-4 text-xs">
                <span className="font-semibold text-[#087653]">{tpl.highlight}</span>
                <button
                  type="button"
                  onClick={onSelectPlanClick}
                  className="inline-flex cursor-pointer items-center gap-1 font-semibold text-[#183329] hover:text-[#087653]"
                >
                  Usar modelo
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </article>
          ))}
        </div>

        {/* 19 Categories editorial index (clean unboxed metadata list, zero pills) */}
        <div className="mt-14 rounded-2xl border border-[#DFE9E3] bg-[#F5FAF7] p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h3 className="font-display text-lg font-bold text-[#0F241D]">
                Todas as 19 categorias disponíveis na criação guiada
              </h3>
              <p className="mt-1 text-sm text-[#51665D]">
                Prefere montar algo exclusivo? Escolha a opção Planilha em branco e crie suas próprias colunas.
              </p>
            </div>
            <span className="font-mono text-xs font-semibold text-[#087653] tabular-nums">
              19 categorias inclusas
            </span>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-x-6 gap-y-2.5 border-t border-[#DCE8E1] pt-6 text-sm text-[#243B32] sm:grid-cols-3 lg:grid-cols-4">
            {ALL_CATEGORIES.map((category, idx) => (
              <div key={category} className="flex items-baseline gap-2.5">
                <span className="font-mono text-xs font-semibold text-[#087653] tabular-nums">
                  {String(idx + 1).padStart(2, '0')}.
                </span>
                <span className="truncate font-medium">{category}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
