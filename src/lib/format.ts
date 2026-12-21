import { LIMITS, OrderLineItem, Receipt, SellerName } from '../types';

export function formatMoney(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safe);
}

export function roundMoney(value: number): number {
  return Math.round((Number.isFinite(value) ? value : 0) * 100) / 100;
}

export function getTodayISO(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getCurrentMonthKey(): string {
  return getTodayISO().slice(0, 7);
}

export function formatDateES(isoDate: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate;
  const [y, m, d] = isoDate.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat('es-EC', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatMonthLabelES(monthKey: string): string {
  if (!/^\d{4}-\d{2}$/.test(monthKey)) return monthKey;
  const [y, m] = monthKey.split('-').map(Number);
  const date = new Date(y, m - 1, 1);
  const formatted = new Intl.DateTimeFormat('es-EC', {
    month: 'long',
    year: 'numeric',
  }).format(date);
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export function generateSafeId(prefix: string): string {
  const cleanPrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '');
  const randomPart =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 14)
      : Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
  return `${cleanPrefix}_${Date.now().toString(36)}_${randomPart}`.slice(0, 64);
}

export function isValidHttpUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (trimmed.length > LIMITS.URL_MAX) return false;
  try {
    const url = new URL(trimmed);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
}

export function calculateItemsSubtotal(items: OrderLineItem[]): number {
  return roundMoney(items.reduce((sum, item) => sum + roundMoney(item.lineTotal), 0));
}

export function getPartnerBadgeStyle(seller: SellerName): {
  text: string;
  soft: string;
  border: string;
  solid: string;
  short: string;
} {
  if (seller === 'Stephany Ortiz') {
    return {
      text: 'text-[#9F1239]',
      soft: 'bg-[#FFF1F2]',
      border: 'border-[#FECDD3]',
      solid: 'bg-[#BE123C]',
      short: 'Stephany',
    };
  }
  return {
    text: 'text-[#115E59]',
    soft: 'bg-[#F0FDFA]',
    border: 'border-[#99F6E4]',
    solid: 'bg-[#0F766E]',
    short: 'Janeth',
  };
}

export async function compressImageToDataUrl(file: File): Promise<{
  dataUrl: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
}> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Selecciona un archivo de imagen válido (JPG, PNG o WebP).');
  }

  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error('No se pudo leer la imagen seleccionada.'));
      element.src = bitmapUrl;
    });

    const attempts = [
      { maxDim: 1000, quality: 0.72 },
      { maxDim: 820, quality: 0.62 },
      { maxDim: 660, quality: 0.52 },
      { maxDim: 520, quality: 0.44 },
    ];

    for (const attempt of attempts) {
      const scale = Math.min(1, attempt.maxDim / Math.max(img.width, img.height));
      const targetWidth = Math.max(1, Math.round(img.width * scale));
      const targetHeight = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = targetWidth;
      canvas.height = targetHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('No se pudo procesar la imagen en este navegador.');
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, targetWidth, targetHeight);
      ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
      const dataUrl = canvas.toDataURL('image/jpeg', attempt.quality);
      if (dataUrl.length <= LIMITS.IMAGE_DATA_URL_MAX - 1000) {
        return { dataUrl, mimeType: 'image/jpeg' };
      }
    }

    throw new Error(
      'La imagen sigue siendo demasiado pesada. Intenta con una captura más liviana o pega el enlace de Drive.'
    );
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}

export function buildInvoiceText(receipt: Receipt): string {
  const lines = [
    'FACTURA DE VENTA — Caja Compartida',
    'Stephany Ortiz & Janeth Bejarano',
    '--------------------------------',
    `Comprobante: #${receipt.receiptNumber}`,
    `Fecha: ${formatDateES(receipt.transferDate)}`,
    `Vendedora: ${receipt.seller}`,
    `Correo de cuenta: ${receipt.accountEmail}`,
    `Banco / Medio: ${receipt.bankMethod}`,
    `Cliente: ${receipt.customerName}`,
  ];
  if (receipt.customerCedula.trim()) {
    lines.push(`Cédula: ${receipt.customerCedula}`);
  }
  lines.push('--------------------------------', 'Detalle de productos:');
  receipt.items.forEach((item) => {
    lines.push(
      `• ${item.quantity}x ${item.productName} (${formatMoney(item.unitPrice)}) = ${formatMoney(item.lineTotal)}`
    );
  });
  lines.push('--------------------------------');
  lines.push(`Subtotal: ${formatMoney(receipt.subtotal)}`);
  if (receipt.hasExtraFee) {
    lines.push(`Valor adicional (+$2.00): ${formatMoney(receipt.extraFee)}`);
  }
  lines.push(`Total pedido: ${formatMoney(receipt.totalAmount)}`);
  lines.push(`Valor transferido: ${formatMoney(receipt.transferAmount)}`);
  if (receipt.notes.trim()) {
    lines.push(`Notas: ${receipt.notes}`);
  }
  if (receipt.proofUrl.trim()) {
    lines.push(`Enlace comprobante: ${receipt.proofUrl}`);
  }
  return lines.join('\n');
}
