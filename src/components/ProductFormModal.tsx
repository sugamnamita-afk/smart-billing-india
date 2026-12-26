import React, {useEffect, useState} from 'react';
import {GST_RATES, type GstRate, type Product} from '../types';
import {UNIT_OPTIONS} from '../utils/billing';
import {ModalSheet} from './ModalSheet';

interface ProductFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: Omit<Product, 'id' | 'createdAt'>, editingId?: string) => void;
  initialProduct?: Product | null;
}

interface ProductFieldErrors {
  name?: string;
  code?: string;
  hsnCode?: string;
  price?: string;
  purchasePrice?: string;
  stock?: string;
  minStockLevel?: string;
}

export function ProductFormModal({
  isOpen,
  onClose,
  onSave,
  initialProduct,
}: ProductFormModalProps) {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [hsnCode, setHsnCode] = useState('');
  const [unit, setUnit] = useState('Nos');
  const [price, setPrice] = useState('');
  const [purchasePrice, setPurchasePrice] = useState('');
  const [gstRate, setGstRate] = useState<GstRate>(18);
  const [stock, setStock] = useState('');
  const [minStockLevel, setMinStockLevel] = useState('5');
  const [errors, setErrors] = useState<ProductFieldErrors>({});

  useEffect(() => {
    if (!isOpen) return;
    if (initialProduct) {
      setName(initialProduct.name);
      setCode(initialProduct.code);
      setHsnCode(initialProduct.hsnCode ?? '');
      setUnit(
        UNIT_OPTIONS.includes(initialProduct.unit) ? initialProduct.unit : UNIT_OPTIONS[0],
      );
      setPrice(String(initialProduct.price));
      setPurchasePrice(
        initialProduct.purchasePrice !== undefined ? String(initialProduct.purchasePrice) : '',
      );
      setGstRate(initialProduct.gstRate);
      setStock(String(initialProduct.stock));
      setMinStockLevel(String(initialProduct.minStockLevel ?? 5));
    } else {
      setName('');
      setCode('');
      setHsnCode('');
      setUnit('Nos');
      setPrice('');
      setPurchasePrice('');
      setGstRate(18);
      setStock('0');
      setMinStockLevel('5');
    }
    setErrors({});
  }, [isOpen, initialProduct]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanCode = code.trim().toUpperCase();
    const cleanHsn = hsnCode.replace(/\D/g, '');
    const parsedPrice = Number.parseFloat(price);
    const parsedPurchase =
      purchasePrice.trim() === '' ? undefined : Number.parseFloat(purchasePrice);
    const parsedStock = Number.parseInt(stock, 10);
    const parsedMinStock = Number.parseInt(minStockLevel, 10);

    const nextErrors: ProductFieldErrors = {};

    if (!cleanName) {
      nextErrors.name = 'Product name is required.';
    }
    if (!cleanCode) {
      nextErrors.code = 'Enter a product code or SKU.';
    }
    if (cleanHsn && (cleanHsn.length < 4 || cleanHsn.length > 8)) {
      nextErrors.hsnCode = 'HSN code should be 4 to 8 digits, or leave blank.';
    }
    if (price.trim() === '' || !Number.isFinite(parsedPrice) || parsedPrice < 0) {
      nextErrors.price = 'Enter a valid selling price in INR.';
    }
    if (
      parsedPurchase !== undefined &&
      (!Number.isFinite(parsedPurchase) || parsedPurchase < 0)
    ) {
      nextErrors.purchasePrice = 'Enter a valid purchase price in INR.';
    }
    if (stock.trim() === '' || !Number.isFinite(parsedStock) || parsedStock < 0) {
      nextErrors.stock = 'Enter opening stock quantity (0 or more).';
    }
    if (
      minStockLevel.trim() === '' ||
      !Number.isFinite(parsedMinStock) ||
      parsedMinStock < 0
    ) {
      nextErrors.minStockLevel = 'Enter minimum stock level (0 or more).';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    onSave(
      {
        name: cleanName,
        code: cleanCode,
        hsnCode: cleanHsn || undefined,
        unit,
        price: Math.round(parsedPrice * 100) / 100,
        purchasePrice:
          parsedPurchase !== undefined ? Math.round(parsedPurchase * 100) / 100 : undefined,
        gstRate,
        stock: parsedStock,
        minStockLevel: parsedMinStock,
      },
      initialProduct?.id,
    );
    onClose();
  };

  return (
    <ModalSheet
      isOpen={isOpen}
      onClose={onClose}
      title={initialProduct ? 'Edit Product' : 'Add Product'}
      subtitle="Save product pricing, HSN code, manual GST rate, and stock thresholds locally."
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {/* Product Name (Required) */}
        <div>
          <label htmlFor="prod-name" className="block text-sm font-medium text-[#1B1530] mb-1.5">
            Product Name <span className="text-[#B91C1C]">*</span>
          </label>
          <input
            id="prod-name"
            type="text"
            required
            aria-invalid={Boolean(errors.name)}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (errors.name) setErrors((prev) => ({...prev, name: undefined}));
            }}
            placeholder="e.g., Stainless Steel Bottle 1L"
            className={`w-full min-h-[44px] px-3.5 py-2 rounded-xl border bg-white text-sm text-[#1B1530] placeholder:text-[#787091] outline-none ${
              errors.name
                ? 'border-[#B91C1C] focus:border-[#B91C1C]'
                : 'border-[#E7E3F3] focus:border-[#5B21B6]'
            }`}
          />
          {errors.name && (
            <p role="alert" className="text-xs font-medium text-[#B91C1C] mt-1">
              {errors.name}
            </p>
          )}
        </div>

        {/* SKU & HSN Code */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="prod-code" className="block text-sm font-medium text-[#1B1530] mb-1.5">
              Product Code / SKU <span className="text-[#B91C1C]">*</span>
            </label>
            <input
              id="prod-code"
              type="text"
              aria-invalid={Boolean(errors.code)}
              value={code}
              onChange={(e) => {
                setCode(e.target.value.toUpperCase());
                if (errors.code) setErrors((prev) => ({...prev, code: undefined}));
              }}
              placeholder="PRD-1011"
              className={`w-full min-h-[44px] px-3.5 py-2 rounded-xl border bg-white font-mono text-sm text-[#1B1530] placeholder:text-[#787091] placeholder:font-sans outline-none ${
                errors.code
                  ? 'border-[#B91C1C] focus:border-[#B91C1C]'
                  : 'border-[#E7E3F3] focus:border-[#5B21B6]'
              }`}
            />
            {errors.code && (
              <p role="alert" className="text-xs font-medium text-[#B91C1C] mt-1">
                {errors.code}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="prod-hsn" className="block text-sm font-medium text-[#1B1530] mb-1.5">
              HSN Code <span className="text-xs font-normal text-[#787091]">(Optional)</span>
            </label>
            <input
              id="prod-hsn"
              type="text"
              inputMode="numeric"
              maxLength={8}
              aria-invalid={Boolean(errors.hsnCode)}
              value={hsnCode}
              onChange={(e) => {
                // Only clean digits — intentionally never auto-sets GST rate from HSN.
                setHsnCode(e.target.value.replace(/\D/g, '').slice(0, 8));
                if (errors.hsnCode) setErrors((prev) => ({...prev, hsnCode: undefined}));
              }}
              placeholder="e.g., 7323"
              className={`w-full min-h-[44px] px-3.5 py-2 rounded-xl border bg-white font-mono text-sm text-[#1B1530] placeholder:text-[#787091] placeholder:font-sans outline-none ${
                errors.hsnCode
                  ? 'border-[#B91C1C] focus:border-[#B91C1C]'
                  : 'border-[#E7E3F3] focus:border-[#5B21B6]'
              }`}
            />
            {errors.hsnCode && (
              <p role="alert" className="text-xs font-medium text-[#B91C1C] mt-1">
                {errors.hsnCode}
              </p>
            )}
          </div>
        </div>

        {/* Unit & GST Rate */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-start">
          <div>
            <label htmlFor="prod-unit" className="block text-sm font-medium text-[#1B1530] mb-1.5">
              Unit
            </label>
            <select
              id="prod-unit"
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#E7E3F3] bg-white text-sm text-[#1B1530] focus:border-[#5B21B6] outline-none"
            >
              {UNIT_OPTIONS.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <span className="block text-sm font-medium text-[#1B1530] mb-1.5">
              GST Rate (Manual Selection)
            </span>
            <div className="grid grid-cols-5 gap-1.5" role="radiogroup" aria-label="Select GST rate">
              {GST_RATES.map((rate) => {
                const selected = gstRate === rate;
                return (
                  <button
                    key={rate}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setGstRate(rate)}
                    className={`min-h-[44px] rounded-xl font-mono text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#5B21B6] text-white'
                        : 'bg-[#F2EFF9] text-[#1B1530] hover:bg-[#E7E3F3]'
                    }`}
                  >
                    {rate}%
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-[#787091] mt-1">
              Choose GST rate manually. Not auto-filled from HSN code.
            </p>
          </div>
        </div>

        {/* Selling & Purchase Prices */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="prod-price" className="block text-sm font-medium text-[#1B1530] mb-1.5">
              Selling Price (₹) <span className="text-[#B91C1C]">*</span>
            </label>
            <input
              id="prod-price"
              type="number"
              inputMode="decimal"
              min="0"
              step="0.01"
              aria-invalid={Boolean(errors.price)}
              value={price}
              onChange={(e) => {
                setPrice(e.target.value);
                if (errors.price) setErrors((prev) => ({...prev, price: undefined}));
              }}
              placeholder="0.00"
              className={`w-full min-h-[44px] px-3.5 py-2 rounded-xl border bg-white font-mono tabular-nums text-sm text-[#1B1530] placeholder:text-[#787091] outline-none ${
                errors.price
                  ? 'border-[#B91C1C] focus:border-[#B91C1C]'
                  : 'border-[#E7E3F3] focus:border-[#5B21B6]'
              }`}
            />
            {errors.price && (
              <p role="alert" className="text-xs font-medium text-[#B91C1C] mt-1">
                {errors.price}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="prod-purchase-price"
              className="block text-sm font-medium text-[#1B1530] mb-1.5"
            >
              Purchase Price (₹)
            </label>
            <input
              id="prod-purchase-price"
              type="number"
              inputMode="decimal"
              min="0"
              step="0.01"
              aria-invalid={Boolean(errors.purchasePrice)}
              value={purchasePrice}
              onChange={(e) => {
                setPurchasePrice(e.target.value);
                if (errors.purchasePrice) {
                  setErrors((prev) => ({...prev, purchasePrice: undefined}));
                }
              }}
              placeholder="0.00"
              className={`w-full min-h-[44px] px-3.5 py-2 rounded-xl border bg-white font-mono tabular-nums text-sm text-[#1B1530] placeholder:text-[#787091] outline-none ${
                errors.purchasePrice
                  ? 'border-[#B91C1C] focus:border-[#B91C1C]'
                  : 'border-[#E7E3F3] focus:border-[#5B21B6]'
              }`}
            />
            {errors.purchasePrice && (
              <p role="alert" className="text-xs font-medium text-[#B91C1C] mt-1">
                {errors.purchasePrice}
              </p>
            )}
          </div>
        </div>

        {/* Opening Stock & Minimum Stock Level */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="prod-stock" className="block text-sm font-medium text-[#1B1530] mb-1.5">
              {initialProduct ? 'Current Stock Qty' : 'Opening Stock Qty'}{' '}
              <span className="text-[#B91C1C]">*</span>
            </label>
            <input
              id="prod-stock"
              type="number"
              inputMode="numeric"
              min="0"
              step="1"
              aria-invalid={Boolean(errors.stock)}
              value={stock}
              onChange={(e) => {
                setStock(e.target.value);
                if (errors.stock) setErrors((prev) => ({...prev, stock: undefined}));
              }}
              placeholder="0"
              className={`w-full min-h-[44px] px-3.5 py-2 rounded-xl border bg-white font-mono tabular-nums text-sm text-[#1B1530] placeholder:text-[#787091] outline-none ${
                errors.stock
                  ? 'border-[#B91C1C] focus:border-[#B91C1C]'
                  : 'border-[#E7E3F3] focus:border-[#5B21B6]'
              }`}
            />
            {errors.stock && (
              <p role="alert" className="text-xs font-medium text-[#B91C1C] mt-1">
                {errors.stock}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="prod-min-stock"
              className="block text-sm font-medium text-[#1B1530] mb-1.5"
            >
              Min Stock Level <span className="text-[#B91C1C]">*</span>
            </label>
            <input
              id="prod-min-stock"
              type="number"
              inputMode="numeric"
              min="0"
              step="1"
              aria-invalid={Boolean(errors.minStockLevel)}
              value={minStockLevel}
              onChange={(e) => {
                setMinStockLevel(e.target.value);
                if (errors.minStockLevel) {
                  setErrors((prev) => ({...prev, minStockLevel: undefined}));
                }
              }}
              placeholder="5"
              className={`w-full min-h-[44px] px-3.5 py-2 rounded-xl border bg-white font-mono tabular-nums text-sm text-[#1B1530] placeholder:text-[#787091] outline-none ${
                errors.minStockLevel
                  ? 'border-[#B91C1C] focus:border-[#B91C1C]'
                  : 'border-[#E7E3F3] focus:border-[#5B21B6]'
              }`}
            />
            {errors.minStockLevel ? (
              <p role="alert" className="text-xs font-medium text-[#B91C1C] mt-1">
                {errors.minStockLevel}
              </p>
            ) : (
              <p className="text-[11px] text-[#787091] mt-1">Alert triggers at or below this.</p>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[46px] px-5 py-2 rounded-xl bg-[#F2EFF9] hover:bg-[#E7E3F3] text-[#1B1530] text-sm font-medium transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="min-h-[46px] px-5 py-2 rounded-xl bg-[#5B21B6] hover:bg-[#4C1D95] text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            Save Product
          </button>
        </div>
      </form>
    </ModalSheet>
  );
}
