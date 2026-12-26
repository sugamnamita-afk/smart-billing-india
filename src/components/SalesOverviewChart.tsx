import {useMemo, useState} from 'react';
import type {Invoice} from '../types';
import type {Translations} from '../i18n/translations';
import {formatINR, round2} from '../utils/billing';

type Granularity = 'DAILY' | 'WEEKLY' | 'MONTHLY';

interface ChartBucket {
  key: string;
  label: string;
  fullLabel: string;
  total: number;
  count: number;
}

interface SalesOverviewChartProps {
  invoices: Invoice[];
  t?: Translations;
}

function parseISODate(iso: string): Date {
  const parts = iso.split('-');
  if (parts.length === 3) {
    return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  }
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? new Date() : d;
}

function toISODateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatCompactINR(value: number): string {
  if (value >= 100000) return `₹${(value / 100000).toFixed(1).replace(/\.0$/, '')}L`;
  if (value >= 1000) return `₹${(value / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  return `₹${Math.round(value)}`;
}

function getMonday(date: Date): Date {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return d;
}

export function SalesOverviewChart({invoices, t}: SalesOverviewChartProps) {
  const [granularity, setGranularity] = useState<Granularity>('DAILY');
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);

  const buckets = useMemo<ChartBucket[]>(() => {
    if (invoices.length === 0) return [];

    // Anchor timeline to the latest invoice date (or today if today is later)
    const today = new Date();
    const todayMidnight = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    let anchor = todayMidnight;
    for (const inv of invoices) {
      const d = parseISODate(inv.date);
      if (d > anchor) anchor = d;
    }

    const result: ChartBucket[] = [];
    const lookup = new Map<string, ChartBucket>();

    if (granularity === 'DAILY') {
      for (let i = 6; i >= 0; i--) {
        const d = new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate() - i);
        const key = toISODateKey(d);
        const bucket: ChartBucket = {
          key,
          label: d.toLocaleDateString('en-IN', {day: '2-digit', month: 'short'}),
          fullLabel: d.toLocaleDateString('en-IN', {
            weekday: 'short',
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          }),
          total: 0,
          count: 0,
        };
        result.push(bucket);
        lookup.set(key, bucket);
      }

      for (const inv of invoices) {
        const target = lookup.get(inv.date);
        if (target) {
          target.total = round2(target.total + inv.grandTotal);
          target.count += 1;
        }
      }
    } else if (granularity === 'WEEKLY') {
      const currentMon = getMonday(anchor);
      for (let i = 5; i >= 0; i--) {
        const start = new Date(
          currentMon.getFullYear(),
          currentMon.getMonth(),
          currentMon.getDate() - i * 7,
        );
        const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);
        const key = toISODateKey(start);
        const bucket: ChartBucket = {
          key,
          label: start.toLocaleDateString('en-IN', {day: 'numeric', month: 'short'}),
          fullLabel: `${start.toLocaleDateString('en-IN', {day: 'numeric', month: 'short'})} – ${end.toLocaleDateString('en-IN', {day: 'numeric', month: 'short'})}`,
          total: 0,
          count: 0,
        };
        result.push(bucket);
        lookup.set(key, bucket);
      }

      for (const inv of invoices) {
        const mon = getMonday(parseISODate(inv.date));
        const target = lookup.get(toISODateKey(mon));
        if (target) {
          target.total = round2(target.total + inv.grandTotal);
          target.count += 1;
        }
      }
    } else {
      for (let i = 5; i >= 0; i--) {
        const d = new Date(anchor.getFullYear(), anchor.getMonth() - i, 1);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        const bucket: ChartBucket = {
          key,
          label: d.toLocaleDateString('en-IN', {month: 'short'}),
          fullLabel: d.toLocaleDateString('en-IN', {month: 'long', year: 'numeric'}),
          total: 0,
          count: 0,
        };
        result.push(bucket);
        lookup.set(key, bucket);
      }

      for (const inv of invoices) {
        const d = parseISODate(inv.date);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        const target = lookup.get(key);
        if (target) {
          target.total = round2(target.total + inv.grandTotal);
          target.count += 1;
        }
      }
    }

    return result;
  }, [invoices, granularity]);

  const maxValue = useMemo(() => {
    const rawMax = Math.max(...buckets.map((b) => b.total), 0);
    if (rawMax === 0) return 1000;
    const magnitude = Math.pow(10, Math.floor(Math.log10(rawMax)));
    return Math.ceil(rawMax / magnitude) * magnitude;
  }, [buckets]);

  const periodTotal = useMemo(
    () => round2(buckets.reduce((s, b) => s + b.total, 0)),
    [buckets],
  );
  const periodCount = useMemo(
    () => buckets.reduce((s, b) => s + b.count, 0),
    [buckets],
  );

  const activeBucket =
    buckets.find((b) => b.key === hoveredKey) ??
    [...buckets].reverse().find((b) => b.total > 0) ??
    buckets[buckets.length - 1] ??
    null;

  const yTicks = [0, 0.5, 1].map((ratio) => Math.round(maxValue * ratio));

  return (
    <div className="bg-white rounded-2xl border border-[#DBEAFE] shadow-xs p-5 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-[#1E293B]">
            {t?.salesOverview ?? 'Sales Overview'}
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5 tabular-nums">
            {granularity === 'DAILY'
              ? 'Last 7 days'
              : granularity === 'WEEKLY'
                ? 'Last 6 weeks'
                : 'Last 6 months'}
            {' · '}
            <span className="font-mono font-medium text-[#1E293B]">
              {formatINR(periodTotal, false)}
            </span>
            {' · '}
            {periodCount} {periodCount === 1 ? 'invoice' : 'invoices'}
          </p>
        </div>

        <div
          className="inline-flex p-1 bg-[#EFF6FF] rounded-xl self-start"
          role="tablist"
          aria-label="Sales chart timeframe"
        >
          {(
            [
              {id: 'DAILY', label: t?.daily ?? 'Daily'},
              {id: 'WEEKLY', label: t?.weekly ?? 'Weekly'},
              {id: 'MONTHLY', label: t?.monthly ?? 'Monthly'},
            ] as Array<{id: Granularity; label: string}>
          ).map((opt) => {
            const active = granularity === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setGranularity(opt.id);
                  setHoveredKey(null);
                }}
                className={`min-h-[34px] px-3.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#2563EB] text-white shadow-xs'
                    : 'text-[#475569] hover:text-[#1E293B]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {invoices.length === 0 ? (
        <div className="mt-6 py-12 px-4 rounded-xl bg-[#EFF6FF]/60 text-center">
          <p className="text-sm font-semibold text-[#1E293B]">
            {t?.noSalesData ?? 'No sales data yet'}
          </p>
          <p className="text-xs text-[#64748B] mt-1">
            Create your first sales invoice to see daily, weekly, and monthly trends here.
          </p>
        </div>
      ) : (
        <div className="mt-5 space-y-4">
          {/* Active Point Summary Strip */}
          {activeBucket && (
            <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-[#EFF6FF] text-xs">
              <span className="font-medium text-[#1E293B]">{activeBucket.fullLabel}</span>
              <span className="font-mono tabular-nums text-[#2563EB] font-semibold">
                {formatINR(activeBucket.total)} ({activeBucket.count}{' '}
                {activeBucket.count === 1 ? 'bill' : 'bills'})
              </span>
            </div>
          )}

          {/* Responsive Bar Chart */}
          <div className="flex gap-3 items-stretch h-52 sm:h-56 pt-2">
            {/* Y-Axis Ticks */}
            <div className="flex flex-col justify-between pb-7 text-right font-mono tabular-nums text-[11px] text-[#64748B] w-11 shrink-0">
              {[...yTicks].reverse().map((tick) => (
                <span key={tick}>{formatCompactINR(tick)}</span>
              ))}
            </div>

            {/* Plot Area */}
            <div className="relative flex-1 flex flex-col">
              {/* Grid lines */}
              <div className="relative flex-1 flex items-end gap-2 sm:gap-3.5 px-1">
                <div className="absolute inset-0 flex flex-col justify-between pointer-events-none">
                  {[0, 1, 2].map((i) => (
                    <div
                      key={i}
                      className={`w-full border-b ${
                        i === 2 ? 'border-[#CBD5E1]' : 'border-dashed border-[#E2E8F0]'
                      }`}
                    />
                  ))}
                </div>

                {buckets.map((bucket) => {
                  const pct = maxValue > 0 ? (bucket.total / maxValue) * 100 : 0;
                  const barHeight = bucket.total > 0 ? Math.max(6, pct) : 0;
                  const isActive = activeBucket?.key === bucket.key;

                  return (
                    <button
                      key={bucket.key}
                      type="button"
                      onMouseEnter={() => setHoveredKey(bucket.key)}
                      onFocus={() => setHoveredKey(bucket.key)}
                      onClick={() => setHoveredKey(bucket.key)}
                      aria-label={`${bucket.fullLabel}: ${formatINR(bucket.total)}`}
                      className="relative z-10 flex-1 h-full flex flex-col justify-end items-center group cursor-pointer focus:outline-none"
                    >
                      <div className="w-full max-w-[44px] h-full flex items-end justify-center">
                        {barHeight > 0 ? (
                          <div
                            className={`w-full rounded-t-lg transition-all duration-200 ${
                              isActive
                                ? 'bg-[#2563EB]'
                                : 'bg-[#BFDBFE] group-hover:bg-[#60A5FA]'
                            }`}
                            style={{height: `${barHeight}%`}}
                          />
                        ) : (
                          <div className="w-full h-[3px] rounded-full bg-[#E2E8F0]" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* X-Axis Labels */}
              <div className="flex gap-2 sm:gap-3.5 px-1 pt-2.5 h-7 shrink-0">
                {buckets.map((bucket) => {
                  const isActive = activeBucket?.key === bucket.key;
                  return (
                    <span
                      key={bucket.key}
                      className={`flex-1 text-center text-[11px] truncate tabular-nums ${
                        isActive ? 'font-semibold text-[#2563EB]' : 'text-[#64748B]'
                      }`}
                    >
                      {bucket.label}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
