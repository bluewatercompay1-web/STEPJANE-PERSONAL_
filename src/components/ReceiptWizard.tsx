import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  FileText,
  Save,
} from 'lucide-react';
import { createReceiptWithOptionalImage } from '../lib/firestoreService';
import {
  calculateItemsSubtotal,
  formatDateES,
  formatMoney,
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
  Product,
  Receipt,
  SellerName,
} from '../types';
import { OrderItemPicker } from './OrderItemPicker';
import { CompressedProofImage, ReceiptProofField } from './ReceiptProofField';

interface ReceiptWizardProps {
  products: Product[];
  defaultEmail: PartnerEmail;
  onSaved: (savedReceipt: Receipt, previewImage: string | null) => void;
  onCancel: () => void;
}

const STEPS = [
  { num: 1, label: 'Transferencia' },
  { num: 2, label: 'Cliente' },
  { num: 3, label: 'Productos' },
  { num: 4, label: 'Comprobante y resumen' },
] as const;

export const ReceiptWizard: React.FC<ReceiptWizardProps> = ({
  products,
  defaultEmail,
  onSaved,
  onCancel,
}) => {
  const defaultSeller: SellerName =
    defaultEmail === 'janethbejarano210@gmail.com'
      ? 'Janeth Bejarano'
      : 'Stephany Ortiz';

  const [step, setStep] = useState<number>(1);
  const [transferDate, setTransferDate] = useState<string>(getTodayISO());
  const [transferAmount, setTransferAmount] = useState<string>('');
  const [seller, setSeller] = useState<SellerName>(defaultSeller);
  const [accountEmail, setAccountEmail] = useState<PartnerEmail>(defaultEmail);
  const [bankMethod, setBankMethod] = useState<string>('Banco Pichincha');
  const [receiptNumber, setReceiptNumber] = useState<string>('');

  const [customerName, setCustomerName] = useState<string>('');
  const [customerCedula, setCustomerCedula] = useState<string>('');

  const [items, setItems] = useState<OrderLineItem[]>([]);
  const [hasExtraFee, setHasExtraFee] = useState<boolean>(false);

  const [proofUrl, setProofUrl] = useState<string>('');
  const [proofImage, setProofImage] = useState<CompressedProofImage | null>(null);
  const [notes, setNotes] = useState<string>('');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const subtotal = useMemo(() => calculateItemsSubtotal(items), [items]);
  const extraFee = hasExtraFee ? LIMITS.EXTRA_FEE_VALUE : 0;
  const orderTotal = useMemo(() => roundMoney(subtotal + extraFee), [subtotal, extraFee]);
  const parsedTransfer = useMemo(() => {
    const num = parseFloat(transferAmount);
    return Number.isNaN(num) ? orderTotal : roundMoney(Math.max(0, num));
  }, [transferAmount, orderTotal]);

  const validateStep = (targetStep: number): string | null => {
    if (targetStep === 1) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(transferDate)) {
        return 'Selecciona una fecha válida de la transferencia.';
      }
      if (!receiptNumber.trim()) {
        return 'Ingresa el número o nombre del comprobante.';
      }
      if (!bankMethod.trim()) {
        return 'Indica el banco o medio de pago.';
      }
      if (transferAmount.trim() !== '') {
        const val = parseFloat(transferAmount);
        if (Number.isNaN(val) || val < 0 || val > LIMITS.PRICE_MAX) {
          return 'Ingresa un valor de transferencia válido.';
        }
      }
    }
    if (targetStep === 2) {
      if (!customerName.trim()) {
        return 'Escribe el nombre completo de la persona que realizó la transferencia.';
      }
    }
    if (targetStep === 3) {
      if (items.length === 0) {
        return 'Agrega al menos un producto o combo al pedido.';
      }
    }
    if (targetStep === 4) {
      if (proofUrl.trim() && !isValidHttpUrl(proofUrl)) {
        return 'El enlace del comprobante debe iniciar con https:// o http://';
      }
    }
    return null;
  };

  const handleNext = () => {
    const msg = validateStep(step);
    if (msg) {
      setError(msg);
      return;
    }
    setError('');
    if (step === 3 && transferAmount.trim() === '' && orderTotal > 0) {
      setTransferAmount(orderTotal.toFixed(2));
    }
    setStep((s) => Math.min(4, s + 1));
  };

  const handleSave = async () => {
    for (let s = 1; s <= 4; s++) {
      const msg = validateStep(s);
      if (msg) {
        setStep(s);
        setError(msg);
        return;
      }
    }
    setSaving(true);
    setError('');
    try {
      const id = await createReceiptWithOptionalImage({
        receiptNumber: receiptNumber.trim(),
        transferDate,
        transferAmount: parsedTransfer,
        seller,
        accountEmail,
        bankMethod: bankMethod.trim(),
        customerName: customerName.trim(),
        customerCedula: customerCedula.trim(),
        items,
        hasExtraFee,
        proofUrl: proofUrl.trim(),
        proofImage,
        notes: notes.trim(),
      });

      const savedObj: Receipt = {
        id,
        receiptNumber: receiptNumber.trim(),
        transferDate,
        transferAmount: parsedTransfer,
        seller,
        accountEmail,
        bankMethod: bankMethod.trim(),
        customerName: customerName.trim(),
        customerCedula: customerCedula.trim(),
        items,
        subtotal,
        hasExtraFee,
        extraFee,
        totalAmount: orderTotal,
        proofUrl: proofUrl.trim(),
        hasProofImage: Boolean(proofImage),
        sourcePendingId: '',
        notes: notes.trim(),
        createdByUid: '',
        createdByEmail: defaultEmail,
      };
      onSaved(savedObj, proofImage?.dataUrl ?? null);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo guardar el comprobante. Intenta de nuevo.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8 max-w-4xl">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-slate-900 tracking-tight">
            Nuevo comprobante
          </h1>
          <p className="text-sm text-slate-600 mt-1.5">
            Registra el pago paso a paso para generar la factura y calcular la división 50/50.
          </p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors cursor-pointer self-start sm:self-auto whitespace-nowrap"
        >
          Volver al resumen
        </button>
      </div>

      {/* Stepper Bar */}
      <nav aria-label="Pasos del registro" className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {STEPS.map((item) => {
          const isActive = step === item.num;
          const isCompleted = step > item.num;
          return (
            <button
              key={item.num}
              type="button"
              onClick={() => {
                if (item.num < step) {
                  setError('');
                  setStep(item.num);
                } else if (item.num === step + 1) {
                  handleNext();
                }
              }}
              className={`flex items-center gap-2.5 px-3.5 py-3 rounded-2xl border text-left transition-colors cursor-pointer ${
                isActive
                  ? 'bg-slate-900 text-white border-slate-900'
                  : isCompleted
                    ? 'bg-[#F0FDFA] text-[#115E59] border-[#99F6E4]'
                    : 'bg-white text-slate-500 border-slate-200 hover:border-slate-300'
              }`}
            >
              <span
                className={`w-6 h-6 rounded-full text-xs font-mono font-semibold flex items-center justify-center shrink-0 ${
                  isActive
                    ? 'bg-white text-slate-900'
                    : isCompleted
                      ? 'bg-[#0F766E] text-white'
                      : 'bg-slate-100 text-slate-500'
                }`}
              >
                {isCompleted ? <Check className="w-3.5 h-3.5" /> : item.num}
              </span>
              <span className="text-xs font-semibold truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Main Step Surface */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 lg:p-10 space-y-7">
        {step === 1 && (
          <div className="space-y-6">
            <div>
              <h2 className="font-display text-2xl font-semibold text-slate-900">
                1. Datos de la transferencia
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                Indica cuándo se hizo el pago, a qué cuenta llegó y quién realizó la venta.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="space-y-1.5">
                <label htmlFor="rec-date" className="block text-xs font-medium text-slate-700">
                  Fecha de transferencia *
                </label>
                <input
                  id="rec-date"
                  type="date"
                  value={transferDate}
                  onChange={(e) => setTransferDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-slate-400"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="rec-number" className="block text-xs font-medium text-slate-700">
                  Número o nombre de comprobante *
                </label>
                <input
                  id="rec-number"
                  type="text"
                  value={receiptNumber}
                  onChange={(e) => setReceiptNumber(e.target.value)}
                  placeholder="Ej. 00458921 o Comp-Abril-01"
                  maxLength={LIMITS.RECEIPT_NUMBER_MAX}
                  className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-slate-400"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="rec-bank" className="block text-xs font-medium text-slate-700">
                  Banco o medio de pago *
                </label>
                <select
                  id="rec-bank"
                  value={bankMethod}
                  onChange={(e) => setBankMethod(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-slate-400"
                >
                  {PAYMENT_METHODS.map((method) => (
                    <option key={method} value={method}>
                      {method}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="rec-amount" className="block text-xs font-medium text-slate-700">
                  Valor de la transferencia ($)
                </label>
                <input
                  id="rec-amount"
                  type="number"
                  min="0"
                  step="0.01"
                  value={transferAmount}
                  onChange={(e) => setTransferAmount(e.target.value)}
                  placeholder="Se completa con tus productos si lo dejas vacío"
                  className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-slate-400"
                />
              </div>
            </div>

            {/* Seller Selector (2 exclusive options) */}
            <div className="space-y-2 pt-2">
              <p className="text-xs font-medium text-slate-700">
                ¿Quién fue la vendedora? *
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {PARTNERS.map((p) => {
                  const active = seller === p.name;
                  return (
                    <button
                      key={p.name}
                      type="button"
                      onClick={() => setSeller(p.name)}
                      className={`p-4 rounded-2xl border text-left transition-colors cursor-pointer ${
                        active
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-800 border-slate-200 hover:border-slate-400'
                      }`}
                    >
                      <p className="text-sm font-semibold">{p.name}</p>
                      <p
                        className={`text-xs mt-0.5 ${
                          active ? 'text-white/75' : 'text-slate-500'
                        }`}
                      >
                        Registrada como vendedora del pedido
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Account Email Selector (2 authorized emails) */}
            <div className="space-y-2 pt-2">
              <p className="text-xs font-medium text-slate-700">
                Correo de la cuenta que recibió el comprobante *
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {PARTNERS.map((p) => {
                  const active = accountEmail === p.email;
                  return (
                    <button
                      key={p.email}
                      type="button"
                      onClick={() => setAccountEmail(p.email)}
                      style={
                        active
                          ? {
                              backgroundColor: p.softBg,
                              borderColor: p.color,
                              color: p.textColor,
                            }
                          : undefined
                      }
                      className={`p-4 rounded-2xl border text-left transition-colors cursor-pointer ${
                        active
                          ? ''
                          : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                      }`}
                    >
                      <p className="text-sm font-semibold">Cuenta de {p.shortName}</p>
                      <p className="font-mono text-xs mt-1 break-all opacity-85">
                        {p.email}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6">
            <div>
              <h2 className="font-display text-2xl font-semibold text-slate-900">
                2. Datos de quien hizo la transferencia
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                Esta información aparecerá en la factura y en el historial del comprobante.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="space-y-1.5 sm:col-span-2">
                <label htmlFor="cust-name" className="block text-xs font-medium text-slate-700">
                  Nombre completo *
                </label>
                <input
                  id="cust-name"
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Ej. María Fernanda López"
                  maxLength={LIMITS.CUSTOMER_NAME_MAX}
                  className="w-full px-3.5 py-3 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-slate-400"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="cust-cedula" className="block text-xs font-medium text-slate-700">
                  Cédula de identidad
                </label>
                <input
                  id="cust-cedula"
                  type="text"
                  value={customerCedula}
                  onChange={(e) => setCustomerCedula(e.target.value)}
                  placeholder="Ej. 0912345678"
                  maxLength={LIMITS.CEDULA_MAX}
                  className="w-full px-3.5 py-3 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-slate-400"
                />
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-6">
            <div>
              <h2 className="font-display text-2xl font-semibold text-slate-900">
                3. Productos y combos vendidos
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                Selecciona los productos del catálogo, ajusta cantidades o activa el valor adicional de $2.00.
              </p>
            </div>

            <OrderItemPicker
              products={products}
              items={items}
              onChangeItems={setItems}
              hasExtraFee={hasExtraFee}
              onChangeExtraFee={setHasExtraFee}
              onCalculateTotal={(total) => setTransferAmount(total.toFixed(2))}
              accentColor={seller === 'Stephany Ortiz' ? 'rose' : 'teal'}
            />
          </div>
        )}

        {step === 4 && (
          <div className="space-y-7">
            <div>
              <h2 className="font-display text-2xl font-semibold text-slate-900">
                4. Foto del comprobante y resumen final
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                Sube el respaldo de la transferencia y verifica la factura y la mitad de cada una antes de guardar.
              </p>
            </div>

            <ReceiptProofField
              proofUrl={proofUrl}
              onChangeProofUrl={setProofUrl}
              proofImage={proofImage}
              onChangeProofImage={setProofImage}
            />

            <div className="space-y-1.5">
              <label htmlFor="rec-notes" className="block text-xs font-medium text-slate-700">
                Notas adicionales (opcional)
              </label>
              <textarea
                id="rec-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Observaciones de entrega o detalle del pedido..."
                maxLength={LIMITS.NOTES_MAX}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-slate-400 resize-none"
              />
            </div>

            {/* Clean Invoice Preview Summary */}
            <div className="pt-6 border-t border-slate-200 space-y-5">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <FileText className="w-4 h-4 text-slate-500" />
                  Resumen de factura y división
                </div>
                <span className="font-mono text-xs text-slate-500 tabular-nums">
                  {formatDateES(transferDate)} · #{receiptNumber || 'Sin número'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm pb-4 border-b border-slate-100">
                <div>
                  <p className="text-xs text-slate-500">Cliente</p>
                  <p className="font-medium text-slate-900 mt-0.5">{customerName}</p>
                  {customerCedula.trim() && (
                    <p className="font-mono text-xs text-slate-500 tabular-nums">
                      CI {customerCedula}
                    </p>
                  )}
                </div>
                <div>
                  <p className="text-xs text-slate-500">Vendedora</p>
                  <p className="font-medium text-slate-900 mt-0.5">{seller}</p>
                  <p className="text-xs text-slate-500">{bankMethod}</p>
                </div>
                <div className="sm:text-right">
                  <p className="text-xs text-slate-500">Correo comprobante</p>
                  <p className="font-mono text-xs text-slate-700 mt-0.5 break-all">
                    {accountEmail}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-slate-50 rounded-2xl p-4">
                  <p className="text-xs text-slate-500">Total transferido</p>
                  <p className="font-mono text-xl font-semibold text-slate-900 tabular-nums mt-1">
                    {formatMoney(parsedTransfer)}
                  </p>
                  <p className="text-xs text-slate-500 mt-1 tabular-nums">
                    Pedido: {formatMoney(orderTotal)}
                    {hasExtraFee ? ' (inc. +$2)' : ''}
                  </p>
                </div>
                <div className="bg-[#FFF1F2] border border-[#FECDD3] rounded-2xl p-4">
                  <p className="text-xs font-medium text-[#9F1239]">
                    Mitad Stephany (50%)
                  </p>
                  <p className="font-mono text-xl font-semibold text-[#9F1239] tabular-nums mt-1">
                    {formatMoney(parsedTransfer / 2)}
                  </p>
                </div>
                <div className="bg-[#F0FDFA] border border-[#99F6E4] rounded-2xl p-4">
                  <p className="text-xs font-medium text-[#115E59]">
                    Mitad Janeth (50%)
                  </p>
                  <p className="font-mono text-xl font-semibold text-[#115E59] tabular-nums mt-1">
                    {formatMoney(parsedTransfer / 2)}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {error && (
          <p role="alert" className="text-sm font-medium text-[#BE123C]">
            {error}
          </p>
        )}

        {/* Navigation Actions */}
        <div className="pt-6 border-t border-slate-100 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => {
              if (step === 1) {
                onCancel();
              } else {
                setError('');
                setStep((s) => s - 1);
              }
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" />
            {step === 1 ? 'Cancelar' : 'Anterior'}
          </button>

          {step < 4 ? (
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#BE123C] text-white text-sm font-semibold hover:bg-[#9F1239] transition-colors cursor-pointer whitespace-nowrap"
            >
              Siguiente
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#0F766E] text-white text-sm font-semibold hover:bg-[#115E59] transition-colors disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Guardando...' : 'Guardar comprobante'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
