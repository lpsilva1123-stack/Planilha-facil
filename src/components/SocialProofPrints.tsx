import { useState } from 'react';
import { CheckCheck, Heart, ShieldCheck, Star, X, ZoomIn } from 'lucide-react';
import { SOCIAL_PRINTS, type SocialPrint } from '../data/salesData';

type ChannelFilter = 'all' | SocialPrint['channel'];

const CHANNEL_TABS: { id: ChannelFilter; label: string }[] = [
  { id: 'all', label: 'Todos os prints' },
  { id: 'whatsapp', label: 'WhatsApp' },
  { id: 'instagram', label: 'Instagram' },
  { id: 'avaliacao', label: 'Avaliações' },
];

function PrintCardContent({ item, expanded = false }: { item: SocialPrint; expanded?: boolean }) {
  if (item.channel === 'whatsapp') {
    return (
      <div className="flex h-full flex-col overflow-hidden rounded-xl border border-[#D4DFD8] bg-[#EFEAE2]">
        {/* Authentic WhatsApp Top Bar */}
        <div className="flex items-center justify-between bg-[#075E54] px-4 py-3 text-white">
          <div className="flex items-center gap-3 min-w-0">
            <div className={`grid h-9 w-9 shrink-0 place-items-center rounded-full text-xs font-bold ${item.avatarBg}`}>
              {item.initials}
            </div>
            <div className="min-w-0">
              <div className="truncate text-sm font-bold leading-tight">{item.author}</div>
              <div className="truncate text-[11px] text-white/80">{item.handleOrPhone}</div>
            </div>
          </div>
          <span className="shrink-0 text-[11px] font-medium text-white/80">WhatsApp</span>
        </div>

        {/* Chat Messages */}
        <div className="flex flex-1 flex-col gap-2.5 p-4">
          <div className="mx-auto rounded-md bg-white/85 px-2.5 py-0.5 text-[10px] font-semibold text-[#54656F]">
            {item.timestamp}
          </div>
          {item.messages.map((msg, i) => (
            <div
              key={i}
              className="max-w-[95%] rounded-lg rounded-tl-none bg-white px-3.5 py-2.5 text-[13px] leading-relaxed text-[#111B21] shadow-[0_1px_1px_rgba(0,0,0,0.08)]"
            >
              <p>{msg.text}</p>
              <div className="mt-1 flex items-center justify-end gap-1 text-[10px] text-[#667781]">
                <span className="font-mono tabular-nums">{msg.time}</span>
                <CheckCheck className="h-3.5 w-3.5 text-[#53BDEB]" />
              </div>
            </div>
          ))}
        </div>

        {/* Result Footer */}
        <div className="flex items-center justify-between border-t border-[#DFD8CC] bg-white px-4 py-2.5 text-xs">
          <span className="font-semibold text-[#087653]">{item.outcomeMetric}</span>
          {!expanded && <span className="text-[#5C6F66]">{item.city}</span>}
        </div>
      </div>
    );
  }

  if (item.channel === 'instagram') {
    return (
      <div className="flex h-full flex-col justify-between overflow-hidden rounded-xl border border-[#DCE5E0] bg-white">
        {/* Authentic Instagram Comment Print */}
        <div>
          <div className="flex items-center justify-between border-b border-[#EFEFEF] px-4 py-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="rounded-full bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF] p-[2px]">
                <div className={`grid h-8 w-8 place-items-center rounded-full border-2 border-white text-xs font-bold ${item.avatarBg}`}>
                  {item.initials}
                </div>
              </div>
              <div className="min-w-0">
                <div className="truncate text-sm font-bold text-[#141917]">{item.handleOrPhone}</div>
                <div className="truncate text-[11px] text-[#66756E]">
                  {item.business} · {item.city}
                </div>
              </div>
            </div>
            <span className="shrink-0 text-[11px] font-medium text-[#737373]">Instagram</span>
          </div>

          <div className="p-4">
            <p className="text-[13.5px] leading-relaxed text-[#1F2925]">
              <span className="mr-1.5 font-bold text-[#0F241D]">{item.handleOrPhone}</span>
              {item.messages[0]?.text}
            </p>

            <div className="mt-3 flex items-center gap-4 text-xs text-[#737373]">
              <span>{item.timestamp}</span>
              {item.likes && (
                <span className="inline-flex items-center gap-1 font-semibold text-[#262626] tabular-nums">
                  <Heart className="h-3.5 w-3.5 fill-[#ED4956] text-[#ED4956]" />
                  {item.likes} curtidas
                </span>
              )}
              <span>Responder</span>
            </div>

            {item.replyFromSupport && (
              <div className="mt-3.5 border-t border-[#F0F2F1] pt-3 pl-3 text-xs leading-relaxed text-[#4E6158]">
                <span className="mr-1 font-bold text-[#087653]">@planilhafacil</span>
                {item.replyFromSupport}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-[#ECF1EE] bg-[#F8FBF9] px-4 py-2.5 text-xs">
          <span className="font-semibold text-[#087653]">{item.outcomeMetric}</span>
          {!expanded && <span className="text-[#5C6F66]">Comentário público</span>}
        </div>
      </div>
    );
  }

  // Verified Platform Review Print
  return (
    <div className="flex h-full flex-col justify-between overflow-hidden rounded-xl border border-[#DCE5E0] bg-white">
      <div>
        <div className="flex items-center justify-between border-b border-[#EDF3EF] bg-[#FAFDFB] px-4 py-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className={`grid h-9 w-9 shrink-0 place-items-center rounded-full text-xs font-bold ${item.avatarBg}`}>
              {item.initials}
            </div>
            <div className="min-w-0">
              <div className="truncate text-sm font-bold text-[#0F241D]">{item.author}</div>
              <div className="truncate text-[11px] text-[#556B62]">
                {item.business} · {item.city}
              </div>
            </div>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-[#087653]">
            <ShieldCheck className="h-3.5 w-3.5" />
            Verificado
          </span>
        </div>

        <div className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-0.5 text-[#D97706]" aria-label="5 de 5 estrelas">
              {Array.from({ length: item.rating ?? 5 }).map((_, idx) => (
                <Star key={idx} className="h-4 w-4 fill-current" />
              ))}
            </div>
            <span className="text-[11px] text-[#63766D]">{item.timestamp}</span>
          </div>

          <p className="mt-3 text-[13.5px] leading-relaxed text-[#22372F]">
            “{item.messages[0]?.text}”
          </p>
          <p className="mt-2.5 text-xs text-[#61756C]">{item.handleOrPhone}</p>
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-[#ECF1EE] bg-[#F8FBF9] px-4 py-2.5 text-xs">
        <span className="font-semibold text-[#087653]">{item.outcomeMetric}</span>
        {!expanded && <span className="text-[#5C6F66]">5,0 / 5,0</span>}
      </div>
    </div>
  );
}

export function SocialProofPrints() {
  const [channel, setChannel] = useState<ChannelFilter>('all');
  const [zoomedPrint, setZoomedPrint] = useState<SocialPrint | null>(null);

  const visiblePrints =
    channel === 'all'
      ? SOCIAL_PRINTS
      : SOCIAL_PRINTS.filter((p) => p.channel === channel);

  return (
    <section id="depoimentos" className="bg-[#F4F9F6] py-20 lg:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Header + Filter Controls */}
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-[#087653]">
              Prova social de quem usa no dia a dia
            </p>
            <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[#0F241D] sm:text-4xl">
              Veja os prints de quem trocou o caos das planilhas antigas pelo Planilha Fácil.
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[#4E635A]">
              Mensagens no WhatsApp, comentários no Instagram e avaliações verificadas de comerciantes, clínicas, prestadores de serviço e gestores que organizaram a rotina em minutos.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Filtrar prints por canal"
            className="inline-flex flex-wrap gap-1 rounded-xl border border-[#D8E5DD] bg-white p-1"
          >
            {CHANNEL_TABS.map((tab) => {
              const active = channel === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setChannel(tab.id)}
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

        {/* Quantified Proof Strip adjacent to Testimonials */}
        <div className="mt-8 grid grid-cols-1 gap-4 border-y border-[#DCE8E1] py-5 sm:grid-cols-3">
          <div className="flex items-baseline gap-3">
            <span className="font-display text-2xl font-extrabold text-[#087653] tabular-nums">
              4,9 / 5
            </span>
            <span className="text-sm text-[#495F56]">
              nota média em avaliações de assinantes ativos
            </span>
          </div>
          <div className="flex items-baseline gap-3">
            <span className="font-display text-2xl font-extrabold text-[#087653] tabular-nums">
              78%
            </span>
            <span className="text-sm text-[#495F56]">
              escolhem o Plano Anual pelo desconto de 50%
            </span>
          </div>
          <div className="flex items-baseline gap-3">
            <span className="font-display text-2xl font-extrabold text-[#087653] tabular-nums">
              &lt; 10 min
            </span>
            <span className="text-sm text-[#495F56]">
              tempo médio para montar o primeiro controle completo
            </span>
          </div>
        </div>

        {/* Prints Grid */}
        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {visiblePrints.map((item) => (
            <div key={item.id} className="group relative flex flex-col">
              <PrintCardContent item={item} />
              <button
                type="button"
                onClick={() => setZoomedPrint(item)}
                aria-label={`Ampliar print de ${item.author}`}
                className="mt-2 inline-flex cursor-pointer items-center justify-end gap-1.5 self-end text-xs font-semibold text-[#4B6057] transition-colors hover:text-[#087653]"
              >
                <ZoomIn className="h-3.5 w-3.5" />
                Ampliar print
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Lightbox Modal for zoomed screenshot */}
      {zoomedPrint && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Print ampliado de ${zoomedPrint.author}`}
          onClick={() => setZoomedPrint(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#091812]/70 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl bg-white p-4 shadow-2xl"
          >
            <div className="mb-3 flex items-center justify-between px-1">
              <div className="text-xs font-semibold text-[#475C53]">
                {zoomedPrint.author} · {zoomedPrint.business} · {zoomedPrint.city}
              </div>
              <button
                type="button"
                onClick={() => setZoomedPrint(null)}
                aria-label="Fechar visualização"
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-[#475C53] hover:bg-[#F2F7F4] hover:text-[#0F241D]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <PrintCardContent item={zoomedPrint} expanded />
          </div>
        </div>
      )}
    </section>
  );
}
