import { DEFAULT_ASSUMPTIONS } from './defaults.ts';
import { calculateHouseGoal } from './goals.ts';
import { calculateRetirementIncomeEngine } from './incomeEngine.ts';
import { roundInr } from './math.ts';
import { calculateMonthlyTracker } from './monthlyTracker.ts';
import { calculateRetirementEngine } from './retirementEngine.ts';
import type {
  AssumptionsMap,
  CustomSip,
  FullPlanProjection,
  MonthlyActualOverride,
} from './types.ts';

export * from './defaults.ts';
export * from './goals.ts';
export * from './incomeEngine.ts';
export * from './math.ts';
export * from './monthlyTracker.ts';
export * from './retirementEngine.ts';
export * from './types.ts';

export function calculateFullPlan(
  assumptions: AssumptionsMap = DEFAULT_ASSUMPTIONS,
  overridesByMonth: Record<string, MonthlyActualOverride> = {},
  houseOptions?: { isPlotPlusConstruction?: boolean; plotValueOnly?: number },
  customSips: CustomSip[] = [],
): FullPlanProjection {
  const { rows: monthlyRows, totals: monthlyTotals, carGoal } =
    calculateMonthlyTracker(assumptions, overridesByMonth, customSips);

  const dec2032Row = monthlyRows[monthlyRows.length - 1];
  const houseCashReadyDec2032 = dec2032Row?.houseLiquidBalance ?? 0;

  const netSalary2033Monthly = roundInr(
    assumptions.netMonthlySalary2027 *
      Math.pow(1 + assumptions.salaryGrowthRate, 2033 - 2027),
  );

  const houseGoal = calculateHouseGoal(
    assumptions,
    houseCashReadyDec2032,
    netSalary2033Monthly,
    houseOptions,
  );

  const { rows: retirementRows, readiness } = calculateRetirementEngine(
    assumptions,
    monthlyRows,
    houseGoal.targetPrepayEmi,
  );

  const incomeEngine = calculateRetirementIncomeEngine(assumptions, retirementRows);

  return {
    assumptions,
    monthlyRows,
    monthlyTotals,
    carGoal,
    houseGoal,
    retirementRows,
    readiness,
    incomeEngine,
  };
}
