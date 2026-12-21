import React, { useMemo, useState } from 'react';
import { Calculator, Minus, Plus, Search, Trash2 } from 'lucide-react';
import {
  calculateItemsSubtotal,
  formatMoney,
  generateSafeId,
  roundMoney,
} from '../lib/format';
import { LIMITS, OrderLineItem, Product, ProductCategory } from '../types';

interface OrderItemPickerProps {
  products: Product[];
  items: OrderLineItem[];
  onChangeItems: (items: OrderLineItem[]) => void;
  hasExtraFee: boolean;
  onChangeExtraFee: (enabled: boolean) => void;
  onCalculateTotal?: (calculatedTotal: number) => void;
  showCalculateButton?: boolean;
  accentColor?: 'rose' | 'teal' | 'amber';
}

export const OrderItemPicker: React.FC<OrderItemPickerProps> = ({
  products,
  items,
  onChangeItems,
  hasExtraFee,
  onChangeExtraFee,
  onCalculateTotal,
  showCalculateButton = true,
  accentColor = 'rose',
}) => {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'Todas' | ProductCategory>('Todas');
  const [customName, setCustomName] = useState('');
  const [customCategory, setCustomCategory] = useState<ProductCategory>('Producto');
  const [customPrice, setCustomPrice] = useState('');
  const [calcFlash, setCalcFlash] = useState(false);

  const activeProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (!p.active) return false;
      if (categoryFilter !== 'Todas' && p.category !== categoryFilter) return false;
      if (q && !p.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [products, search, categoryFilter]);

  const subtotal = calculateItemsSubtotal(items);
  const extraFeeAmount = hasExtraFee ? LIMITS.EXTRA_FEE_VALUE : 0;
  const grandTotal = roundMoney(subtotal + extraFeeAmount);

  const addCatalogProduct = (product: Product) => {
    const existingIndex = items.findIndex((i) => i.productId === product.id);
    if (existingIndex >= 0) {
      const updated = items.map((item, idx) => {
        if (idx !== existingIndex) return item;
        const quantity = Math.min(999, item.quantity + 1);
        return {
          ...item,
          quantity,
          lineTotal: roundMoney(quantity * item.unitPrice),
        };
      });
      onChangeItems(updated);
      return;
    }
    if (items.length >= LIMITS.ITEMS_MAX) return;
    onChangeItems([
      ...items,
      {
        productId: product.id,
        productName: product.name,
        category: product.category,
        quantity: 1,
        unitPrice: roundMoney(product.price),
        lineTotal: roundMoney(product.price),
      },
    ]);
  };

  const addCustomItem = () => {
    const name = customName.trim();
    const price = parseFloat(customPrice);
    if (!name || Number.isNaN(price) || price < 0) return;
    if (items.length >= LIMITS.ITEMS_MAX) return;
    onChangeItems([
      ...items,
      {
        productId: generateSafeId('custom'),
        productName: name.slice(0, LIMITS.NAME_MAX),
        category: customCategory,
        quantity: 1,
        unitPrice: Math.min(LIMITS.PRICE_MAX, roundMoney(price)),
        lineTotal: Math.min(LIMITS.PRICE_MAX, roundMoney(price)),
      },
    ]);
    setCustomName('');
    setCustomPrice('');
  };

  const updateQty = (index: number, delta: number) => {
    const next = items
      .map((item, idx) => {
        if (idx !== index) return item;
        const qty = item.quantity + delta;
        if (qty <= 0) return null;
        const safeQty = Math.min(999, qty);
        return {
          ...item,
          quantity: safeQty,
          lineTotal: roundMoney(safeQty * item.unitPrice),
        };
      })
      .filter((x): x is OrderLineItem => x !== null);
    onChangeItems(next);
  };

  const updatePrice = (index: number, raw: string) => {
    const parsed = parseFloat(raw);
    const safePrice = Number.isNaN(parsed)
      ? 0
      : Math.max(0, Math.min(LIMITS.PRICE_MAX, roundMoney(parsed)));
    const next = items.map((item, idx) => {
      if (idx !== index) return item;
      return {
        ...item,
        unitPrice: safePrice,
        lineTotal: roundMoney(item.quantity * safePrice),
      };
    });
    onChangeItems(next);
  };

  const removeItem = (index: number) => {
    onChangeItems(items.filter((_, idx) => idx !== index));
  };

  const handleCalculate = () => {
    onCalculateTotal?.(grandTotal);
    setCalcFlash(true);
    window.setTimeout(() => setCalcFlash(false), 900);
  };

  const activeAccentBtn =
    accentColor === 'teal'
      ? 'bg-[#0F766E] text-white border-[#0F766E]'
      : accentColor === 'amber'
        ? 'bg-[#B45309] text-white border-[#B45309]'
        : 'bg-[#BE123C] text-white border-[#BE123C]';

  return (
    <div className="space-y-6">
      {/* Catalog Selector */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar producto o combo en tu catálogo..."
              className="w-full pl-9 pr-3 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400"
            />
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl shrink-0">
            {(['Todas', 'Producto', 'Combo'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setCategoryFilter(tab)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  categoryFilter === tab
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {activeProducts.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-56 overflow-y-auto pr-1">
            {activeProducts.map((product) => {
              const selected = items.find((i) => i.productId === product.id);
              return (
                <button
                  key={product.id}
                  type="button"
                  onClick={() => addCatalogProduct(product)}
                  className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                    selected
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-white hover:border-slate-400 text-slate-900'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">
                      {product.name}
                    </p>
                    <p
                      className={`text-xs mt-0.5 ${
                        selected ? 'text-white/75' : 'text-slate-500'
                      }`}
                    >
                      {product.category}
                      {selected ? ` · ${selected.quantity} sel.` : ''}
                    </p>
                  </div>
                  <span className="font-mono text-xs font-semibold tabular-nums shrink-0">
                    {formatMoney(product.price)}
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="py-5 px-4 text-center border border-dashed border-slate-200 rounded-xl bg-slate-50/70">
            <p className="text-sm text-slate-600">
              {products.length === 0
                ? 'Aún no tienes productos cargados en el catálogo. Agrega uno rápido abajo o crea tu lista en la sección Productos.'
                : 'No se encontraron productos con ese filtro.'}
            </p>
          </div>
        )}
      </div>

      {/* Quick manual add */}
      <div className="pt-4 border-t border-slate-200 space-y-2.5">
        <p className="text-xs font-medium text-slate-600">
          ¿Producto no listado? Agrégalo al pedido directamente
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <input
            type="text"
            value={customName}
            onChange={(e) => setCustomName(e.target.value)}
            placeholder="Nombre del producto o combo"
            maxLength={LIMITS.NAME_MAX}
            className="sm:col-span-5 px-3 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-slate-400"
          />
          <select
            value={customCategory}
            onChange={(e) => setCustomCategory(e.target.value as ProductCategory)}
            className="sm:col-span-3 px-3 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-slate-400"
          >
            <option value="Producto">Producto</option>
            <option value="Combo">Combo</option>
          </select>
          <input
            type="number"
            min="0"
            step="0.01"
            value={customPrice}
            onChange={(e) => setCustomPrice(e.target.value)}
            placeholder="Precio $"
            className="sm:col-span-2 px-3 py-2.5 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-slate-400"
          />
          <button
            type="button"
            onClick={addCustomItem}
            disabled={!customName.trim() || customPrice === ''}
            className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold rounded-xl bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Añadir
          </button>
        </div>
      </div>

      {/* Selected Items List */}
      <div className="pt-4 border-t border-slate-200 space-y-3">
        <div className="flex items-center justify-between">
          <p className="text-xs font-medium text-slate-600">
            Productos seleccionados ({items.length})
          </p>
          <span className="font-mono text-xs text-slate-500 tabular-nums">
            Subtotal: {formatMoney(subtotal)}
          </span>
        </div>

        {items.length === 0 ? (
          <p className="text-sm text-slate-500 py-4 text-center border border-dashed border-slate-200 rounded-xl">
            Selecciona al menos un producto o combo para continuar.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 border-t border-b border-slate-200">
            {items.map((item, idx) => (
              <div
                key={`${item.productId}-${idx}`}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-slate-900 truncate">
                    {item.productName}
                  </p>
                  <p className="text-xs text-slate-500">{item.category}</p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <div className="flex items-center border border-slate-200 rounded-lg bg-white">
                    <button
                      type="button"
                      onClick={() => updateQty(idx, -1)}
                      aria-label="Restar cantidad"
                      className="p-1.5 text-slate-600 hover:text-slate-900 cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-7 text-center font-mono text-xs font-semibold tabular-nums">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQty(idx, 1)}
                      aria-label="Sumar cantidad"
                      className="p-1.5 text-slate-600 hover:text-slate-900 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="relative w-24">
                    <span className="text-xs text-slate-400 font-mono absolute left-2.5 top-1/2 -translate-y-1/2">
                      $
                    </span>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      aria-label={`Precio unitario de ${item.productName}`}
                      value={item.unitPrice}
                      onChange={(e) => updatePrice(idx, e.target.value)}
                      className="w-full pl-6 pr-2 py-1.5 text-xs font-mono tabular-nums text-right bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-slate-400"
                    />
                  </div>

                  <span className="w-20 text-right font-mono text-sm font-semibold tabular-nums text-slate-900">
                    {formatMoney(item.lineTotal)}
                  </span>

                  <button
                    type="button"
                    onClick={() => removeItem(idx)}
                    aria-label={`Quitar ${item.productName}`}
                    className="p-1.5 text-slate-400 hover:text-[#BE123C] transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Extra $2 Toggle + Calculate Total Row */}
      <div className="pt-2 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-50 border border-slate-200 rounded-2xl p-4 sm:p-5">
        <div className="space-y-2">
          <p className="text-xs font-medium text-slate-600">
            ¿Agregar valor adicional de $2.00?
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onChangeExtraFee(false)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-xl border transition-colors cursor-pointer whitespace-nowrap ${
                !hasExtraFee
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
              }`}
            >
              No (sin extra)
            </button>
            <button
              type="button"
              onClick={() => onChangeExtraFee(true)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-xl border transition-colors cursor-pointer whitespace-nowrap ${
                hasExtraFee
                  ? activeAccentBtn
                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
              }`}
            >
              Sí, sumar +$2.00
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between md:justify-end gap-5">
          <div className="text-left md:text-right">
            <p className="text-xs text-slate-500">
              {hasExtraFee ? `${formatMoney(subtotal)} + $2.00 extra` : 'Total productos'}
            </p>
            <p
              className={`font-mono text-2xl font-semibold tabular-nums transition-colors ${
                calcFlash ? 'text-emerald-700' : 'text-slate-900'
              }`}
            >
              {formatMoney(grandTotal)}
            </p>
          </div>
          {showCalculateButton && (
            <button
              type="button"
              onClick={handleCalculate}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-300 text-slate-900 text-xs font-semibold hover:bg-slate-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Calculator className="w-4 h-4" />
              Calcular
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
