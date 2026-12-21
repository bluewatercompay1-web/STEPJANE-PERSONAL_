import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Image as ImageIcon,
  Printer,
  X,
} from 'lucide-react';
import { getReceiptImage } from '../lib/firestoreService';
import {
  buildInvoiceText,
  formatDateES,
  formatMoney,
  getPartnerBadgeStyle,
} from '../lib/format';
import { Receipt } from '../types';

interface InvoiceModalProps {
  receipt: Receipt;
  inlinePreviewImage?: string | null;
  onClose: () => void;
}

export const InvoiceModal: React.FC<InvoiceModalProps> = ({
  receipt,
  inlinePreviewImage,
  onClose,
}) => {
  const [imageUrl, setImageUrl] = useState<string | null>(inlinePreviewImage ?? null);
  const [loadingImage, setLoadingImage] = useState(false);
  const [copied, setCopied] = useState(false);

  const partnerStyle = getPartnerBadgeStyle(receipt.seller);

  useEffect(() => {
    let active = true;
    if (inlinePreviewImage) {
      setImageUrl(inlinePreviewImage);
      return;
    }
    if (!receipt.hasProofImage || !receipt.id) {
      setImageUrl(null);
      return;
    }
    setLoadingImage(true);
    getReceiptImage(receipt.id)
      .then((res) => {
        if (active) setImageUrl(res?.dataUrl ?? null);
      })
      .catch(() => {
        if (active) setImageUrl(null);
      })
      .finally(() => {
        if (active) setLoadingImage(false);
      });

    return () => {
      active = false;
    };
  }, [receipt.id, receipt.hasProofImage, inlinePreviewImage]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(buildInvoiceText(receipt));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[2px] flex items-center justify-center p-4 sm:p-6 overflow-y-auto print-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Factura comprobante ${receipt.receiptNumber}`}
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white border border-slate-200 rounded-2xl overflow-hidden my-auto print-invoice-area"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Action Bar (hidden when printing) */}
        <div className="no-print flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-200 bg-slate-50/70">
          <p className="text-sm font-medium text-slate-700 whitespace-nowrap truncate">
            Factura · Comprobante #{receipt.receiptNumber}
          </p>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 transition-colors cursor-pointer whitespace-nowrap"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  Copiado
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Copiar texto
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-white bg-[#111827] hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              Imprimir
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar factura"
              className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/60 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Invoice Content */}
        <div className="p-6 sm:p-9 space-y-7 max-h-[82vh] overflow-y-auto">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-5 pb-6 border-b border-slate-200">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">
                Caja Compartida
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Stephany Ortiz · Janeth Bejarano
              </p>
            </div>
            <div className="sm:text-right space-y-1">
              <p className="text-xs text-slate-500">Comprobante de venta</p>
              <p className="font-mono text-base font-semibold text-slate-900 tabular-nums">
                #{receipt.receiptNumber}
              </p>
              <p className="text-xs text-slate-600 tabular-nums">
                {formatDateES(receipt.transferDate)}
              </p>
            </div>
          </div>

          {/* Client & Transfer Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-slate-500">Cliente</p>
              <p className="font-semibold text-slate-900 text-base">
                {receipt.customerName}
              </p>
              <p className="font-mono text-xs text-slate-600 tabular-nums">
                {receipt.customerCedula.trim()
                  ? `Cédula: ${receipt.customerCedula}`
                  : 'Cédula no registrada'}
              </p>
            </div>
            <div className="space-y-1.5 sm:text-right">
              <p className="text-xs font-medium text-slate-500">
                Detalles de recepción
              </p>
              <p className={`font-semibold ${partnerStyle.text}`}>
                Vendedora: {receipt.seller}
              </p>
              <p className="text-xs text-slate-600">{receipt.bankMethod}</p>
              <p className="font-mono text-xs text-slate-500 break-all">
                {receipt.accountEmail}
              </p>
            </div>
          </div>

          {/* Itemized Table */}
          <div className="border-t border-b border-slate-200">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs text-slate-500 border-b border-slate-100">
                  <th className="py-3 text-left font-medium">Producto / Combo</th>
                  <th className="py-3 text-right font-medium w-16">Cant.</th>
                  <th className="py-3 text-right font-medium w-24">Precio</th>
                  <th className="py-3 text-right font-medium w-24">Importe</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {receipt.items.map((item, idx) => (
                  <tr key={`${item.productId}-${idx}`}>
                    <td className="py-3 pr-3">
                      <span className="font-medium text-slate-900">
                        {item.productName}
                      </span>
                      <span className="text-xs text-slate-400 ml-2">
                        {item.category}
                      </span>
                    </td>
                    <td className="py-3 text-right font-mono tabular-nums text-slate-700">
                      {item.quantity}
                    </td>
                    <td className="py-3 text-right font-mono tabular-nums text-slate-600">
                      {formatMoney(item.unitPrice)}
                    </td>
                    <td className="py-3 text-right font-mono tabular-nums font-medium text-slate-900">
                      {formatMoney(item.lineTotal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals & 50/50 Split */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-start">
            <div className="space-y-2 text-xs text-slate-600">
              <p className="font-medium text-slate-700">
                Distribución interna (50 / 50)
              </p>
              <div className="flex items-center justify-between py-2 border-b border-slate-100">
                <span className="text-[#9F1239] font-medium">
                  Mitad Stephany Ortiz
                </span>
                <span className="font-mono tabular-nums font-semibold text-slate-900">
                  {formatMoney(receipt.transferAmount / 2)}
                </span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-slate-100">
                <span className="text-[#115E59] font-medium">
                  Mitad Janeth Bejarano
                </span>
                <span className="font-mono tabular-nums font-semibold text-slate-900">
                  {formatMoney(receipt.transferAmount / 2)}
                </span>
              </div>
              {receipt.notes.trim() && (
                <p className="pt-2 text-xs text-slate-500 leading-relaxed">
                  Nota: {receipt.notes}
                </p>
              )}
            </div>

            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-between text-slate-600">
                <span>Subtotal productos</span>
                <span className="font-mono tabular-nums">
                  {formatMoney(receipt.subtotal)}
                </span>
              </div>
              {receipt.hasExtraFee && (
                <div className="flex items-center justify-between text-slate-600">
                  <span>Valor adicional (+$2.00)</span>
                  <span className="font-mono tabular-nums">
                    {formatMoney(receipt.extraFee)}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between pt-3 border-t border-slate-200 text-base font-semibold text-slate-900">
                <span>Total pedido</span>
                <span className="font-mono tabular-nums">
                  {formatMoney(receipt.totalAmount)}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs text-emerald-700 font-medium pt-1">
                <span>Valor transferido (Pagado)</span>
                <span className="font-mono tabular-nums">
                  {formatMoney(receipt.transferAmount)}
                </span>
              </div>
            </div>
          </div>

          {/* Proof Image or External Link */}
          {(receipt.hasProofImage || receipt.proofUrl.trim() || imageUrl) && (
            <div className="pt-5 border-t border-slate-200 space-y-3">
              <div className="flex items-center justify-between gap-4">
                <p className="text-xs font-medium text-slate-600 flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5" />
                  Respaldo del comprobante
                </p>
                {receipt.proofUrl.trim() && (
                  <a
                    href={receipt.proofUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="no-print inline-flex items-center gap-1 text-xs font-medium text-[#0F766E] hover:underline"
                  >
                    Abrir enlace externo
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>

              {loadingImage && (
                <div className="h-40 rounded-xl bg-slate-100 animate-pulse" />
              )}

              {imageUrl && !loadingImage && (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-2 flex justify-center">
                  <img
                    src={imageUrl}
                    alt={`Comprobante ${receipt.receiptNumber}`}
                    referrerPolicy="no-referrer"
                    className="max-h-72 w-auto rounded-lg object-contain"
                  />
                </div>
              )}

              {!imageUrl && !loadingImage && receipt.proofUrl.trim() && (
                <p className="font-mono text-xs text-slate-500 break-all">
                  {receipt.proofUrl}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
