import { ArrowRight, Check, ShieldCheck } from 'lucide-react';
import { CHECKOUT_URLS, PLAN_COMPARISON_ROWS } from '../data/salesData';

export function PricingSection() {
  return (
    <section id="planos" className="border-t border-[#DCE8E1] bg-white py-20 lg:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-sm font-semibold text-[#087653]">
            Oferta especial · Compare e economize
          </p>
          <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[#0F241D] sm:text-4xl">
            Escolha como prefere acessar o Planilha Fácil hoje.
          </h2>
          <p className="mt-3 text-base leading-relaxed text-[#4E635A]">
            O plano mensal custa <strong className="font-semibold text-[#0F241D]">R$ 19,90/mês</strong> (R$ 238,80 em 12 meses). No plano anual com desconto, você paga a metade do valor — apenas <strong className="font-semibold text-[#087653]">R$ 9,95/mês</strong> — e ganha <strong className="font-semibold text-[#0F241D]">6 meses de economia</strong>.
          </p>
        </div>

        {/* Two Pricing Cards */}
        <div className="mx-auto mt-12 grid max-w-4xl items-stretch gap-6 lg:grid-cols-2">
          {/* MONTHLY PLAN */}
          <article className="flex flex-col justify-between rounded-2xl border border-[#D8E5DD] bg-[#FAFDFB] p-7 sm:p-8">
            <div>
              <div className="flex items-center justify-between text-xs font-semibold text-[#556B62]">
                <span>Plano Mensal</span>
                <span>Sem fidelidade</span>
              </div>

              <h3 className="mt-3 font-display text-2xl font-extrabold text-[#0F241D]">
                Acesso Mês a Mês
              </h3>
              <p className="mt-1.5 text-sm text-[#546A61]">
                Ideal se você quer testar mês a mês sem compromisso anual.
              </p>

              {/* Price Block */}
              <div className="mt-6 border-y border-[#E4EDE8] py-5">
                <div className="text-xs font-medium text-[#60756C]">
                  Preço cheio · sem desconto anual
                </div>
                <div className="mt-2 flex items-baseline gap-1.5">
                  <span className="text-lg font-bold text-[#0F241D]">R$</span>
                  <span className="font-display text-5xl font-extrabold tracking-tight text-[#0F241D] tabular-nums">
                    19,90
                  </span>
                  <span className="text-sm font-medium text-[#5A7067]">/ mês</span>
                </div>
                <p className="mt-2 text-xs font-medium text-[#5A7067] tabular-nums">
                  Total em 12 meses: <strong className="text-[#1F352C]">R$ 238,80</strong>
                </p>
              </div>

              <ul className="mt-6 space-y-3 text-sm text-[#2A4238]">
                {[
                  'Acesso completo às 19 categorias e 12 modelos prontos',
                  'Editor integrado com filtros, fórmulas e alertas visuais',
                  '10 temas visuais e inserção do seu logotipo',
                  'Importação e exportação em Excel, PDF, CSV e ODS',
                  'Cancele quando quiser, sem multa',
                ].map((benefit) => (
                  <li key={benefit} className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#087653]" />
                    <span>{benefit}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8">
              <a
                href={CHECKOUT_URLS.monthly}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full cursor-pointer items-center justify-center rounded-xl border border-[#087653] bg-white px-5 py-3.5 text-center text-sm font-bold text-[#087653] transition-colors duration-150 hover:bg-[#EDF7F2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087653]"
              >
                Escolher Plano Mensal (R$ 19,90/mês)
              </a>
              <p className="mt-2.5 text-center text-xs text-[#64786F]">
                Cobrança recorrente de R$ 19,90 · Garantia de 7 dias
              </p>
            </div>
          </article>

          {/* ANNUAL PLAN (FEATURED WITH FULL PRICE VS DISCOUNT COMPARISON) */}
          <article className="relative flex flex-col justify-between rounded-2xl border-2 border-[#087653] bg-[#0B1F18] p-7 text-white shadow-[0_24px_60px_rgba(8,118,83,0.18)] sm:p-8">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
                <span className="text-[#7BE4B3]">Plano Anual · Mais escolhido (78% dos clientes)</span>
                <span className="rounded-md bg-[#FDE68A] px-2.5 py-1 font-mono text-[11px] font-bold text-[#78350F] tabular-nums">
                  50% DE DESCONTO
                </span>
              </div>

              <h3 className="mt-3 font-display text-2xl font-extrabold text-white">
                12 Meses pelo Preço de 6
              </h3>
              <p className="mt-1.5 text-sm text-[#B7CEC3]">
                O melhor custo-benefício: metade do preço com valor congelado o ano todo.
              </p>

              {/* Price Comparison Block */}
              <div className="mt-6 border-y border-white/15 py-5">
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="text-[#A8C1B5]">Preço cheio (12× R$ 19,90):</span>
                  <del className="font-mono font-semibold text-[#F87171] tabular-nums">
                    R$ 238,80
                  </del>
                </div>

                <div className="mt-2 flex items-baseline gap-1.5">
                  <span className="text-lg font-bold text-[#7BE4B3]">12× de R$</span>
                  <span className="font-display text-5xl font-extrabold tracking-tight text-white tabular-nums">
                    9,95
                  </span>
                  <span className="text-sm font-medium text-[#B7CEC3]">/ mês</span>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#123327] px-3.5 py-2.5 text-xs">
                  <span className="text-[#D4EAE0]">
                    Ou <strong className="font-mono text-white tabular-nums">R$ 119,40</strong> à vista no ano
                  </span>
                  <span className="font-mono font-bold text-[#7BE4B3] tabular-nums">
                    Economize R$ 119,40
                  </span>
                </div>
              </div>

              <ul className="mt-6 space-y-3 text-sm text-[#DCEEE5]">
                {[
                  'Tudo do Plano Mensal liberado por 12 meses completos',
                  'Economia real de R$ 119,40 comparado ao plano mensal',
                  'Acesso garantido a todos os novos modelos lançados no ano',
                  'Preço congelado por 12 meses (protegido contra reajustes)',
                  'Exportação ilimitada em Excel, PDF com logotipo, CSV e ODS',
                  'Suporte prioritário para configuração das suas planilhas',
                ].map((benefit) => (
                  <li key={benefit} className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#7BE4B3]" />
                    <span>{benefit}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8">
              <a
                href={CHECKOUT_URLS.annual}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#0FA974] px-5 py-4 text-center text-sm font-extrabold text-[#062017] transition-colors duration-150 hover:bg-[#14BE83] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7BE4B3]"
              >
                <span>Garantir Plano Anual com 50% OFF</span>
                <ArrowRight className="h-4 w-4" />
              </a>
              <p className="mt-2.5 text-center text-xs text-[#A8C1B5]">
                Liberação imediata no Pix ou Cartão · Garantia total de 7 dias
              </p>
            </div>
          </article>
        </div>

        {/* Side-by-Side Comparison Table */}
        <div className="mx-auto mt-14 max-w-4xl overflow-hidden rounded-2xl border border-[#D8E5DD] bg-white">
          <div className="border-b border-[#E3EDE7] bg-[#F6FAF7] px-6 py-4">
            <h3 className="font-display text-lg font-bold text-[#0F241D]">
              Comparação direta: Plano Mensal vs. Plano Anual com Desconto
            </h3>
            <p className="mt-0.5 text-xs text-[#546A61]">
              Veja na ponta do lápis quanto você economiza escolhendo a assinatura anual.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E3EDE7] bg-[#FAFDFB] text-xs font-bold text-[#485E55]">
                  <th className="px-6 py-3.5">Comparativo</th>
                  <th className="whitespace-nowrap px-6 py-3.5">Plano Mensal</th>
                  <th className="whitespace-nowrap bg-[#EDF8F2] px-6 py-3.5 text-[#065E43]">
                    Plano Anual (50% OFF)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF3EF]">
                {PLAN_COMPARISON_ROWS.map((row) => (
                  <tr key={row.feature} className="hover:bg-[#FAFDFB]">
                    <td className="px-6 py-3.5 font-medium text-[#1C332A]">{row.feature}</td>
                    <td className="whitespace-nowrap px-6 py-3.5 font-mono text-xs text-[#5B7067] tabular-nums sm:text-sm">
                      {row.monthly}
                    </td>
                    <td
                      className={`whitespace-nowrap bg-[#F3FBF6] px-6 py-3.5 font-mono text-xs tabular-nums sm:text-sm ${
                        row.highlightAnnual
                          ? 'font-bold text-[#065E43]'
                          : 'font-semibold text-[#183329]'
                      }`}
                    >
                      {row.annual}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* 7-Day Risk Reversal Guarantee */}
        <div className="mx-auto mt-10 flex max-w-4xl flex-col items-start gap-5 rounded-2xl border border-[#D4E4DB] bg-[#F5FAF7] p-6 sm:flex-row sm:items-center sm:p-8">
          <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-[#087653] text-white">
            <ShieldCheck className="h-7 w-7" />
          </div>
          <div>
            <h3 className="font-display text-xl font-extrabold text-[#0F241D]">
              Teste por 7 dias completos com Risco Zero.
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[#4B6158]">
              Entre no Planilha Fácil, abra os modelos prontos, importe suas planilhas antigas e exporte relatórios com a logo da sua empresa. Se em até 7 dias você achar que não economizou horas da sua semana, basta enviar um e-mail e devolvemos 100% do seu dinheiro na hora — sem perguntas e sem burocracia.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
