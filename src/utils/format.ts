/** Shared number / currency formatting helpers. */

const cad0 = new Intl.NumberFormat('en-CA', {
  style: 'currency',
  currency: 'CAD',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const cad2 = new Intl.NumberFormat('en-CA', {
  style: 'currency',
  currency: 'CAD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** 1234567 -> "1,234,567" (for numeric TextInputs). */
export const formatNumberWithCommas = (value: string): string => {
  const numericValue = value.replace(/\D/g, '');
  return numericValue.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
};

/** "1,234,567" -> 1234567. Returns 0 for empty/invalid input. */
export const parseNumericValue = (value: string): number => {
  return parseFloat(value.replace(/,/g, '')) || 0;
};

/** 1234567 -> "$1,234,567". */
export const formatCurrency = (value: number): string => cad0.format(value);

/** 1234.5 -> "$1,234.50". */
export const formatCurrencyWithCents = (value: number): string => cad2.format(value);

/** Compact axis labels: 1500000 -> "$1.5M", 25000 -> "$25K". */
export const formatShortCurrency = (value: number): string => {
  if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `$${(value / 1_000).toFixed(0)}K`;
  return `$${value.toFixed(0)}`;
};
