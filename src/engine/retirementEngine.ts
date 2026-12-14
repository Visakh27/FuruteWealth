import { compoundYearWithMonthlyFlow, roundInr } from './math.ts';
import type {
  AssumptionsMap,
  MonthlyTrackerRow,
  RetirementEngineRow,
  RetirementReadinessCheck,
} from './types.ts';

const MILESTONE_TARGETS: Record<number, number> = {
  2032: 4500000,
  2035: 8500000,
  2040: 19000000,
  2045: 39000000,
  2048: 60000000,
};

const YEAR_NOTES: Record<number, string> = {
  2027: '2027-2032 rows link to the Monthly Tracker',
  2029: 'Car bought Dec 2029 (3-yr loan)',
  2031: 'Stop new hybrid SIPs; retirement SIP ₹25,000 (+7%)',
  2033: 'House bought; EMI + prepayment. Step-up now 10%, 75% of spare invested',
  2041: 'Glide path: 20% of SIPs to safe pot (VPF first, then G-secs / target-maturity funds)',
  2044: 'Start REIT/InvIT sleeve (₹3-5k of the equity SIP)',
  2045: 'CHECKPOINT: if total < ₹3.6 Cr, plan to retire Jan 2050 (age 55)',
  2046: 'Home loan cleared. 50% of SIPs to safe pot; small cap SIP stops',
  2047: 'Freed home outgo goes 100% to safe pot (T-bills, G-sec ladder)',
  2048: 'Dec 2048: set up the 3 buckets (see Retirement Income Engine)',
  2049: 'RETIRE (age 54). Year-1 withdrawal = spending; guardrails apply',
  2052: 'Age 57: withdraw EPF into the portfolio (interest may stop at 58)',
  2055: 'Age 60: 80% NPS lump sum into portfolio (₹30L to SCSS); 20% annuity (income not counted)',
};

function getRetirementPhase(year: number, plannedRetirementYear: number): string {
  if (year >= plannedRetirementYear) return 'Retired (3-bucket SWP)';
  if (year >= plannedRetirementYear - 3) return 'Build buckets / de-risk';
  if (year <= 2027) return 'Debt payoff & emergency';
  if (year <= 2032) return 'Car & house accumulation';
  return 'Wealth compounding';
}

export interface RetirementEngineResult {
  rows: RetirementEngineRow[];
  readiness: RetirementReadinessCheck;
}

export function calculateRetirementEngine(
  assumptions: AssumptionsMap,
  monthlyRows: MonthlyTrackerRow[],
  targetHomePrepayEmi: number,
): RetirementEngineResult {
  const rows: RetirementEngineRow[] = [];
  const decRowsByYear: Record<number, MonthlyTrackerRow> = {};
  for (const r of monthlyRows) {
    if (r.monthIndex === 12) {
      decRowsByYear[r.year] = r;
    }
  }

  let prevO = 0;
  let prevP = 0;
  let prevQ = assumptions.epfBalanceJan2027;
  let prevR = assumptions.npsBalanceJan2027;
  let prevS = 0;

  for (let year = 2027; year <= 2055; year++) {
    const ageJan = year - 1995;
    const phase = getRetirementPhase(year, assumptions.plannedRetirementYear);
    const spendingMonthly = roundInr(
      (assumptions.retirementCoreSpending2027 + assumptions.retirementHealthSpending2027) *
        Math.pow(1 + assumptions.retirementSpendingInflation, year - 2027),
    );

    let netSalaryMonthly = 0;
    let householdShareMonthly = 0;
    let homeLoanEmiMonthly = 0;
    let insuranceFundMonthly = 0;
    let baseRetirementSipMonthly = 0;
    let freedHomeOutgoToSafePotMonthly = 0;
    let extraSipFromSpareMonthly = 0;
    let safePotShareOfSips = 0;
    let toGrowthPotMonthly = 0;
    let toSafePotMonthly = 0;
    let spareCashLeftMonthly = 0;
    let growthPotYearEnd = 0;
    let safePotYearEnd = 0;

    if (year <= 2032) {
      const decRow = decRowsByYear[year];
      netSalaryMonthly = decRow.netSalary;
      householdShareMonthly = decRow.householdPlusChitty - assumptions.chittyInstalment;
      insuranceFundMonthly = decRow.insuranceFund;
      baseRetirementSipMonthly =
        decRow.nifty50Sip + decRow.smallCapSip + decRow.goldFofSip;
      toGrowthPotMonthly = baseRetirementSipMonthly;
      growthPotYearEnd = decRow.retirementMfBalance;
      safePotYearEnd = 0;
    } else {
      netSalaryMonthly = roundInr(
        assumptions.netMonthlySalary2027 *
          Math.pow(1 + assumptions.salaryGrowthRate, year - 2027),
      );
      householdShareMonthly = roundInr(
        assumptions.householdShareMarDec2027 *
          Math.pow(1 + assumptions.householdInflationRate, year - 2027),
      );
      homeLoanEmiMonthly = year <= 2046 ? targetHomePrepayEmi : 0;
      insuranceFundMonthly = roundInr(
        assumptions.insuranceSinkingFund2033 * Math.pow(1.05, year - 2033),
      );
      freedHomeOutgoToSafePotMonthly =
        year >= 2047 && year < assumptions.plannedRetirementYear
          ? targetHomePrepayEmi
          : 0;

      const availableAfterFixed =
        netSalaryMonthly -
        householdShareMonthly -
        assumptions.chittyInstalment -
        insuranceFundMonthly -
        homeLoanEmiMonthly -
        freedHomeOutgoToSafePotMonthly;

      if (year < assumptions.plannedRetirementYear) {
        const targetSip = roundInr(
          assumptions.retirementSipBase2031 *
            Math.pow(1 + assumptions.sipStepUp2031_2032, 2) *
            Math.pow(1 + assumptions.sipStepUpFrom2033, year - 2033),
        );
        baseRetirementSipMonthly = Math.max(0, Math.min(targetSip, availableAfterFixed));
        const remainingSpare = Math.max(0, availableAfterFixed - baseRetirementSipMonthly);
        extraSipFromSpareMonthly = roundInr(
          remainingSpare * assumptions.spareCashInvestedShare2033Plus,
        );
        spareCashLeftMonthly =
          availableAfterFixed - baseRetirementSipMonthly - extraSipFromSpareMonthly;
      }

      if (year >= 2046) safePotShareOfSips = assumptions.safePotShare2046_2048;
      else if (year >= 2041) safePotShareOfSips = assumptions.safePotShare2041_2045;
      else safePotShareOfSips = 0;

      toGrowthPotMonthly = roundInr(
        (baseRetirementSipMonthly + extraSipFromSpareMonthly) * (1 - safePotShareOfSips),
      );
      toSafePotMonthly =
        roundInr(
          (baseRetirementSipMonthly + extraSipFromSpareMonthly) * safePotShareOfSips,
        ) + freedHomeOutgoToSafePotMonthly;

      if (year < assumptions.plannedRetirementYear) {
        growthPotYearEnd = compoundYearWithMonthlyFlow(
          prevO,
          assumptions.retirementEquityGoldReturnRate,
          toGrowthPotMonthly,
          false,
        );
        safePotYearEnd = compoundYearWithMonthlyFlow(
          prevP,
          assumptions.safePotReturnRate,
          toSafePotMonthly,
          false,
        );
      } else {
        const epfMerge = ageJan === 58 ? prevQ : 0;
        const npsMerge =
          ageJan === 60
            ? prevR * (1 + assumptions.npsReturnRate) * assumptions.npsLumpSumAt60Share
            : 0;
        const startPool = prevO + prevP + epfMerge + npsMerge;
        growthPotYearEnd = compoundYearWithMonthlyFlow(
          startPool,
          assumptions.retirementPortfolioReturnRate,
          spendingMonthly,
          true,
        );
        safePotYearEnd = 0;
      }
    }

    // EPF & NPS (all years)
    let epfYearEnd = 0;
    if (ageJan < 58) {
      if (year < assumptions.plannedRetirementYear) {
        epfYearEnd = roundInr(
          prevQ * (1 + assumptions.epfInterestRate) +
            assumptions.epfContribution2027 *
              Math.pow(1 + assumptions.epfNpsContributionGrowthRate, year - 2027),
        );
      } else {
        epfYearEnd = roundInr(prevQ * (1 + assumptions.epfInterestRate));
      }
    }

    let npsYearEnd = 0;
    if (ageJan < 60) {
      if (year < assumptions.plannedRetirementYear) {
        npsYearEnd = roundInr(
          prevR * (1 + assumptions.npsReturnRate) +
            assumptions.npsContribution2027 *
              Math.pow(1 + assumptions.epfNpsContributionGrowthRate, year - 2027),
        );
      } else {
        npsYearEnd = roundInr(prevR * (1 + assumptions.npsReturnRate));
      }
    }

    const totalRetirementAssets =
      growthPotYearEnd + safePotYearEnd + epfYearEnd + npsYearEnd;

    const withdrawalRateStartOfYear =
      year >= assumptions.plannedRetirementYear && prevS > 0
        ? (spendingMonthly * 12) / prevS
        : null;

    rows.push({
      year,
      ageJan,
      phase,
      netSalaryMonthly,
      householdShareMonthly,
      homeLoanEmiMonthly,
      insuranceFundMonthly,
      baseRetirementSipMonthly,
      freedHomeOutgoToSafePotMonthly,
      extraSipFromSpareMonthly,
      safePotShareOfSips,
      toGrowthPotMonthly,
      toSafePotMonthly,
      spareCashLeftMonthly,
      growthPotYearEnd,
      safePotYearEnd,
      epfYearEnd,
      npsYearEnd,
      totalRetirementAssets,
      milestoneTarget: MILESTONE_TARGETS[year] ?? null,
      retirementSpendingMonthly: spendingMonthly,
      withdrawalRateStartOfYear,
      notes: YEAR_NOTES[year] ?? '',
    });

    prevO = growthPotYearEnd;
    prevP = safePotYearEnd;
    prevQ = epfYearEnd;
    prevR = npsYearEnd;
    prevS = totalRetirementAssets;
  }

  const plannedRow = rows.find((r) => r.year === assumptions.plannedRetirementYear);
  const decBeforeRow = rows.find(
    (r) => r.year === assumptions.plannedRetirementYear - 1,
  );
  const dec2045Row = rows.find((r) => r.year === 2045);

  const withdrawalRateInPlannedYear = plannedRow?.withdrawalRateStartOfYear ?? 0;
  const assetsNeededAtTargetRate = plannedRow
    ? (plannedRow.retirementSpendingMonthly * 12) / assumptions.safeWithdrawalRateTarget
    : 0;
  const assetsProjectedDecBeforeRetire = decBeforeRow?.totalRetirementAssets ?? 0;
  const gap = assetsProjectedDecBeforeRetire - assetsNeededAtTargetRate;
  const dec2045ProjectedAssets = dec2045Row?.totalRetirementAssets ?? 0;
  const dec2045CheckpointThreshold = 36000000; // ₹3.6 Cr
  const passes2045Checkpoint = dec2045ProjectedAssets >= dec2045CheckpointThreshold;

  return {
    rows,
    readiness: {
      withdrawalRateInPlannedYear,
      targetRate: assumptions.safeWithdrawalRateTarget,
      assetsNeededAtTargetRate,
      assetsProjectedDecBeforeRetire,
      gap,
      dec2045ProjectedAssets,
      dec2045CheckpointThreshold,
      passes2045Checkpoint,
      recommendedRetirementYear: passes2045Checkpoint ? 2049 : 2050,
    },
  };
}
