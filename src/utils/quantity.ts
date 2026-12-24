export type QtyUnit = 'kg' | 'g' | 'pkt' | 'piece' | 'unit';

export interface ParsedQty {
  value: number;
  unit: QtyUnit;
  /** Value normalized to grams (for kg/g) or count (for pkt/piece/unit) */
  inBase: number;
  /** Raw unit text suffix when custom */
  rawUnit?: string;
}

const MASS_UNITS = new Set(['kg', 'k', 'kgs', 'kilo', 'g', 'gm', 'gms', 'gram', 'grams']);

function parseNumericPrefix(raw: string): { num: number; rest: string } | null {
  const s = raw.trim();
  if (!s) return null;

  // Mixed fraction e.g. "1 1/2 kg"
  const mixed = s.match(/^(\d+)\s+(\d+)\s*\/\s*(\d+)\s*(.*)$/);
  if (mixed) {
    const whole = Number(mixed[1]);
    const num = Number(mixed[2]);
    const den = Number(mixed[3]);
    if (den > 0) {
      return { num: whole + num / den, rest: mixed[4].trim() };
    }
  }

  // Simple fraction e.g. "1/2 kg", "3/4 kg", "1/4"
  const frac = s.match(/^(\d+)\s*\/\s*(\d+)\s*(.*)$/);
  if (frac) {
    const num = Number(frac[1]);
    const den = Number(frac[2]);
    if (den > 0) {
      return { num: num / den, rest: frac[3].trim() };
    }
  }

  // Decimal or integer e.g. "1.5 kg", "100g", "2 pkt"
  const dec = s.match(/^(\d+(?:\.\d+)?)\s*(.*)$/);
  if (dec) {
    const val = Number(dec[1]);
    if (Number.isFinite(val)) {
      return { num: val, rest: dec[2].trim() };
    }
  }

  return null;
}

function normalizeUnit(rawUnit: string, fallbackUnit?: QtyUnit): QtyUnit {
  const u = rawUnit.toLowerCase().replace(/\./g, '').trim();
  if (!u) return fallbackUnit ?? 'unit';
  if (u === 'kg' || u === 'kgs' || u === 'kilo' || u === 'kilos' || u === 'k') return 'kg';
  if (u === 'g' || u === 'gm' || u === 'gms' || u === 'gram' || u === 'grams') return 'g';
  if (u === 'pkt' || u === 'pkts' || u === 'pack' || u === 'packet' || u === 'packets') return 'pkt';
  if (u === 'piece' || u === 'pieces' || u === 'pc' || u === 'pcs') return 'piece';
  return fallbackUnit && !MASS_UNITS.has(u) ? 'unit' : fallbackUnit ?? 'unit';
}

export function parseQuantity(input: string, fallbackUnit?: QtyUnit): ParsedQty | null {
  const parsed = parseNumericPrefix(input);
  if (!parsed || parsed.num <= 0) return null;

  const unit = normalizeUnit(parsed.rest, fallbackUnit);
  const inBase = unit === 'kg' ? parsed.num * 1000 : parsed.num;

  return {
    value: parsed.num,
    unit,
    inBase,
    rawUnit: parsed.rest || undefined,
  };
}

export function isSameDimension(a: QtyUnit, b: QtyUnit): boolean {
  const aIsMass = a === 'kg' || a === 'g';
  const bIsMass = b === 'kg' || b === 'g';
  if (aIsMass && bIsMass) return true;
  return a === b;
}

export function formatQuantity(value: number, unit: QtyUnit): string {
  const clean = Math.round(value * 1000) / 1000;

  if (unit === 'kg') {
    if (Math.abs(clean - 0.25) < 0.001) return '1/4 kg';
    if (Math.abs(clean - 0.5) < 0.001) return '1/2 kg';
    if (Math.abs(clean - 0.75) < 0.001) return '3/4 kg';
    return `${clean} kg`;
  }

  if (unit === 'g') {
    return `${clean}g`;
  }

  if (unit === 'pkt') {
    return `${clean} pkt`;
  }

  if (unit === 'piece') {
    return clean === 1 ? '1 piece' : `${clean} pcs`;
  }

  return String(clean);
}

export function getQuantityStep(current: ParsedQty, base?: ParsedQty | null): number {
  if (current.unit === 'kg') {
    return 0.5;
  }
  if (current.unit === 'g') {
    const refVal = base && base.unit === 'g' ? base.value : current.value;
    if (refVal <= 25) return 25;
    if (refVal <= 150) return 50;
    return 100;
  }
  return 1;
}

export function stepQuantity(
  currentLabel: string,
  baseLabel: string | undefined,
  direction: 1 | -1,
): { nextLabel: string; parsed: ParsedQty } | null {
  const baseParsed = baseLabel ? parseQuantity(baseLabel) : null;
  const current = parseQuantity(currentLabel, baseParsed?.unit);
  if (!current) return null;

  const step = getQuantityStep(current, baseParsed);
  const nextVal = Math.round((current.value + direction * step) * 1000) / 1000;

  if (nextVal <= 0) return null;

  // Smart display: e.g. if user steps 1000g -> stays nicely formatted; for kg keeps "1/2 kg", "1 kg", "1.5 kg"
  const nextInBase = current.unit === 'kg' ? nextVal * 1000 : nextVal;
  return {
    nextLabel: formatQuantity(nextVal, current.unit),
    parsed: {
      value: nextVal,
      unit: current.unit,
      inBase: nextInBase,
    },
  };
}

export function canStepDown(currentLabel: string, baseLabel?: string): boolean {
  return stepQuantity(currentLabel, baseLabel, -1) !== null;
}

/**
 * Recompute an item's ₹ amount given a new quantity string, its base quantity string, and base ₹ amount.
 * Handles unit conversions seamlessly (e.g. "1/2 kg" -> "1 kg", "100g" -> "250g", "500g" -> "1 kg").
 */
export function calculateScaledAmount(
  newQtyLabel: string,
  baseQtyLabel: string,
  baseAmount: number,
): number | null {
  const baseParsed = parseQuantity(baseQtyLabel);
  if (!baseParsed || baseParsed.inBase <= 0) return null;

  const newParsed = parseQuantity(newQtyLabel, baseParsed.unit);
  if (!newParsed) return null;

  if (!isSameDimension(baseParsed.unit, newParsed.unit)) return null;

  const ratio = newParsed.inBase / baseParsed.inBase;
  const raw = baseAmount * ratio;
  return Math.round(raw * 100) / 100;
}

/**
 * Extract weight in kg from a quantity label (for dynamic Red Chilli rows).
 */
export function getWeightInKg(qtyLabel: string, fallbackUnit: QtyUnit = 'kg'): number | null {
  const parsed = parseQuantity(qtyLabel, fallbackUnit);
  if (!parsed) return null;
  if (parsed.unit === 'kg') return Math.round(parsed.value * 1000) / 1000;
  if (parsed.unit === 'g') return Math.round((parsed.value / 1000) * 1000) / 1000;
  return null;
}
