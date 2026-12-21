import React, { useMemo, useState } from 'react';
import {
  ArrowRightLeft,
  CheckCircle2,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import {
  createPendingPayment,
  createReceiptWithOptionalImage,
  deletePendingPayment,
} from '../lib/firestoreService';
import {
  calculateItemsSubtotal,
  formatDateES,
  formatMoney,
  getPartnerBadgeStyle,
  getTodayISO,
  isValidHttpUrl,
  roundMoney,
} from '../lib/format';
import {
  LIMITS,
  OrderLineItem,
  PartnerEmail,
  PARTNERS,
  PAYMENT_METHODS,
  PendingPayment,
  Product,
  Receipt,
  SellerName,
} from '../types';
import { OrderItemPicker } from './OrderItemPicker';
import { CompressedProofImage, ReceiptProofField } from './ReceiptProofField';

interface PendingPaymentsViewProps {
  products: Product[];
  pendingPayments: PendingPayment[];
  defaultEmail: PartnerEmail;
  onTransferred: (receipt: Receipt, previewImage: string | null) => void;
}

export const PendingPaymentsView: React.FC<PendingPaymentsViewProps> = ({
  products,
  pendingPayments,
  defaultEmail,
  onTransferred,
}) => {
  const defaultSeller: SellerName =
    defaultEmail === 'janethbejarano210@gmail.com'
      ? 'Janeth Bejarano'
      : 'Stephany Ortiz';

  const [showForm, setShowForm] = useState(false);
  const [filterTab, setFilterTab] = useState<'pending' | 'paid'>('pending');

  // Create form state
  const [orderDate, setOrderDate] = useState<string>(getTodayISO());
  const [seller, setSeller] = useState<SellerName>(defaultSeller);
  const [customerName, setCustomerName] = useState<string>('');
  const [customerCedula, setCustomerCedula] = useState<string>('');
  const [items, setItems] = useState<OrderLineItem[]>([]);
  const [hasExtraFee, setHasExtraFee] = useState<boolean>(false);
  const [calculatedAmount, setCalculatedAmount] = useState<number>(0);
  const [notes, setNotes] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  // Transfer modal state
  const [transferTarget, setTransferTarget] = useState<PendingPayment | null>(null);
  const [tReceiptNumber, setTReceiptNumber] = useState('');
  const [tBank, setTBank] = useState('Banco Pichincha');
  const [tEmail, setTEmail] = useState<PartnerEmail>(defaultEmail);
  const [tDate, setTDate] = useState(getTodayISO());
  const [tAmount, setTAmount] = useState('');
  const [tProofUrl, setTProofUrl] = useState('');
  const [tProofImage, setTProofImage] = useState<CompressedProofImage | null>(null);
  const [transferring, setTransferring] = useState(false);
  const [transferError, setTransferError] = useState('');

  const subtotal = useMemo(() => calculateItemsSubtotal(items), [items]);
  const liveTotal = useMemo(
    () => roundMoney(subtotal + (hasExtraFee ? LIMITS.EXTRA_FEE_VALUE : 0)),
    [subtotal, hasExtraFee]
  );

  const visibleRows = useMemo(
    () => pendingPayments.filter((row) => row.status === filterTab),
    [pendingPayments, filterTab]
  );

  const totalPendingMoney = useMemo(
    () =>
      pendingPayments
        .filter((p) => p.status === 'pending')
        .reduce((acc, p) => acc + p.pendingAmount, 0),
    [pendingPayments]
  );

  const handleCreatePending = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim()) {
      setFormError('Escribe el nombre completo de la persona.');
      return;
    }
    if (items.length === 0) {
      setFormError('Selecciona al menos un producto o combo.');
      return;
    }
    setSaving(true);
    setFormError('');
    try {
      await createPendingPayment({
        orderDate,
        seller,
        customerName: customerName.trim(),
        customerCedula: customerCedula.trim(),
        items,
        hasExtraFee,
        notes: notes.trim(),
      });
      setCustomerName('');
      setCustomerCedula('');
      setItems([]);
      setHasExtraFee(false);
      setCalculatedAmount(0);
      setNotes('');
      setShowForm(false);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'No se pudo guardar el pago pendiente.'
      );
    } finally {
      setSaving(false);
    }
  };

  const openTransferModal = (row: PendingPayment) => {
    setTransferTarget(row);
    setTReceiptNumber('');
    setTBank('Banco Pichincha');
    setTEmail(
      row.seller === 'Janeth Bejarano'
        ? 'janethbejarano210@gmail.com'
        : 'stephanyortizcantos68@gmail.com'
    );
    setTDate(getTodayISO());
    setTAmount(row.pendingAmount.toFixed(2));
    setTProofUrl('');
    setTProofImage(null);
    setTransferError('');
  };

  const handleConfirmTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferTarget) return;
    if (!tReceiptNumber.trim()) {
      setTransferError('Ingresa el número o nombre del comprobante.');
      return;
    }
    if (tProofUrl.trim() && !isValidHttpUrl(tProofUrl)) {
      setTransferError('Ingresa un enlace válido que empiece con https:// o http://');
      return;
    }
    const amountNum = parseFloat(tAmount);
    if (Number.isNaN(amountNum) || amountNum < 0) {
      setTransferError('Ingresa un valor de transferencia válido.');
      return;
    }

    setTransferring(true);
    setTransferError('');
    try {
      const receiptId = await createReceiptWithOptionalImage({
        receiptNumber: tReceiptNumber.trim(),
        transferDate: tDate,
        transferAmount: roundMoney(amountNum),
        seller: transferTarget.seller,
        accountEmail: tEmail,
        bankMethod: tBank,
        customerName: transferTarget.customerName,
        customerCedula: transferTarget.customerCedula,
        items: transferTarget.items,
        hasExtraFee: transferTarget.hasExtraFee,
        proofUrl: tProofUrl.trim(),
        proofImage: tProofImage,
        notes: transferTarget.notes,
        sourcePendingId: transferTarget.id,
      });

      const created: Receipt = {
        id: receiptId,
        receiptNumber: tReceiptNumber.trim(),
        transferDate: tDate,
        transferAmount: roundMoney(amountNum),
        seller: transferTarget.seller,
        accountEmail: tEmail,
        bankMethod: tBank,
        customerName: transferTarget.customerName,
        customerCedula: transferTarget.customerCedula,
        items: transferTarget.items,
        subtotal: transferTarget.subtotal,
        hasExtraFee: transferTarget.hasExtraFee,
        extraFee: transferTarget.extraFee,
        totalAmount: transferTarget.pendingAmount,
        proofUrl: tProofUrl.trim(),
        hasProofImage: Boolean(tProofImage),
        sourcePendingId: transferTarget.id,
        notes: transferTarget.notes,
        createdByUid: '',
        createdByEmail: defaultEmail,
      };
      const imgUrl = tProofImage?.dataUrl ?? null;
      setTransferTarget(null);
      onTransferred(created, imgUrl);
    } catch (err) {
      setTransferError(
        err instanceof Error
          ? err.message
          : 'No se pudo transferir el pago a comprobantes.'
      );
    } finally {
      setTransferring(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-slate-900 tracking-tight">
            Pagos pendientes
          </h1>
          <p className="text-sm text-slate-600 mt-1.5">
            Pedidos por cobrar · Total pendiente:{' '}
            <span className="font-mono font-semibold text-[#B45309] tabular-nums">
              {formatMoney(totalPendingMoney)}
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#B45309] text-white text-sm font-semibold hover:bg-[#92400E] transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {showForm ? 'Cerrar formulario' : 'Registrar pendiente'}
        </button>
      </div>

      {/* Create Pending Payment Form */}
      {showForm && (
        <form
          onSubmit={handleCreatePending}
          className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 space-y-6"
        >
          <div>
            <h2 className="font-display text-2xl font-semibold text-slate-900">
              Nuevo registro de pago pendiente
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Elige los productos, activa si lleva +$2.00 y presiona Calcular para confirmar el valor pendiente.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <div className="space-y-1.5">
              <label htmlFor="pend-date" className="block text-xs font-medium text-slate-700">
                Fecha *
              </label>
              <input
                id="pend-date"
                type="date"
                value={orderDate}
                onChange={(e) => setOrderDate(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-slate-400"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="pend-name" className="block text-xs font-medium text-slate-700">
                Nombre completo del cliente *
              </label>
              <input
                id="pend-name"
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Nombre y apellido"
                maxLength={LIMITS.CUSTOMER_NAME_MAX}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-slate-400"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="pend-cedula" className="block text-xs font-medium text-slate-700">
                Cédula (opcional)
              </label>
              <input
                id="pend-cedula"
                type="text"
                value={customerCedula}
                onChange={(e) => setCustomerCedula(e.target.value)}
                placeholder="0912345678"
                maxLength={LIMITS.CEDULA_MAX}
                className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-slate-400"
              />
            </div>
          </div>

          {/* Seller */}
          <div className="space-y-2">
            <p className="text-xs font-medium text-slate-700">Vendedora *</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-xl">
              {PARTNERS.map((p) => (
                <button
                  key={p.name}
                  type="button"
                  onClick={() => setSeller(p.name)}
                  className={`px-4 py-2.5 rounded-xl border text-sm font-semibold transition-colors cursor-pointer ${
                    seller === p.name
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                  }`}
                >
                  {p.name}
                </button>
              ))}
            </div>
          </div>

          {/* Items Picker with +$2 option + Calculate button */}
          <OrderItemPicker
            products={products}
            items={items}
            onChangeItems={(next) => {
              setItems(next);
              const sub = calculateItemsSubtotal(next);
              setCalculatedAmount(
                roundMoney(sub + (hasExtraFee ? LIMITS.EXTRA_FEE_VALUE : 0))
              );
            }}
            hasExtraFee={hasExtraFee}
            onChangeExtraFee={(enabled) => {
              setHasExtraFee(enabled);
              setCalculatedAmount(
                roundMoney(subtotal + (enabled ? LIMITS.EXTRA_FEE_VALUE : 0))
              );
            }}
            onCalculateTotal={(total) => setCalculatedAmount(total)}
            accentColor="amber"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 items-end">
            <div className="space-y-1.5">
              <label htmlFor="pend-notes" className="block text-xs font-medium text-slate-700">
                Notas (opcional)
              </label>
              <input
                id="pend-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ej. Paga el viernes por la tarde"
                maxLength={LIMITS.NOTES_MAX}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-slate-400"
              />
            </div>
            <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-2xl px-5 py-3 flex items-center justify-between">
              <span className="text-xs font-medium text-[#92400E]">
                Valor pendiente calculado
              </span>
              <span className="font-mono text-xl font-semibold text-[#92400E] tabular-nums">
                {formatMoney(calculatedAmount || liveTotal)}
              </span>
            </div>
          </div>

          {formError && (
            <p role="alert" className="text-sm font-medium text-[#BE123C]">
              {formError}
            </p>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#111827] text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Guardando...' : 'Guardar pendiente'}
            </button>
          </div>
        </form>
      )}

      {/* Filter Tabs */}
      <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl w-fit">
        <button
          type="button"
          onClick={() => setFilterTab('pending')}
          className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
            filterTab === 'pending'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Pendientes ({pendingPayments.filter((p) => p.status === 'pending').length})
        </button>
        <button
          type="button"
          onClick={() => setFilterTab('paid')}
          className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
            filterTab === 'paid'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Transferidos ({pendingPayments.filter((p) => p.status === 'paid').length})
        </button>
      </div>

      {/* Rows */}
      <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden">
        {visibleRows.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="font-display text-xl font-semibold text-slate-900">
              {filterTab === 'pending'
                ? 'No hay pagos pendientes'
                : 'Aún no hay pedidos transferidos'}
            </p>
            <p className="text-sm text-slate-500 max-w-md mx-auto">
              {filterTab === 'pending'
                ? 'Cuando un cliente te haga un pedido y todavía no envíe la transferencia, regístralo aquí para transferirlo luego a Comprobantes.'
                : 'Cuando marques un pago pendiente como pagado y subas su comprobante, aparecerá en este historial.'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {visibleRows.map((row) => {
              const pStyle = getPartnerBadgeStyle(row.seller);
              return (
                <div
                  key={row.id}
                  className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                      <span className="font-mono tabular-nums text-slate-500">
                        {formatDateES(row.orderDate)}
                      </span>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <span className={`font-semibold ${pStyle.text}`}>
                        {row.seller}
                      </span>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <span
                        className={
                          row.status === 'pending'
                            ? 'text-[#B45309] font-medium'
                            : 'text-emerald-700 font-medium inline-flex items-center gap-1'
                        }
                      >
                        {row.status === 'paid' && (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        )}
                        {row.status === 'pending' ? 'Pendiente' : 'Pagado y transferido'}
                      </span>
                    </div>

                    <p className="text-base font-semibold text-slate-900">
                      {row.customerName}
                      {row.customerCedula.trim() && (
                        <span className="font-mono text-xs font-normal text-slate-500 ml-2 tabular-nums">
                          CI {row.customerCedula}
                        </span>
                      )}
                    </p>

                    <p className="text-xs text-slate-600 leading-relaxed">
                      {row.items
                        .map((i) => `${i.quantity}x ${i.productName}`)
                        .join(', ')}
                      {row.hasExtraFee ? ' · Incluye +$2.00 adicional' : ''}
                    </p>
                    {row.notes.trim() && (
                      <p className="text-xs text-slate-500 italic">{row.notes}</p>
                    )}
                  </div>

                  <div className="flex items-center justify-between lg:justify-end gap-4 shrink-0">
                    <div className="text-left lg:text-right">
                      <p className="text-xs text-slate-500">Valor</p>
                      <p className="font-mono text-xl font-semibold text-slate-900 tabular-nums">
                        {formatMoney(row.pendingAmount)}
                      </p>
                    </div>

                    {row.status === 'pending' && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openTransferModal(row)}
                          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0F766E] text-white text-xs font-semibold hover:bg-[#115E59] transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <ArrowRightLeft className="w-3.5 h-3.5" />
                          Transferir a comprobante
                        </button>
                        <button
                          type="button"
                          onClick={() => deletePendingPayment(row.id)}
                          aria-label={`Eliminar pendiente de ${row.customerName}`}
                          className="p-2.5 rounded-xl border border-slate-200 text-slate-400 hover:text-[#BE123C] hover:border-rose-200 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Transfer to Receipt Modal */}
      {transferTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Transferir pago pendiente a comprobantes"
          onClick={() => setTransferTarget(null)}
        >
          <form
            onSubmit={handleConfirmTransfer}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 space-y-6 my-auto max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl font-semibold text-slate-900">
                  Transferir a comprobante
                </h2>
                <p className="text-sm text-slate-500 mt-1">
                  {transferTarget.customerName} ·{' '}
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    {formatMoney(transferTarget.pendingAmount)}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTransferTarget(null)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                aria-label="Cerrar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700">
                  Número o nombre de comprobante *
                </label>
                <input
                  type="text"
                  value={tReceiptNumber}
                  onChange={(e) => setTReceiptNumber(e.target.value)}
                  placeholder="Ej. 00918273"
                  maxLength={LIMITS.RECEIPT_NUMBER_MAX}
                  className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-slate-400"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700">
                  Banco o medio de pago *
                </label>
                <select
                  value={tBank}
                  onChange={(e) => setTBank(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-slate-400"
                >
                  {PAYMENT_METHODS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700">
                  Fecha de pago *
                </label>
                <input
                  type="date"
                  value={tDate}
                  onChange={(e) => setTDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-slate-400"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700">
                  Valor transferido ($) *
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={tAmount}
                  onChange={(e) => setTAmount(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-slate-400"
                />
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-medium text-slate-700">
                Correo del comprobante *
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {PARTNERS.map((p) => (
                  <button
                    key={p.email}
                    type="button"
                    onClick={() => setTEmail(p.email)}
                    className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                      tEmail === p.email
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    <p className="text-xs font-semibold">{p.shortName}</p>
                    <p className="font-mono text-[11px] truncate opacity-80 mt-0.5">
                      {p.email}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            <ReceiptProofField
              proofUrl={tProofUrl}
              onChangeProofUrl={setTProofUrl}
              proofImage={tProofImage}
              onChangeProofImage={setTProofImage}
            />

            {transferError && (
              <p role="alert" className="text-sm font-medium text-[#BE123C]">
                {transferError}
              </p>
            )}

            <div className="flex justify-end gap-3 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setTransferTarget(null)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={transferring}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F766E] text-white text-sm font-semibold hover:bg-[#115E59] disabled:opacity-60 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                {transferring ? 'Transfiriendo...' : 'Confirmar y guardar'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
