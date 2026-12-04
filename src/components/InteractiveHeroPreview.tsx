import { useState } from 'react';
import { AlertTriangle, Check, Download, Filter } from 'lucide-react';
import { HERO_PREVIEW_TABS, type PreviewTabData } from '../data/salesData';

export function InteractiveHeroPreview() {
  const [activeTabId, setActiveTabId] = useState<PreviewTabData['id']>('estoque');
  const [onlyAlerts, setOnlyAlerts] = useState(false);
  const [exportFeedback, setExportFeedback] = useState<string | null>(null);

  const activeTab = HERO_PREVIEW_TABS.find((t) => t.id === activeTabId) ?? HERO_PREVIEW_TABS[0];
  const visibleRows = onlyAlerts
    ? activeTab.rows.filter((r) => r.statusType !== 'ok')
    : activeTab.rows;

  const handleExportClick = (format: string) => {
    setExportFeedback(`Pronto para exportar "${activeTab.title}" em ${format}`);
    window.setTimeout(() => {
      setExportFeedback((prev) =>
        prev?.includes(format) ? null : prev
      );
    }, 2800);
  };

  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border border-[#D4E2DA] bg-white shadow-[0_24px_64px_rgba(15,36,29,0.10)]">
      {/* Window chrome */}
      <div className="flex items-center justify-between border-b border-[#E6EFEA] bg-[#F7FAF8] px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-[#CBD9D1]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#CBD9D1]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#CBD9D1]" />
          <span className="ml-2 text-xs font-medium text-[#52685F]">
            Planilha Fácil · Editor Interativo
          </span>
        </div>

        {/* Interactive Template Switcher */}
        <div className="flex items-center gap-1 rounded-lg bg-[#E9F1EC] p-0.5" role="tablist" aria-label="Exemplos de planilhas">
          {HERO_PREVIEW_TABS.map((tab) => {
            const isActive = tab.id === activeTabId;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => {
                  setActiveTabId(tab.id);
                  setOnlyAlerts(false);
                }}
                className={`cursor-pointer whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-semibold transition-colors duration-150 ${
                  isActive
                    ? 'bg-white text-[#087653] shadow-xs'
                    : 'text-[#4B6057] hover:text-[#0F241D]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Sheet Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EDF3EF] px-5 py-4">
        <div>
          <h3 className="font-display text-base font-bold text-[#0F241D]">{activeTab.title}</h3>
          <p className="mt-0.5 text-xs text-[#596E65]">{activeTab.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={() => setOnlyAlerts((prev) => !prev)}
          className={`inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors duration-150 ${
            onlyAlerts
              ? 'border-[#B45309]/40 bg-[#FEF3C7] text-[#92400E]'
              : 'border-[#DDE7E1] bg-[#F7FAF8] text-[#354C43] hover:border-[#B6CEC0]'
          }`}
        >
          <Filter className="h-3.5 w-3.5" />
          {onlyAlerts ? 'Mostrando alertas' : 'Filtrar alertas'}
        </button>
      </div>

      {/* KPI Strip inside preview */}
      <div className="grid grid-cols-3 divide-x divide-[#EDF3EF] border-b border-[#EDF3EF] bg-[#FAFDFB]">
        {activeTab.metrics.map((m) => (
          <div key={m.label} className="px-4 py-3">
            <div className="text-[11px] font-medium text-[#5E736A]">{m.label}</div>
            <div className="mt-0.5 font-mono text-sm font-semibold text-[#0F241D] tabular-nums sm:text-base">
              {m.value}
            </div>
            <div className="text-[11px] text-[#087653]">{m.note}</div>
          </div>
        ))}
      </div>

      {/* Spreadsheet table */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[#E6EFEA] bg-[#F3F8F5] text-[11px] font-semibold text-[#4B6057]">
              {activeTab.headers.map((head) => (
                <th key={head} className="whitespace-nowrap px-4 py-2.5">
                  {head}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EEF3F0]">
            {visibleRows.map((row) => (
              <tr key={row.id} className="transition-colors duration-100 hover:bg-[#F8FBF9]">
                <td className="whitespace-nowrap px-4 py-2.5 font-semibold text-[#132922]">
                  {row.col1}
                </td>
                <td className="whitespace-nowrap px-4 py-2.5 font-mono text-[#3F554C] tabular-nums">
                  {row.col2}
                </td>
                <td className="whitespace-nowrap px-4 py-2.5 font-mono text-[#52685F] tabular-nums">
                  {row.col3}
                </td>
                <td className="whitespace-nowrap px-4 py-2.5 font-mono font-medium text-[#132922] tabular-nums">
                  {row.col4}
                </td>
                <td className="whitespace-nowrap px-4 py-2.5">
                  <span
                    className={`inline-flex items-center gap-1 font-semibold ${
                      row.statusType === 'ok'
                        ? 'text-[#087653]'
                        : row.statusType === 'warn'
                          ? 'text-[#B45309]'
                          : 'text-[#B91C1C]'
                    }`}
                  >
                    {row.statusType !== 'ok' && <AlertTriangle className="h-3 w-3 shrink-0" />}
                    {row.statusLabel}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t border-[#DCE7E0] bg-[#F4F9F6]">
              <td colSpan={3} className="px-4 py-2.5 text-xs font-semibold text-[#3C5249]">
                {activeTab.totalLabel}
              </td>
              <td colSpan={2} className="px-4 py-2.5 text-right font-mono text-xs font-bold text-[#087653] tabular-nums">
                {activeTab.totalValue}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      {/* Interactive Export Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E6EFEA] bg-[#F7FAF8] px-4 py-3">
        <span className="flex items-center gap-1.5 text-xs font-medium text-[#475C53]">
          <Download className="h-3.5 w-3.5 text-[#087653]" />
          Testar exportação:
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          {['Excel (.xlsx)', 'PDF c/ Logo', 'CSV', 'ODS'].map((fmt) => (
            <button
              key={fmt}
              type="button"
              onClick={() => handleExportClick(fmt)}
              className="cursor-pointer whitespace-nowrap rounded-md border border-[#D4E2DA] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#183329] transition-colors duration-150 hover:border-[#087653] hover:text-[#087653]"
            >
              {fmt}
            </button>
          ))}
        </div>
      </div>

      {exportFeedback && (
        <div
          role="status"
          className="flex items-center gap-2 border-t border-[#087653]/20 bg-[#E6F5EE] px-4 py-2 text-xs font-semibold text-[#065E43]"
        >
          <Check className="h-3.5 w-3.5 shrink-0" />
          <span>{exportFeedback}</span>
        </div>
      )}
    </div>
  );
}
