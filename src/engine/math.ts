/**
 * Deterministic financial math helpers.
 * All monetary outputs are rounded to the nearest Rupee (INR) to match
 * the Excel master tracker and avoid IEEE-754 floating-point drift.
 */

export function roundInr(value: number): number {
  if (!Number.isFinite(value)) return 0;
  const rounded = Math.sign(value) * Math.round(Math.abs(value));
  return rounded === 0 ? 0 : rounded;
}

export function roundToNearest(value: number, step: number): number {
  if (!Number.isFinite(value) || step <= 0) return 0;
  const rounded = Math.sign(value) * Math.round(Math.abs(value) / step + 1e-9) * step;
  return rounded === 0 ? 0 : rounded;
}

/**
 * Standard Excel PMT(monthlyRate, nper, -pv) -> positive monthly payment.
 * Handles 0% interest rate and invalid tenure safely.
 */
export function calculateMonthlyPmt(
  annualRate: number,
  tenureMonths: number,
  principal: number,
): number {
  if (principal <= 0 || tenureMonths <= 0) return 0;
  const r = annualRate / 12;
  if (Math.abs(r) < 1e-12) {
    return roundInr(principal / tenureMonths);
  }
  const factor = Math.pow(1 + r, tenureMonths);
  const pmt = (principal * r * factor) / (factor - 1);
  return roundInr(pmt);
}

/**
 * Monthly compounding of a starting balance plus an end-of-month deposit/withdrawal:
 * ROUND(prevBalance * (1 + annualRate / 12), 0) + netFlow
 */
export function compoundOneMonth(
  prevBalance: number,
  annualRate: number,
  netFlow: number,
): number {
  const grown = roundInr(prevBalance * (1 + annualRate / 12));
  return grown + netFlow;
}

/**
 * Annual compounding with monthly contributions/withdrawals (matches Excel Retirement Engine):
 * prev * (1 + r/12)^12 + monthlyFlow * ((1 + r/12)^12 - 1) / (r/12)
 */
export function compoundYearWithMonthlyFlow(
  prevBalance: number,
  annualRate: number,
  monthlyFlow: number,
  isWithdrawal = false,
): number {
  const r = annualRate / 12;
  if (Math.abs(r) < 1e-12) {
    return roundInr(prevBalance + (isWithdrawal ? -monthlyFlow : monthlyFlow) * 12);
  }
  const growthFactor = Math.pow(1 + r, 12);
  const seriesFactor = (growthFactor - 1) / r;
  const flowTerm = monthlyFlow * seriesFactor;
  const result = prevBalance * growthFactor + (isWithdrawal ? -flowTerm : flowTerm);
  return roundInr(result);
}

export function formatINR(amount: number): string {
  const sign = amount < 0 ? '-' : '';
  const abs = Math.round(Math.abs(amount));
  return `${sign}₹${abs.toLocaleString('en-IN')}`;
}

export function formatLakhsCrores(amount: number): string {
  const sign = amount < 0 ? '-' : '';
  const abs = Math.abs(amount);
  if (abs >= 1e7) {
    return `${sign}₹${(abs / 1e7).toFixed(2)} Cr`;
  }
  if (abs >= 1e5) {
    return `${sign}₹${(abs / 1e5).toFixed(2)} L`;
  }
  return `${sign}₹${Math.round(abs).toLocaleString('en-IN')}`;
}
