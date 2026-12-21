import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Clock,
  FileText,
  Plus,
  Receipt as ReceiptIcon,
} from 'lucide-react';
import {
  formatDateES,
  formatMoney,
  formatMonthLabelES,
  getPartnerBadgeStyle,
} from '../lib/format';
import { PendingPayment, Receipt } from '../types';

interface DashboardViewProps {
  partnerName: string;
  receipts: Receipt[];
  pendingPayments: PendingPayment[];
  onNewReceipt: () => void;
  onGoPending: () => void;
  onGoReceipts: () => void;
  onGoProducts: () => void;
  onOpenInvoice: (receipt: Receipt) => void;
  productCount: number;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  partnerName,
  receipts,
  pendingPayments,
  onNewReceipt,
  onGoPending,
  onGoReceipts,
  onGoProducts,
  onOpenInvoice,
  productCount,
}) => {
  const [period, setPeriod] = useState<'all' | string>('all');
  const [selectedSplit, setSelectedSplit] = useState<'both' | 'stephany' | 'janeth'>('both');

  const months = useMemo(() => {
    const s = new Set<string>();
    receipts.forEach((r) => {
      if (r.transferDate?.length >= 7) s.add(r.transferDate.slice(0, 7));
    });
    return Array.from(s).sort((a, b) => b.localeCompare(a));
  }, [receipts]);

  const scopedReceipts = useMemo(
    () =>
      period === 'all'
        ? receipts
        : receipts.filter((r) => r.transferDate.startsWith(period)),
    [receipts, period]
  );

  const openPending = useMemo(
    () => pendingPayments.filter((p) => p.status === 'pending'),
    [pendingPayments]
  );

  const totalCollected = useMemo(
    () => scopedReceipts.reduce((sum, r) => sum + r.transferAmount, 0),
    [scopedReceipts]
  );
  const half = totalCollected / 2;

  const totalPendingAmount = useMemo(
    () => openPending.reduce((sum, p) => sum + p.pendingAmount, 0),
    [openPending]
  );

  const stephanySold = useMemo(
    () =>
      scopedReceipts
        .filter((r) => r.seller === 'Stephany Ortiz')
        .reduce((sum, r) => sum + r.transferAmount, 0),
    [scopedReceipts]
  );
  const janethSold = useMemo(
    () =>
      scopedReceipts
        .filter((r) => r.seller === 'Janeth Bejarano')
        .reduce((sum, r) => sum + r.transferAmount, 0),
    [scopedReceipts]
  );

  const stephanyReceived = useMemo(
    () =>
      scopedReceipts
        .filter((r) => r.accountEmail === 'stephanyortizcantos68@gmail.com')
        .reduce((sum, r) => sum + r.transferAmount, 0),
    [scopedReceipts]
  );
  const janethReceived = useMemo(
    () =>
      scopedReceipts
        .filter((r) => r.accountEmail === 'janethbejarano210@gmail.com')
        .reduce((sum, r) => sum + r.transferAmount, 0),
    [scopedReceipts]
  );

  const stephanySharePct =
    totalCollected > 0 ? Math.round((stephanySold / totalCollected) * 100) : 50;
  const janethSharePct = totalCollected > 0 ? 100 - stephanySharePct : 50;

  return (
    <div className="space-y-8">
      {/* Editorial Greeting + Primary Actions */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.6rem] font-semibold text-slate-900 tracking-tight leading-[1.1] text-balance">
            Hola, {partnerName.split(' ')[0]}
          </h1>
          <p className="text-sm sm:text-base text-slate-600">
            Resumen compartido de comprobantes pagados, pedidos pendientes y división exacta entre ambas socias.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onGoPending}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-800 text-sm font-semibold hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Clock className="w-4 h-4 text-[#B45309]" />
            Pago pendiente
          </button>
          <button
            type="button"
            onClick={onNewReceipt}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#BE123C] text-white text-sm font-semibold hover:bg-[#9F1239] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Nuevo comprobante
          </button>
        </div>
      </div>

      {/* Period Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl">
          <button
            type="button"
            onClick={() => setPeriod('all')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
              period === 'all'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Todo el historial
          </button>
          {months.slice(0, 3).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setPeriod(m)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                period === m
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {formatMonthLabelES(m)}
            </button>
          ))}
        </div>

        <p className="text-xs text-slate-500">
          {scopedReceipts.length} comprobante{scopedReceipts.length === 1 ? '' : 's'}
          {' · '}
          {openPending.length} pendiente{openPending.length === 1 ? '' : 's'}
          {' · '}
          <button
            type="button"
            onClick={onGoProducts}
            className="underline hover:text-slate-900 cursor-pointer"
          >
            {productCount} producto{productCount === 1 ? '' : 's'}
          </button>
        </p>
      </div>

      {/* 4-Column KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-3xl p-6 space-y-2">
          <p className="text-xs font-medium text-slate-500">Total acumulado</p>
          <p className="font-mono text-2xl sm:text-[1.7rem] font-semibold text-slate-900 tabular-nums">
            {formatMoney(totalCollected)}
          </p>
          <p className="text-xs text-slate-500">
            {scopedReceipts.length} comprobante{scopedReceipts.length === 1 ? '' : 's'} pagado{scopedReceipts.length === 1 ? '' : 's'}
          </p>
        </div>

        <div className="bg-[#FFF1F2] border border-[#FECDD3] rounded-3xl p-6 space-y-2">
          <p className="text-xs font-medium text-[#9F1239]">Mitad Stephany (50%)</p>
          <p className="font-mono text-2xl sm:text-[1.7rem] font-semibold text-[#9F1239] tabular-nums">
            {formatMoney(half)}
          </p>
          <p className="text-xs text-[#9F1239]/80 tabular-nums">
            En su cuenta: {formatMoney(stephanyReceived)}
          </p>
        </div>

        <div className="bg-[#F0FDFA] border border-[#99F6E4] rounded-3xl p-6 space-y-2">
          <p className="text-xs font-medium text-[#115E59]">Mitad Janeth (50%)</p>
          <p className="font-mono text-2xl sm:text-[1.7rem] font-semibold text-[#115E59] tabular-nums">
            {formatMoney(half)}
          </p>
          <p className="text-xs text-[#115E59]/80 tabular-nums">
            En su cuenta: {formatMoney(janethReceived)}
          </p>
        </div>

        <button
          type="button"
          onClick={onGoPending}
          className="bg-[#FFFBEB] border border-[#FDE68A] rounded-3xl p-6 space-y-2 text-left hover:border-[#D97706] transition-colors cursor-pointer"
        >
          <p className="text-xs font-medium text-[#92400E]">Por cobrar (pendientes)</p>
          <p className="font-mono text-2xl sm:text-[1.7rem] font-semibold text-[#92400E] tabular-nums">
            {formatMoney(totalPendingAmount)}
          </p>
          <p className="text-xs text-[#92400E]/80 inline-flex items-center gap-1">
            {openPending.length} pedido{openPending.length === 1 ? '' : 's'} abierto{openPending.length === 1 ? '' : 's'}
            <ArrowRight className="w-3 h-3" />
          </p>
        </button>
      </div>

      {/* Partner Breakdown & Interactive Split Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Recent Receipts */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-3xl p-6 sm:p-7 flex flex-col">
          <div className="flex items-center justify-between gap-4 pb-5 border-b border-slate-100">
            <h2 className="font-display text-2xl font-semibold text-slate-900">
              Últimos comprobantes
            </h2>
            <button
              type="button"
              onClick={onGoReceipts}
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-slate-900 cursor-pointer whitespace-nowrap"
            >
              Ver todos
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {scopedReceipts.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-12 text-center space-y-3">
              <ReceiptIcon className="w-8 h-8 text-slate-300" />
              <p className="text-sm font-medium text-slate-700">
                Todavía no hay comprobantes en este período
              </p>
              <button
                type="button"
                onClick={onNewReceipt}
                className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
              >
                Registrar primer comprobante
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 flex-1">
              {scopedReceipts.slice(0, 6).map((r) => {
                const pStyle = getPartnerBadgeStyle(r.seller);
                return (
                  <div
                    key={r.id}
                    className="py-4 flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {r.customerName}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5 truncate">
                        <span className="font-mono tabular-nums">
                          {formatDateES(r.transferDate)}
                        </span>
                        {' · '}
                        <span className={`font-medium ${pStyle.text}`}>
                          {pStyle.short}
                        </span>
                        {' · '}
                        #{r.receiptNumber}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                        {formatMoney(r.transferAmount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onOpenInvoice(r)}
                        aria-label={`Ver factura ${r.receiptNumber}`}
                        className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors cursor-pointer"
                      >
                        <FileText className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Partner Sales & 50/50 Settlement Panel */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-3xl p-6 sm:p-7 flex flex-col justify-between gap-6">
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-2xl font-semibold text-slate-900">
                Aporte por vendedora
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Comparativo de ventas registradas frente al reparto 50/50.
              </p>
            </div>

            {/* Clean Proportional Bar */}
            <div className="space-y-2">
              <div className="h-3 w-full rounded-full overflow-hidden flex bg-slate-100">
                <div
                  style={{ width: `${stephanySharePct}%` }}
                  className="bg-[#BE123C] transition-all duration-300"
                />
                <div
                  style={{ width: `${janethSharePct}%` }}
                  className="bg-[#0F766E] transition-all duration-300"
                />
              </div>
              <div className="flex items-center justify-between text-xs font-medium">
                <span className="text-[#9F1239] tabular-nums">
                  Stephany · {stephanySharePct}%
                </span>
                <span className="text-[#115E59] tabular-nums">
                  Janeth · {janethSharePct}%
                </span>
              </div>
            </div>

            <div className="divide-y divide-slate-100 border-t border-b border-slate-100 text-sm">
              <div className="py-3 flex items-center justify-between">
                <span className="text-slate-600">Vendido por Stephany</span>
                <span className="font-mono font-semibold text-[#9F1239] tabular-nums">
                  {formatMoney(stephanySold)}
                </span>
              </div>
              <div className="py-3 flex items-center justify-between">
                <span className="text-slate-600">Vendido por Janeth</span>
                <span className="font-mono font-semibold text-[#115E59] tabular-nums">
                  {formatMoney(janethSold)}
                </span>
              </div>
            </div>
          </div>

          {/* Interactive Half Buttons */}
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() =>
                  setSelectedSplit((cur) => (cur === 'stephany' ? 'both' : 'stephany'))
                }
                className={`px-3 py-2.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                  selectedSplit === 'stephany'
                    ? 'bg-[#BE123C] text-white border-[#BE123C]'
                    : 'bg-[#FFF1F2] text-[#9F1239] border-[#FECDD3] hover:border-[#BE123C]'
                }`}
              >
                Mitad Stephany
              </button>
              <button
                type="button"
                onClick={() =>
                  setSelectedSplit((cur) => (cur === 'janeth' ? 'both' : 'janeth'))
                }
                className={`px-3 py-2.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                  selectedSplit === 'janeth'
                    ? 'bg-[#0F766E] text-white border-[#0F766E]'
                    : 'bg-[#F0FDFA] text-[#115E59] border-[#99F6E4] hover:border-[#0F766E]'
                }`}
              >
                Mitad Janeth
              </button>
            </div>

            <div className="bg-slate-50 rounded-2xl p-4 text-xs text-slate-600 leading-relaxed">
              {selectedSplit === 'stephany' && (
                <span>
                  A <strong className="text-[#9F1239]">Stephany Ortiz</strong> le corresponde{' '}
                  <strong className="font-mono tabular-nums text-slate-900">
                    {formatMoney(half)}
                  </strong>{' '}
                  de este período (recibió{' '}
                  <span className="font-mono tabular-nums">
                    {formatMoney(stephanyReceived)}
                  </span>{' '}
                  en su cuenta).
                </span>
              )}
              {selectedSplit === 'janeth' && (
                <span>
                  A <strong className="text-[#115E59]">Janeth Bejarano</strong> le corresponde{' '}
                  <strong className="font-mono tabular-nums text-slate-900">
                    {formatMoney(half)}
                  </strong>{' '}
                  de este período (recibió{' '}
                  <span className="font-mono tabular-nums">
                    {formatMoney(janethReceived)}
                  </span>{' '}
                  en su cuenta).
                </span>
              )}
              {selectedSplit === 'both' && (
                <span>
                  {Math.abs(stephanyReceived - janethReceived) < 0.01 ? (
                    'Las dos cuentas están equilibradas 50/50.'
                  ) : stephanyReceived > janethReceived ? (
                    <>
                      Para cuadrar 50/50, Stephany transfiere{' '}
                      <strong className="font-mono tabular-nums text-slate-900">
                        {formatMoney((stephanyReceived - janethReceived) / 2)}
                      </strong>{' '}
                      a Janeth.
                    </>
                  ) : (
                    <>
                      Para cuadrar 50/50, Janeth transfiere{' '}
                      <strong className="font-mono tabular-nums text-slate-900">
                        {formatMoney((janethReceived - stephanyReceived) / 2)}
                      </strong>{' '}
                      a Stephany.
                    </>
                  )}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
