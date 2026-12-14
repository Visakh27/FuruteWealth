import { calculateMonthlyPmt, roundInr } from './math.ts';
import type { AssumptionsMap, HouseGoalCalculation } from './types.ts';

export function calculateHouseGoal(
  assumptions: AssumptionsMap,
  houseCashReadyDec2032: number,
  netSalary2033Monthly: number,
  options?: { isPlotPlusConstruction?: boolean; plotValueOnly?: number },
): HouseGoalCalculation {
  const housePrice = assumptions.housePrice;
  const stampDutyBase =
    options?.isPlotPlusConstruction && options.plotValueOnly != null
      ? options.plotValueOnly
      : housePrice;

  const stampDutyRegAmount = roundInr(stampDutyBase * assumptions.keralaStampDutyRegRate);
  const legalMovingInteriorsCost = assumptions.houseLegalMovingInteriorCosts;
  const downPaymentAvailable =
    houseCashReadyDec2032 - stampDutyRegAmount - legalMovingInteriorsCost;
  const homeLoanNeeded = Math.max(0, housePrice - downPaymentAvailable);
  const ltvPercent = housePrice > 0 ? homeLoanNeeded / housePrice : 0;

  const contractual20YrEmi = calculateMonthlyPmt(
    assumptions.homeLoanRate,
    240,
    homeLoanNeeded,
  );
  const targetPrepayEmi = calculateMonthlyPmt(
    assumptions.homeLoanRate,
    assumptions.homeLoanTargetPayoffMonths,
    homeLoanNeeded,
  );

  const emiTo2033TakeHomePercent =
    netSalary2033Monthly > 0 ? targetPrepayEmi / netSalary2033Monthly : 0;

  return {
    housePrice,
    houseCashReadyDec2032,
    stampDutyRegRate: assumptions.keralaStampDutyRegRate,
    stampDutyRegAmount,
    legalMovingInteriorsCost,
    downPaymentAvailable,
    homeLoanNeeded,
    ltvPercent,
    ltvWithinCap: ltvPercent <= 0.8,
    homeLoanRate: assumptions.homeLoanRate,
    contractual20YrEmi,
    targetPayoffMonths: assumptions.homeLoanTargetPayoffMonths,
    targetPrepayEmi,
    emiTo2033TakeHomePercent,
    emiWithinSafeRange: emiTo2033TakeHomePercent <= 0.35,
  };
}
