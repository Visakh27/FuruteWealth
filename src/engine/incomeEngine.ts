import { roundInr, roundToNearest } from './math.ts';
import type {
  AssumptionsMap,
  RetirementEngineRow,
  RetirementIncomeEngineResult,
} from './types.ts';

export function calculateRetirementIncomeEngine(
  assumptions: AssumptionsMap,
  retirementRows: RetirementEngineRow[],
): RetirementIncomeEngineResult {
  const decBeforeRow =
    retirementRows.find((r) => r.year === assumptions.plannedRetirementYear - 1) ??
    retirementRows[retirementRows.length - 1];
  const retireRow =
    retirementRows.find((r) => r.year === assumptions.plannedRetirementYear) ??
    retirementRows[retirementRows.length - 1];

  const totalAssets = decBeforeRow.totalRetirementAssets;
  const spendingYear1Monthly = retireRow.retirementSpendingMonthly;
  const spendingYear1Annual = spendingYear1Monthly * 12;
  const initialWithdrawalRate = totalAssets > 0 ? spendingYear1Annual / totalAssets : 0;

  const b1Amount = roundToNearest(
    2.5 * spendingYear1Annual + assumptions.medicalReserveAtRetirement,
    10000,
  );
  const b2Amount = roundToNearest(5.5 * spendingYear1Annual, 10000);
  const npsAmount = decBeforeRow.npsYearEnd;
  const reitAmount = roundToNearest(0.05 * totalAssets, 10000);
  const goldAmount = roundToNearest(0.09 * totalAssets, 10000);
  const b3Amount = Math.max(
    0,
    totalAssets - b1Amount - b2Amount - npsAmount - reitAmount - goldAmount,
  );

  const safe = (v: number) => (totalAssets > 0 ? v / totalAssets : 0);

  const safeAssetsAlreadyHeld = decBeforeRow.safePotYearEnd + decBeforeRow.epfYearEnd;
  const safeAssetsNeeded = b1Amount + b2Amount;
  const moveFromGrowthToSafe = Math.max(0, safeAssetsNeeded - safeAssetsAlreadyHeld);
  const equityShareAfterRebalance =
    totalAssets > 0 ? (b3Amount + reitAmount + npsAmount * 0.5) / totalAssets : 0;

  const rbiFrsbMonthly = roundInr((3000000 * 0.0805) / 12);
  const gsecSdlMonthly = roundInr((2500000 * 0.073) / 12);
  const reitInvitMonthly = roundInr((reitAmount * 0.06) / 12);
  const bucket1InterestMonthly = roundInr(
    ((b1Amount - assumptions.medicalReserveAtRetirement) * 0.064) / 12,
  );
  const cashIncomeSubtotalMonthly =
    rbiFrsbMonthly + gsecSdlMonthly + reitInvitMonthly + bucket1InterestMonthly;
  const shareCoveredByInterestRent =
    spendingYear1Monthly > 0 ? cashIncomeSubtotalMonthly / spendingYear1Monthly : 0;
  const scssFromAge60Monthly = roundInr((3000000 * 0.082) / 12);

  return {
    totalAssetsDec2048: totalAssets,
    spendingYear1Annual,
    spendingYear1Monthly,
    initialWithdrawalRate,
    bucket1Cash: { amount: b1Amount, share: safe(b1Amount) },
    bucket2BondsBridge: { amount: b2Amount, share: safe(b2Amount) },
    npsLocked: { amount: npsAmount, share: safe(npsAmount) },
    reitInvitSleeve: { amount: reitAmount, share: safe(reitAmount) },
    goldHedge: { amount: goldAmount, share: safe(goldAmount) },
    bucket3Growth: { amount: b3Amount, share: safe(b3Amount) },
    safeAssetsAlreadyHeldDec2048: safeAssetsAlreadyHeld,
    safeAssetsNeeded,
    moveFromGrowthToSafeIn2048: moveFromGrowthToSafe,
    equityShareAfterRebalance,
    illustrativeIncome2049: {
      rbiFrsbMonthly,
      gsecSdlMonthly,
      reitInvitMonthly,
      bucket1InterestMonthly,
      cashIncomeSubtotalMonthly,
      monthlyNeed2049: spendingYear1Monthly,
      shareCoveredByInterestRent,
      scssFromAge60Monthly,
    },
    guardrails: {
      year1WithdrawalAnnual: spendingYear1Annual,
      lowerGuardrailCutRate: 1.2 * initialWithdrawalRate,
      upperGuardrailRaiseRate: 0.8 * initialWithdrawalRate,
    },
  };
}
