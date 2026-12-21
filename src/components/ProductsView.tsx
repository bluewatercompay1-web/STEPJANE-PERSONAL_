import React, { useState } from 'react';
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import {
  createProduct,
  deleteProduct,
  seedStarterProducts,
  updateProduct,
} from '../lib/firestoreService';
import { formatMoney } from '../lib/format';
import { LIMITS, Product, ProductCategory } from '../types';

interface ProductsViewProps {
  products: Product[];
}

export const ProductsView: React.FC<ProductsViewProps> = ({ products }) => {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<ProductCategory>('Producto');
  const [price, setPrice] = useState('');
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [error, setError] = useState('');

  // Inline edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editCategory, setEditCategory] = useState<ProductCategory>('Producto');
  const [editPrice, setEditPrice] = useState('');
  const [editActive, setEditActive] = useState(true);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(price);
    if (!name.trim()) {
      setError('Escribe el nombre del producto o combo.');
      return;
    }
    if (Number.isNaN(num) || num < 0) {
      setError('Ingresa un precio válido en dólares.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await createProduct({ name: name.trim(), category, price: num, active: true });
      setName('');
      setPrice('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo agregar el producto.');
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (product: Product) => {
    setEditingId(product.id);
    setEditName(product.name);
    setEditCategory(product.category);
    setEditPrice(String(product.price));
    setEditActive(product.active);
    setError('');
  };

  const saveEdit = async () => {
    if (!editingId) return;
    const num = parseFloat(editPrice);
    if (!editName.trim() || Number.isNaN(num) || num < 0) {
      setError('Verifica el nombre y el precio del artículo.');
      return;
    }
    try {
      await updateProduct(editingId, {
        name: editName.trim(),
        category: editCategory,
        price: num,
        active: editActive,
      });
      setEditingId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar.');
    }
  };

  const handleSeedExamples = async () => {
    setSeeding(true);
    setError('');
    try {
      await seedStarterProducts();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron crear los ejemplos.');
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-slate-900 tracking-tight">
          Productos y combos
        </h1>
        <p className="text-sm text-slate-600 mt-1.5">
          Agrega y edita tu catálogo aquí para seleccionarlos rápidamente al registrar comprobantes y pagos pendientes.
        </p>
      </div>

      {/* Add Form */}
      <form
        onSubmit={handleAdd}
        className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-7 space-y-4"
      >
        <p className="text-sm font-semibold text-slate-900">Agregar nuevo artículo</p>
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nombre del producto o combo"
            maxLength={LIMITS.NAME_MAX}
            className="sm:col-span-5 px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-slate-400"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as ProductCategory)}
            className="sm:col-span-3 px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-slate-400"
          >
            <option value="Producto">Producto</option>
            <option value="Combo">Combo</option>
          </select>
          <input
            type="number"
            min="0"
            step="0.01"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="Precio ($)"
            className="sm:col-span-2 px-3.5 py-2.5 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-slate-400"
          />
          <button
            type="submit"
            disabled={saving}
            className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#111827] text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-60 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Guardar
          </button>
        </div>
        {error && (
          <p role="alert" className="text-xs font-medium text-[#BE123C]">
            {error}
          </p>
        )}
      </form>

      {/* Catalog List */}
      <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden">
        {products.length === 0 ? (
          <div className="p-10 text-center space-y-4">
            <p className="font-display text-xl font-semibold text-slate-900">
              Tu catálogo está listo para llenarse
            </p>
            <p className="text-sm text-slate-500 max-w-md mx-auto">
              Añade tus productos y combos arriba o carga una lista de ejemplo que podrás editar o borrar cuando quieras.
            </p>
            <button
              type="button"
              onClick={handleSeedExamples}
              disabled={seeding}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-800 hover:bg-slate-50 cursor-pointer"
            >
              {seeding ? 'Cargando ejemplos...' : 'Cargar 4 ejemplos editables'}
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs text-slate-500 border-b border-slate-200 bg-slate-50/70">
                  <th className="py-3.5 px-6 text-left font-medium">Nombre</th>
                  <th className="py-3.5 px-4 text-left font-medium">Tipo</th>
                  <th className="py-3.5 px-4 text-right font-medium">Precio</th>
                  <th className="py-3.5 px-4 text-left font-medium">Estado</th>
                  <th className="py-3.5 px-6 text-right font-medium w-32">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products.map((product) => {
                  const isEditing = editingId === product.id;
                  return (
                    <tr key={product.id} className="hover:bg-slate-50/60">
                      <td className="py-3.5 px-6">
                        {isEditing ? (
                          <input
                            type="text"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            maxLength={LIMITS.NAME_MAX}
                            className="w-full px-2.5 py-1.5 text-sm border border-slate-300 rounded-lg"
                          />
                        ) : (
                          <span className="font-medium text-slate-900">
                            {product.name}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">
                        {isEditing ? (
                          <select
                            value={editCategory}
                            onChange={(e) =>
                              setEditCategory(e.target.value as ProductCategory)
                            }
                            className="px-2 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                          >
                            <option value="Producto">Producto</option>
                            <option value="Combo">Combo</option>
                          </select>
                        ) : (
                          product.category
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                        {isEditing ? (
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={editPrice}
                            onChange={(e) => setEditPrice(e.target.value)}
                            className="w-24 ml-auto px-2 py-1.5 text-xs font-mono text-right border border-slate-300 rounded-lg"
                          />
                        ) : (
                          formatMoney(product.price)
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        {isEditing ? (
                          <button
                            type="button"
                            onClick={() => setEditActive((v) => !v)}
                            className="text-xs font-medium underline text-slate-700 cursor-pointer"
                          >
                            {editActive ? 'Activo' : 'Oculto'}
                          </button>
                        ) : (
                          <span
                            className={`text-xs font-medium ${
                              product.active ? 'text-emerald-700' : 'text-slate-400'
                            }`}
                          >
                            {product.active ? 'Activo' : 'Oculto'}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-6 text-right">
                        {isEditing ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={saveEdit}
                              aria-label="Guardar cambios"
                              className="p-1.5 rounded-lg bg-[#0F766E] text-white cursor-pointer"
                            >
                              <Check className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              aria-label="Cancelar edición"
                              className="p-1.5 rounded-lg bg-slate-200 text-slate-700 cursor-pointer"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => startEdit(product)}
                              aria-label={`Editar ${product.name}`}
                              className="p-2 rounded-lg text-slate-400 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteProduct(product.id)}
                              aria-label={`Eliminar ${product.name}`}
                              className="p-2 rounded-lg text-slate-400 hover:text-[#BE123C] hover:bg-rose-50 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
