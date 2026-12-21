import React, { useMemo, useState } from 'react';
import {
  FileText,
  Image as ImageIcon,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { deleteReceiptAndImage } from '../lib/firestoreService';
import {
  formatDateES,
  formatMoney,
  formatMonthLabelES,
  getPartnerBadgeStyle,
} from '../lib/format';
import { Receipt, SellerName } from '../types';

interface ReceiptsListViewProps {
  receipts: Receipt[];
  onNewReceipt: () => void;
  onOpenInvoice: (receipt: Receipt) => void;
}

export const ReceiptsListView: React.FC<ReceiptsListViewProps> = ({
  receipts,
  onNewReceipt,
  onOpenInvoice,
}) => {
  const [search, setSearch] = useState('');
  const [sellerFilter, setSellerFilter] = useState<'Todas' | SellerName>('Todas');
  const [monthFilter, setMonthFilter] = useState<string>('all');
  const [splitFocus, setSplitFocus] = useState<'total' | 'stephany' | 'janeth'>('total');

  const availableMonths = useMemo(() => {
    const set = new Set<string>();
    receipts.forEach((r) => {
      if (r.transferDate?.length >= 7) {
        set.add(r.transferDate.slice(0, 7));
      }
    });
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [receipts]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return receipts.filter((r) => {
      if (sellerFilter !== 'Todas' && r.seller !== sellerFilter) return false;
      if (monthFilter !== 'all' && !r.transferDate.startsWith(monthFilter)) return false;
      if (q) {
        const hay = [
          r.receiptNumber,
          r.customerName,
          r.customerCedula,
          r.bankMethod,
          r.accountEmail,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [receipts, search, sellerFilter, monthFilter]);

  const totalAccumulated = useMemo(
    () => filtered.reduce((sum, r) => sum + r.transferAmount, 0),
    [filtered]
  );
  const halfEach = totalAccumulated / 2;

  const receivedByStephany = useMemo(
    () =>
      filtered
        .filter((r) => r.accountEmail === 'stephanyortizcantos68@gmail.com')
        .reduce((sum, r) => sum + r.transferAmount, 0),
    [filtered]
  );
  const receivedByJaneth = useMemo(
    () =>
      filtered
        .filter((r) => r.accountEmail === 'janethbejarano210@gmail.com')
        .reduce((sum, r) => sum + r.transferAmount, 0),
    [filtered]
  );

  const handleDelete = async (receipt: Receipt) => {
    await deleteReceiptAndImage(receipt.id, receipt.hasProofImage);
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-slate-900 tracking-tight">
            Comprobantes
          </h1>
          <p className="text-sm text-slate-600 mt-1.5">
            {filtered.length} registro{filtered.length === 1 ? '' : 's'} mostrado
            {filtered.length === 1 ? '' : 's'} · Total acumulado:{' '}
            <span className="font-mono font-semibold text-slate-900 tabular-nums">
              {formatMoney(totalAccumulated)}
            </span>
          </p>
        </div>
        <button
          type="button"
          onClick={onNewReceipt}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#BE123C] text-white text-sm font-semibold hover:bg-[#9F1239] transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Nuevo comprobante
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por cliente, cédula, comprobante o banco..."
            className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-slate-400"
          />
        </div>

        <select
          aria-label="Filtrar por mes"
          value={monthFilter}
          onChange={(e) => setMonthFilter(e.target.value)}
          className="px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-slate-400"
        >
          <option value="all">Todos los meses</option>
          {availableMonths.map((mk) => (
            <option key={mk} value={mk}>
              {formatMonthLabelES(mk)}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl shrink-0">
          {(['Todas', 'Stephany Ortiz', 'Janeth Bejarano'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setSellerFilter(tab)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                sellerFilter === tab
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab === 'Todas' ? 'Todas' : tab.split(' ')[0]}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="font-display text-xl font-semibold text-slate-900">
              No hay comprobantes para mostrar
            </p>
            <p className="text-sm text-slate-500 max-w-md mx-auto">
              Registra tu primer comprobante paso a paso para ver aquí el historial, las facturas y la división entre Stephany y Janeth.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs text-slate-500 border-b border-slate-200 bg-slate-50/70">
                  <th className="py-3.5 px-5 text-left font-medium">Fecha</th>
                  <th className="py-3.5 px-4 text-left font-medium">Comprobante</th>
                  <th className="py-3.5 px-4 text-left font-medium">Cliente</th>
                  <th className="py-3.5 px-4 text-left font-medium">Vendedora</th>
                  <th className="py-3.5 px-4 text-left font-medium">Cuenta</th>
                  <th className="py-3.5 px-4 text-right font-medium">Valor</th>
                  <th className="py-3.5 px-5 text-right font-medium">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((r) => {
                  const pStyle = getPartnerBadgeStyle(r.seller);
                  return (
                    <tr key={r.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-5 font-mono text-xs tabular-nums text-slate-600 whitespace-nowrap">
                        {formatDateES(r.transferDate)}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="font-mono text-xs font-semibold text-slate-900">
                          #{r.receiptNumber}
                        </span>
                        {(r.hasProofImage || r.proofUrl) && (
                          <ImageIcon
                            className="w-3.5 h-3.5 text-slate-400 inline ml-1.5"
                            aria-label="Tiene respaldo"
                          />
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-medium text-slate-900 whitespace-nowrap">
                          {r.customerName}
                        </p>
                        <p className="text-xs text-slate-500 whitespace-nowrap">
                          {r.bankMethod}
                          {r.customerCedula ? ` · CI ${r.customerCedula}` : ''}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className={`text-xs font-semibold ${pStyle.text}`}>
                          {r.seller}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-500 whitespace-nowrap">
                        {r.accountEmail === 'stephanyortizcantos68@gmail.com'
                          ? 'stephany...'
                          : 'janeth...'}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-semibold tabular-nums text-slate-900 whitespace-nowrap">
                        {formatMoney(r.transferAmount)}
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onOpenInvoice(r)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            Factura
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(r)}
                            aria-label={`Eliminar comprobante ${r.receiptNumber}`}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-[#BE123C] hover:bg-rose-50 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Bottom Interactive 50/50 Split Buttons (Explicitly Requested) */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h2 className="font-display text-2xl font-semibold text-slate-900">
            División de resultados (50 / 50)
          </h2>
          <p className="text-xs text-slate-500">
            Calculado sobre {filtered.length} comprobante{filtered.length === 1 ? '' : 's'} filtrado{filtered.length === 1 ? '' : 's'}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          <button
            type="button"
            onClick={() => setSplitFocus('total')}
            className={`p-5 rounded-2xl border text-left transition-colors cursor-pointer ${
              splitFocus === 'total'
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-slate-50 text-slate-900 border-slate-200 hover:border-slate-400'
            }`}
          >
            <p
              className={`text-xs font-medium ${
                splitFocus === 'total' ? 'text-white/75' : 'text-slate-500'
              }`}
            >
              Total acumulado
            </p>
            <p className="font-mono text-2xl font-semibold tabular-nums mt-1.5">
              {formatMoney(totalAccumulated)}
            </p>
          </button>

          <button
            type="button"
            onClick={() => setSplitFocus('stephany')}
            className={`p-5 rounded-2xl border text-left transition-colors cursor-pointer ${
              splitFocus === 'stephany'
                ? 'bg-[#BE123C] text-white border-[#BE123C]'
                : 'bg-[#FFF1F2] text-[#9F1239] border-[#FECDD3] hover:border-[#BE123C]'
            }`}
          >
            <p className="text-xs font-medium opacity-90">Mitad Stephany</p>
            <p className="font-mono text-2xl font-semibold tabular-nums mt-1.5">
              {formatMoney(halfEach)}
            </p>
            <p className="text-xs opacity-80 mt-1 tabular-nums">
              Recibido en su cuenta: {formatMoney(receivedByStephany)}
            </p>
          </button>

          <button
            type="button"
            onClick={() => setSplitFocus('janeth')}
            className={`p-5 rounded-2xl border text-left transition-colors cursor-pointer ${
              splitFocus === 'janeth'
                ? 'bg-[#0F766E] text-white border-[#0F766E]'
                : 'bg-[#F0FDFA] text-[#115E59] border-[#99F6E4] hover:border-[#0F766E]'
            }`}
          >
            <p className="text-xs font-medium opacity-90">Mitad Janeth</p>
            <p className="font-mono text-2xl font-semibold tabular-nums mt-1.5">
              {formatMoney(halfEach)}
            </p>
            <p className="text-xs opacity-80 mt-1 tabular-nums">
              Recibido en su cuenta: {formatMoney(receivedByJaneth)}
            </p>
          </button>
        </div>

        {/* Helpful Settlement Note */}
        <p className="text-xs text-slate-600 pt-1">
          {Math.abs(receivedByStephany - receivedByJaneth) < 0.01 ? (
            'Ambas cuentas han recibido exactamente la misma cantidad en este período.'
          ) : receivedByStephany > receivedByJaneth ? (
            <>
              Balance sugerido: para quedar exactas 50/50, la cuenta de{' '}
              <span className="font-semibold text-[#9F1239]">Stephany</span>{' '}
              debe transferir{' '}
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {formatMoney((receivedByStephany - receivedByJaneth) / 2)}
              </span>{' '}
              a <span className="font-semibold text-[#115E59]">Janeth</span>.
            </>
          ) : (
            <>
              Balance sugerido: para quedar exactas 50/50, la cuenta de{' '}
              <span className="font-semibold text-[#115E59]">Janeth</span>{' '}
              debe transferir{' '}
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {formatMoney((receivedByJaneth - receivedByStephany) / 2)}
              </span>{' '}
              a <span className="font-semibold text-[#9F1239]">Stephany</span>.
            </>
          )}
        </p>
      </div>
    </div>
  );
};
