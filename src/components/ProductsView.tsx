import {useMemo, useState} from 'react';
import {AlertTriangle, Pencil, Plus, Search, Trash2} from 'lucide-react';
import {GST_RATES, type GstRate, type Product} from '../types';
import {formatINR} from '../utils/billing';
import {ModalSheet} from './ModalSheet';

interface ProductsViewProps {
  products: Product[];
  onAddProduct: () => void;
  onEditProduct: (product: Product) => void;
  onDeleteProduct: (productId: string) => void;
}

type ProductFilter = 'ALL' | 'LOW_STOCK' | GstRate;

export function ProductsView({
  products,
  onAddProduct,
  onEditProduct,
  onDeleteProduct,
}: ProductsViewProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<ProductFilter>('ALL');
  const [pendingDelete, setPendingDelete] = useState<Product | null>(null);

  const lowStockProducts = useMemo(
    () => products.filter((p) => p.stock <= (p.minStockLevel ?? 5)),
    [products],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => {
      const minLevel = p.minStockLevel ?? 5;
      if (filter === 'LOW_STOCK' && p.stock > minLevel) return false;
      if (typeof filter === 'number' && p.gstRate !== filter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        (p.hsnCode && p.hsnCode.toLowerCase().includes(q)) ||
        p.unit.toLowerCase().includes(q)
      );
    });
  }, [products, query, filter]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1B1530]">Products</h1>
          <p className="text-sm text-[#5F5776] mt-0.5 tabular-nums">
            {products.length} {products.length === 1 ? 'item' : 'items'} in catalog
            {lowStockProducts.length > 0 ? ` · ${lowStockProducts.length} low stock` : ''}
          </p>
        </div>
        <button
          type="button"
          onClick={onAddProduct}
          className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-2.5 rounded-xl bg-[#5B21B6] hover:bg-[#4C1D95] active:scale-[0.98] text-white text-sm font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Product</span>
        </button>
      </div>

      {/* Low Stock Alert Banner */}
      {lowStockProducts.length > 0 && (
        <div
          role="status"
          className="bg-white border border-[#FDE68A] rounded-2xl px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-[#B45309] shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-[#1B1530]">
                Low Stock Alert: {lowStockProducts.length}{' '}
                {lowStockProducts.length === 1 ? 'product needs' : 'products need'} restocking
              </p>
              <p className="text-xs text-[#5F5776] mt-0.5">
                {lowStockProducts
                  .slice(0, 3)
                  .map(
                    (p) =>
                      `${p.name} (${p.stock}/${p.minStockLevel ?? 5} ${p.unit})`,
                  )
                  .join(' · ')}
                {lowStockProducts.length > 3 ? ` · +${lowStockProducts.length - 3} more` : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setFilter(filter === 'LOW_STOCK' ? 'ALL' : 'LOW_STOCK')}
            className="text-xs sm:text-sm font-semibold text-[#5B21B6] hover:text-[#4C1D95] whitespace-nowrap shrink-0 self-start sm:self-center cursor-pointer"
          >
            {filter === 'LOW_STOCK' ? 'Show All Products' : 'View Low Stock'}
          </button>
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#787091] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by product name, SKU, or HSN code..."
            className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-xl bg-white border border-[#E7E3F3] text-sm text-[#1B1530] placeholder:text-[#787091] focus:border-[#5B21B6] outline-none"
          />
        </div>

        <div
          className="flex items-center gap-1 p-1 bg-[#F2EFF9] rounded-xl overflow-x-auto shrink-0"
          role="tablist"
          aria-label="Filter products"
        >
          <button
            type="button"
            role="tab"
            aria-selected={filter === 'ALL'}
            onClick={() => setFilter('ALL')}
            className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              filter === 'ALL'
                ? 'bg-white text-[#5B21B6] shadow-xs'
                : 'text-[#5F5776] hover:text-[#1B1530]'
            }`}
          >
            All
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={filter === 'LOW_STOCK'}
            onClick={() => setFilter('LOW_STOCK')}
            className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              filter === 'LOW_STOCK'
                ? 'bg-white text-[#B45309] shadow-xs'
                : 'text-[#5F5776] hover:text-[#1B1530]'
            }`}
          >
            Low Stock ({lowStockProducts.length})
          </button>
          {GST_RATES.map((rate) => {
            const active = filter === rate;
            return (
              <button
                key={rate}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(rate)}
                className={`min-h-[36px] px-3 py-1.5 rounded-lg font-mono text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-white text-[#5B21B6] shadow-xs'
                    : 'text-[#5F5776] hover:text-[#1B1530]'
                }`}
              >
                {rate}%
              </button>
            );
          })}
        </div>
      </div>

      {/* Product Table / Mobile Cards */}
      <div className="bg-white border border-[#E7E3F3] rounded-2xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-semibold text-[#1B1530]">No products found</p>
            <p className="text-xs text-[#787091] mt-1">
              {products.length === 0
                ? 'Add your first product with HSN code, INR pricing, GST rate, and stock.'
                : 'Try adjusting your search or filter.'}
            </p>
            {products.length === 0 && (
              <button
                type="button"
                onClick={onAddProduct}
                className="mt-4 inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#5B21B6] text-white text-sm font-semibold hover:bg-[#4C1D95] transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Product</span>
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E7E3F3] text-xs font-medium text-[#5F5776]">
                    <th className="py-3 px-5">Product</th>
                    <th className="py-3 px-4">SKU / HSN</th>
                    <th className="py-3 px-4 text-right">Sell Price</th>
                    <th className="py-3 px-4 text-right">Purchase</th>
                    <th className="py-3 px-4 text-right">GST</th>
                    <th className="py-3 px-4 text-right">Stock / Min</th>
                    <th className="py-3 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E7E3F3] text-sm">
                  {filtered.map((product) => {
                    const minLevel = product.minStockLevel ?? 5;
                    const isOut = product.stock === 0;
                    const isLow = product.stock <= minLevel;
                    return (
                      <tr key={product.id} className="hover:bg-[#F8F7FC] transition-colors">
                        <td className="py-3.5 px-5">
                          <p className="font-medium text-[#1B1530]">{product.name}</p>
                          <p className="text-xs text-[#787091]">Unit: {product.unit}</p>
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs text-[#5F5776] whitespace-nowrap">
                          <span className="block text-[#1B1530]">{product.code}</span>
                          <span className="block text-[#787091]">
                            HSN {product.hsnCode || '—'}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-[#1B1530] whitespace-nowrap">
                          {formatINR(product.price)}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs text-[#5F5776] whitespace-nowrap">
                          {product.purchasePrice !== undefined
                            ? formatINR(product.purchasePrice)
                            : '—'}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs font-medium text-[#5B21B6] whitespace-nowrap">
                          {product.gstRate}%
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <span
                            className={`font-mono tabular-nums text-sm font-medium ${
                              isOut
                                ? 'text-[#B91C1C]'
                                : isLow
                                  ? 'text-[#B45309]'
                                  : 'text-[#1B1530]'
                            }`}
                          >
                            {product.stock} / {minLevel} {product.unit}
                          </span>
                          {isOut ? (
                            <p className="text-[11px] font-semibold text-[#B91C1C]">Out of stock</p>
                          ) : isLow ? (
                            <p className="text-[11px] font-semibold text-[#B45309]">Low stock</p>
                          ) : null}
                        </td>
                        <td className="py-3.5 px-5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onEditProduct(product)}
                              aria-label={`Edit ${product.name}`}
                              className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-[#5F5776] hover:text-[#5B21B6] hover:bg-[#F5F2FF] transition-colors cursor-pointer"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setPendingDelete(product)}
                              aria-label={`Delete ${product.name}`}
                              className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-[#5F5776] hover:text-[#B91C1C] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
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

            {/* Mobile Card Rows */}
            <div className="md:hidden divide-y divide-[#E7E3F3]">
              {filtered.map((product) => {
                const minLevel = product.minStockLevel ?? 5;
                const isOut = product.stock === 0;
                const isLow = product.stock <= minLevel;
                return (
                  <div key={product.id} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#1B1530]">{product.name}</p>
                        <p className="text-xs text-[#787091] mt-0.5 tabular-nums">
                          <span className="font-mono">{product.code}</span>
                          {product.hsnCode ? ` · HSN ${product.hsnCode}` : ''}
                          {' · '}
                          <span className="font-mono font-medium text-[#5B21B6]">
                            GST {product.gstRate}%
                          </span>
                        </p>
                      </div>

                      <div className="text-right shrink-0">
                        <p className="font-mono tabular-nums text-base font-semibold text-[#1B1530]">
                          {formatINR(product.price)}
                        </p>
                        <p className="text-[11px] text-[#787091] font-mono tabular-nums">
                          {product.purchasePrice !== undefined
                            ? `Buy ${formatINR(product.purchasePrice)}`
                            : `Per ${product.unit}`}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 pt-1">
                      <p
                        className={`text-xs font-medium tabular-nums ${
                          isOut
                            ? 'text-[#B91C1C]'
                            : isLow
                              ? 'text-[#B45309]'
                              : 'text-[#5F5776]'
                        }`}
                      >
                        Stock: {product.stock} {product.unit} · Min: {minLevel}
                        {isOut ? ' · Out of stock' : isLow ? ' · Low stock' : ''}
                      </p>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onEditProduct(product)}
                          aria-label={`Edit ${product.name}`}
                          className="min-h-[38px] px-2.5 rounded-lg text-xs font-medium text-[#5B21B6] hover:bg-[#F5F2FF] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingDelete(product)}
                          aria-label={`Delete ${product.name}`}
                          className="min-h-[38px] px-2.5 rounded-lg text-xs font-medium text-[#B91C1C] hover:bg-[#FEF2F2] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      <ModalSheet
        isOpen={pendingDelete !== null}
        onClose={() => setPendingDelete(null)}
        title="Delete Product"
        subtitle="Please confirm before removing this item from your catalog."
        maxWidthClass="sm:max-w-md"
      >
        {pendingDelete && (
          <div className="space-y-5">
            <div className="space-y-1">
              <p className="text-sm text-[#1B1530] leading-relaxed">
                Are you sure you want to delete{' '}
                <span className="font-semibold">{pendingDelete.name}</span> ({pendingDelete.code}
                )?
              </p>
              <p className="text-xs text-[#787091]">
                Existing invoices containing this product will remain intact.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setPendingDelete(null)}
                className="min-h-[44px] px-5 py-2 rounded-xl bg-[#F2EFF9] hover:bg-[#E7E3F3] text-[#1B1530] text-sm font-medium transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteProduct(pendingDelete.id);
                  setPendingDelete(null);
                }}
                className="min-h-[44px] px-5 py-2 rounded-xl bg-[#B91C1C] hover:bg-[#991B1B] text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                Delete Product
              </button>
            </div>
          </div>
        )}
      </ModalSheet>
    </div>
  );
}
