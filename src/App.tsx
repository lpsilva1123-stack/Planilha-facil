import {
  ArrowRight,
  Check,
  FileSpreadsheet,
  Layers,
  Palette,
  ShieldAlert,
  Upload,
} from 'lucide-react';
import { FaqSection } from './components/FaqSection';
import { InteractiveHeroPreview } from './components/InteractiveHeroPreview';
import { Navbar } from './components/Navbar';
import { PricingSection } from './components/PricingSection';
import { SalesNotificationToast } from './components/SalesNotificationToast';
import { SocialProofPrints } from './components/SocialProofPrints';
import { TemplatesShowcase } from './components/TemplatesShowcase';
import { APP_URL, CHECKOUT_URLS } from './data/salesData';

export default function App() {

  const scrollToPlans = () => {
    const el = document.getElementById('planos');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div id="inicio" className="min-h-screen bg-[#F7FAF8] text-[#0F241D]">
      <Navbar onSelectPlanClick={scrollToPlans} />

      <main>
        {/* HERO SECTION */}
        <section className="relative overflow-hidden bg-gradient-to-b from-[#F2FAF5] via-[#F7FAF8] to-white pb-16 pt-12 lg:pb-24 lg:pt-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
              {/* Left Copy Column */}
              <div className="lg:col-span-6">
                <p className="text-sm font-semibold text-[#087653]">
                  Para negócios, lojas, clínicas e profissionais que precisam de controle real
                </p>

                <h1 className="mt-4 font-display text-4xl font-extrabold leading-[1.1] tracking-tight text-[#0F241D] sm:text-5xl lg:text-[3.35rem]">
                  Pare de montar planilhas do zero. Organize seu negócio em{' '}
                  <span className="text-[#087653]">menos de 10 minutos.</span>
                </h1>

                <p className="mt-5 max-w-xl text-base leading-relaxed text-[#485E55] sm:text-lg">
                  Escolha entre 19 categorias e 12 modelos prontos, personalize suas colunas e a sua logo, receba alertas visuais de estoque e vencimento e exporte em Excel, PDF, CSV ou ODS — sem precisar dominar Excel.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-3.5">
                  <a
                    href={CHECKOUT_URLS.annual}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#087653] px-6 py-4 text-sm font-extrabold text-white shadow-[0_12px_28px_rgba(8,118,83,0.22)] transition-colors duration-150 hover:bg-[#065E43] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087653]"
                  >
                    <span>Garantir Plano Anual com 50% OFF</span>
                    <ArrowRight className="h-4 w-4" />
                  </a>

                  <a
                    href="#planos"
                    className="inline-flex items-center justify-center whitespace-nowrap rounded-xl border border-[#C8DBD0] bg-white px-5 py-4 text-sm font-bold text-[#143026] transition-colors duration-150 hover:border-[#087653] hover:text-[#087653]"
                  >
                    Comparar Mensal vs. Anual
                  </a>
                </div>

                {/* Unboxed clean metadata trust line */}
                <div className="mt-7 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-[#52685F]">
                  <span>A partir de R$ 9,95/mês no anual</span>
                  <span aria-hidden="true">·</span>
                  <span>Acesso imediato</span>
                  <span aria-hidden="true">·</span>
                  <span>Garantia incondicional de 7 dias</span>
                </div>
              </div>

              {/* Right Interactive Product Preview */}
              <div className="lg:col-span-6">
                <InteractiveHeroPreview />
                <p className="mt-2.5 text-right text-xs text-[#60756C]">
                  Clique nas abas acima (Estoque, Fluxo de Caixa, Validade) para testar a interface.
                </p>
              </div>
            </div>

            {/* Full-width 4-column KPI Strip below hero split */}
            <div className="mt-14 grid grid-cols-2 divide-y divide-[#E1EBE5] rounded-2xl border border-[#DFE9E3] bg-white sm:grid-cols-4 sm:divide-x sm:divide-y-0">
              {[
                { num: '19', label: 'Categorias de planilhas', sub: 'Do estoque ao financeiro' },
                { num: '12', label: 'Modelos prontos', sub: 'Prontos para preencher hoje' },
                { num: '10', label: 'Temas + seu logotipo', sub: 'Relatórios com a sua marca' },
                { num: '4', label: 'Formatos de exportação', sub: 'Excel, PDF, CSV e ODS' },
              ].map((stat) => (
                <div key={stat.label} className="px-6 py-5">
                  <div className="font-display text-3xl font-extrabold tracking-tight text-[#087653] tabular-nums">
                    {stat.num}
                  </div>
                  <div className="mt-1 text-sm font-bold text-[#0F241D]">{stat.label}</div>
                  <div className="mt-0.5 text-xs text-[#596E65]">{stat.sub}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* PROBLEM -> SOLUTION SECTION (PAS COPY) */}
        <section id="beneficios" className="border-t border-[#E3EDE7] bg-white py-20 lg:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl">
              <p className="text-sm font-semibold text-[#087653]">
                O custo escondido da desorganização
              </p>
              <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[#0F241D] sm:text-4xl">
                Quanto dinheiro você já perdeu por causa de um controle bagunçado ou de uma planilha que ninguém entende?
              </h2>
              <p className="mt-4 text-base leading-relaxed text-[#4E635A]">
                Todo empreendedor e profissional conhece esse ciclo: você abre o Excel para organizar estoque ou caixa, perde duas horas alinhando coluna, uma fórmula quebra na semana seguinte e tudo volta para o caderno ou para mensagens soltas no WhatsApp.
              </p>
            </div>

            <div className="mt-12 grid gap-8 lg:grid-cols-2">
              {/* Before: Pain */}
              <div className="rounded-2xl border border-[#E7DCD9] bg-[#FDF9F8] p-7 sm:p-8">
                <p className="text-xs font-bold text-[#9F3A2B]">Sem o Planilha Fácil</p>
                <h3 className="mt-2 font-display text-xl font-extrabold text-[#1F1817]">
                  Horas perdidas e prejuízo silencioso toda semana
                </h3>
                <ul className="mt-5 space-y-3.5 text-sm leading-relaxed text-[#574542]">
                  <li className="flex items-start gap-3">
                    <span className="mt-0.5 font-mono text-xs font-bold text-[#B91C1C]">✕</span>
                    <span>Produtos acabam sem aviso ou vencem na prateleira porque ninguém viu a data a tempo.</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="mt-0.5 font-mono text-xs font-bold text-[#B91C1C]">✕</span>
                    <span>Contas a pagar esquecidas geram juros e falta clareza sobre quanto realmente sobrou no mês.</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="mt-0.5 font-mono text-xs font-bold text-[#B91C1C]">✕</span>
                    <span>Pacotes genéricos de “500 planilhas” vêm travados, cheios de abas inúteis e impossíveis de adaptar.</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="mt-0.5 font-mono text-xs font-bold text-[#B91C1C]">✕</span>
                    <span>Relatórios feios e desalinhados que dão vergonha na hora de enviar para cliente, sócio ou contador.</span>
                  </li>
                </ul>
              </div>

              {/* After: Mechanism & Relief */}
              <div className="rounded-2xl border border-[#C6E2D3] bg-[#F2FAF5] p-7 sm:p-8">
                <p className="text-xs font-bold text-[#087653]">Com o Planilha Fácil</p>
                <h3 className="mt-2 font-display text-xl font-extrabold text-[#0F241D]">
                  Controle limpo, visual e pronto em três passos simples
                </h3>
                <ol className="mt-5 space-y-4 text-sm leading-relaxed text-[#274036]">
                  <li className="flex items-start gap-3.5">
                    <span className="font-mono text-xs font-bold text-[#087653]">01.</span>
                    <span>
                      <strong className="font-bold text-[#0F241D]">Escolha o ponto de partida:</strong> selecione uma das 19 categorias, um dos 12 modelos prontos ou importe sua planilha atual (.xlsx, .csv, .ods).
                    </span>
                  </li>
                  <li className="flex items-start gap-3.5">
                    <span className="font-mono text-xs font-bold text-[#087653]">02.</span>
                    <span>
                      <strong className="font-bold text-[#0F241D]">Deixe com a cara do seu negócio:</strong> ajuste colunas em cliques, ative alertas de estoque/validade e aplique um dos 10 temas com o nome e logotipo da sua empresa.
                    </span>
                  </li>
                  <li className="flex items-start gap-3.5">
                    <span className="font-mono text-xs font-bold text-[#087653]">03.</span>
                    <span>
                      <strong className="font-bold text-[#0F241D]">Organize e exporte profissionalmente:</strong> filtre dados na hora, acompanhe totais automáticos e baixe em Excel, PDF, CSV ou ODS pronto para compartilhar.
                    </span>
                  </li>
                </ol>
              </div>
            </div>
          </div>
        </section>

        {/* ASYMMETRIC BENTO CAPABILITIES SECTION */}
        <section id="recursos" className="bg-[#F6FAF7] py-20 lg:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold text-[#087653]">
                O que vem dentro do sistema
              </p>
              <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[#0F241D] sm:text-4xl">
                Cada recurso foi desenhado para economizar tempo e evitar erros no dia a dia.
              </h2>
            </div>

            {/* Asymmetric Bento Grid */}
            <div className="mt-12 grid gap-5 lg:grid-cols-3">
              {/* Large Card (2 cols) */}
              <article className="flex flex-col justify-between rounded-2xl border border-[#DCE7E0] bg-white p-7 lg:col-span-2">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold text-[#087653]">01. Criação Guiada + Editor</span>
                    <Layers className="h-5 w-5 text-[#087653]" />
                  </div>
                  <h3 className="mt-3 font-display text-2xl font-extrabold text-[#0F241D]">
                    Monte a estrutura ideal sem tocar em fórmulas complexas.
                  </h3>
                  <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-[#4F645B]">
                    O assistente sugere automaticamente os campos recomendados para o seu tipo de controle. Depois, você adiciona, remove ou reordena colunas, aplica filtros, ordena registros e acompanha fórmulas e linhas de totais diretamente no editor.
                  </p>
                </div>

                <div className="mt-6 grid grid-cols-1 gap-3 border-t border-[#EBF2EE] pt-5 sm:grid-cols-3">
                  {[
                    { title: 'Filtros por coluna', desc: 'Encontre qualquer cliente ou produto em segundos.' },
                    { title: 'Fórmulas e totais', desc: 'Somas e cálculos preservados no editor e no Excel.' },
                    { title: 'Salvamento + backup', desc: 'Alterações salvas e restauração de projetos em 1 clique.' },
                  ].map((sub) => (
                    <div key={sub.title}>
                      <div className="text-xs font-bold text-[#0F241D]">{sub.title}</div>
                      <p className="mt-1 text-xs leading-relaxed text-[#596E65]">{sub.desc}</p>
                    </div>
                  ))}
                </div>
              </article>

              {/* Focused Card (1 col) */}
              <article className="flex flex-col justify-between rounded-2xl border border-[#DCE7E0] bg-[#0B1F18] p-7 text-white">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold text-[#7BE4B3]">02. Alertas Visuais</span>
                    <ShieldAlert className="h-5 w-5 text-[#7BE4B3]" />
                  </div>
                  <h3 className="mt-3 font-display text-xl font-extrabold text-white">
                    Bata o olho e saiba o que precisa de ação hoje.
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#B7CEC3]">
                    Destaque automático para estoque abaixo do mínimo, itens vencidos ou perto do vencimento e campos obrigatórios esquecidos em branco.
                  </p>
                </div>
                <div className="mt-6 space-y-2 border-t border-white/10 pt-4 text-xs">
                  <div className="flex items-center justify-between text-[#FDE68A]">
                    <span>Estoque abaixo do mínimo</span>
                    <span className="font-mono">Destaque âmbar</span>
                  </div>
                  <div className="flex items-center justify-between text-[#FCA5A5]">
                    <span>Lote vencido / conta em atraso</span>
                    <span className="font-mono">Destaque crítico</span>
                  </div>
                </div>
              </article>

              {/* Focused Card (1 col) */}
              <article className="rounded-2xl border border-[#DCE7E0] bg-white p-7">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-[#087653]">03. Identidade Visual</span>
                  <Palette className="h-5 w-5 text-[#087653]" />
                </div>
                <h3 className="mt-3 font-display text-xl font-extrabold text-[#0F241D]">
                  10 temas profissionais com o logotipo da sua empresa.
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#4F645B]">
                  Personalize paleta de cores, tipografia, cabeçalho com o nome da sua empresa e logotipo para impressionar clientes, bancos e contadores.
                </p>
              </article>

              {/* Large Card (2 cols) — Import & Export */}
              <article className="rounded-2xl border border-[#DCE7E0] bg-white p-7 lg:col-span-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-[#087653]">04. Importação & Exportação Total</span>
                  <FileSpreadsheet className="h-5 w-5 text-[#087653]" />
                </div>
                <div className="mt-3 grid gap-6 md:grid-cols-2">
                  <div>
                    <h3 className="font-display text-2xl font-extrabold text-[#0F241D]">
                      Traga seus arquivos antigos e exporte no formato exato que precisa.
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#4F645B]">
                      Importe arquivos existentes em <strong className="text-[#0F241D]">Excel (.xlsx, .xls), CSV e ODS</strong> sem perder dados. Na hora de compartilhar, exporte em <strong className="text-[#0F241D]">Excel, PDF, CSV ou ODS</strong> com configurações sob medida.
                    </p>
                    <div className="mt-4 flex items-center gap-2 text-xs font-semibold text-[#087653]">
                      <Upload className="h-4 w-4" />
                      <span>Compatível com Excel, Google Sheets e LibreOffice</span>
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#E4EDE8] bg-[#F7FAF8] p-4">
                    <div className="text-xs font-bold text-[#0F241D]">Opções inclusas na exportação</div>
                    <ul className="mt-3 space-y-2 text-xs text-[#3C5249]">
                      {[
                        'Incluir título e logotipo da empresa no cabeçalho',
                        'Aplicar filtros automáticos nas colunas do Excel',
                        'Congelar linha de cabeçalho para facilitar rolagem',
                        'Preservar fórmulas compatíveis e linha de totais',
                        'Manter destaques condicionais de alertas',
                      ].map((opt) => (
                        <li key={opt} className="flex items-start gap-2">
                          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#087653]" />
                          <span>{opt}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* INTERACTIVE TEMPLATES & 19 CATEGORIES */}
        <TemplatesShowcase onSelectPlanClick={scrollToPlans} />

        {/* SOCIAL PROOF COMMENT PRINTS (WHATSAPP, INSTAGRAM, REVIEWS) */}
        <SocialProofPrints />

        {/* PRICING + MONTHLY VS ANNUAL COMPARISON + GUARANTEE */}
        <PricingSection />

        {/* FAQ */}
        <FaqSection />

        {/* FINAL CONVERSION CTA BAND */}
        <section className="bg-[#0B1F18] py-20 text-white">
          <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
            <p className="text-sm font-semibold text-[#7BE4B3]">
              Comece agora e economize R$ 119,40 no plano anual
            </p>
            <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Por menos de R$ 0,33 por dia, tenha todos os controles do seu negócio organizados em um só lugar.
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-[#B7CEC3]">
              Chega de perder vendas por falta de estoque, pagar boleto com multa ou gastar o domingo arrumando tabela. Garanta o Plano Anual com 50% de desconto (12× de R$ 9,95) e teste por 7 dias sem risco.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
              <a
                href={CHECKOUT_URLS.annual}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#0FA974] px-7 py-4 text-sm font-extrabold text-[#062017] transition-colors duration-150 hover:bg-[#14BE83]"
              >
                <span>Garantir Plano Anual (50% OFF)</span>
                <ArrowRight className="h-4 w-4" />
              </a>
              <a
                href={CHECKOUT_URLS.monthly}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex cursor-pointer items-center justify-center whitespace-nowrap rounded-xl border border-white/25 bg-transparent px-6 py-4 text-sm font-bold text-white transition-colors duration-150 hover:border-white/50 hover:bg-white/5"
              >
                Assinar Mensal (R$ 19,90/mês)
              </a>
            </div>
          </div>
        </section>
      </main>

      {/* QUIET EDITORIAL FOOTER */}
      <footer className="border-t border-white/10 bg-[#071610] py-10 text-[#9CB4A8]">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div>
            <a href="#inicio" className="font-display text-base font-extrabold text-white">
              Planilha <span className="text-[#7BE4B3]">Fácil</span>
            </a>
            <p className="mt-1 text-xs text-[#89A296]">
              © {new Date().getFullYear()} Planilha Fácil. Todos os direitos reservados.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs">
            <a href="#recursos" className="hover:text-white">
              Recursos
            </a>
            <a href="#modelos" className="hover:text-white">
              Modelos
            </a>
            <a href="#depoimentos" className="hover:text-white">
              Depoimentos
            </a>
            <a href="#planos" className="hover:text-white">
              Planos
            </a>
            <a href="#duvidas" className="hover:text-white">
              Dúvidas
            </a>
            <a href={APP_URL} className="font-semibold text-[#7BE4B3] hover:text-white">
              Acessar o app
            </a>
          </div>
        </div>
      </footer>

      {/* LIVE SALES NOTIFICATION TRIGGER */}
      <SalesNotificationToast onJumpToPricing={scrollToPlans} />
    </div>
  );
}
