import { calculateMonthlyPmt, compoundOneMonth, roundInr } from './math.ts';
import type {
  AssumptionsMap,
  CarGoalCalculation,
  CustomSip,
  MonthlyActualOverride,
  MonthlyTrackerRow,
  MonthlyTrackerTotals,
} from './types.ts';

const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const DEFAULT_NOTES: Record<string, string> = {
  '2027-01':
    'Pay full ₹30k CC bill; skip Jan SIPs; card hard stop. Update nominations (EPF, NPS, Groww, bank, insurance); get payslip breakdown (basic, employer NPS).',
  '2027-02':
    'Start UTI Nifty 50 ₹7,500; Gold cut to ₹2,500; pay family floater (~₹14k) from liquid; buy ₹50L super top-up (₹10L deductible) + ~₹1 Cr PA cover.',
  '2027-03':
    "Loan 1 & CC 4 closed; pay your half of parents' senior-citizen policy (~₹15k) from liquid; write a simple will.",
  '2027-04': 'CC 1 & CC 2 closed.',
  '2027-05': 'Liquid too low to foreclose in May (needs ≥ ₹40k left after payoff).',
  '2027-06': 'JUN 5: pay June EMI, then redeem ~₹71,900 and FORECLOSE 16.99% Loan 3.',
  '2027-07': 'Final month of Loan 2 & CC 3.',
  '2027-08':
    '100% DEBT-FREE! Emergency top-up ₹19,700/mo; start Car & House goal SIPs; insurance fund ₹5k.',
  '2027-12': 'Emergency fund ≥ ₹1,92,000 (6 months of ₹32k).',
  '2028-01':
    "Salary +5%. Emergency top-up ₹7,000: ~₹3L buffer + your ~₹2L half of a parents' care reserve by 2030.",
  '2029-12': 'DEC: redeem car fund for down payment; 3-yr car loan starts.',
  '2030-01':
    "Car EMI starts (ends Dec 2032). Emergency top-up ₹6,500 toward ~₹5L emergency + ₹2L parents' reserve by Dec 2032.",
  '2031-01':
    'Stop new Cons. Hybrid SIPs; house money now goes to Liquid/FD. Retirement SIP ₹25,000 + 7%/yr step-up.',
  '2032-01': 'Start 12-month STP: Cons. Hybrid → House Liquid (all units > 365 days, 0% exit load).',
  '2032-12': 'Car loan ends. House cash ready for early-2033 purchase; emergency fund ~₹5L.',
};

function getPhase(year: number, monthIndex: number): string {
  if (year === 2027) {
    if (monthIndex === 1) return 'Phase 1';
    if (monthIndex === 2) return 'Phase 2';
    if (monthIndex === 3) return 'Phase 3';
    if (monthIndex === 4 || monthIndex === 5) return 'Phase 4';
    if (monthIndex === 6 || monthIndex === 7) return 'Phase 5';
    return 'Phase 6';
  }
  if (year <= 2029) return 'Phase 7';
  return 'Phase 8';
}

function getPlannedDebtEmi2027(monthIndex: number): number {
  switch (monthIndex) {
    case 1:
      return 54946;
    case 2:
      return 39326;
    case 3:
      return 24411;
    case 4:
    case 5:
    case 6:
      return 12667;
    case 7:
      return 7162;
    default:
      return 0;
  }
}

export interface MonthlyTrackerResult {
  rows: MonthlyTrackerRow[];
  totals: MonthlyTrackerTotals;
  carGoal: CarGoalCalculation;
}

export function calculateMonthlyTracker(
  assumptions: AssumptionsMap,
  overridesByMonth: Record<string, MonthlyActualOverride> = {},
  customSips: CustomSip[] = [],
): MonthlyTrackerResult {
  const rows: MonthlyTrackerRow[] = [];

  let prevLiquid = 0;
  let prevCar = 0;
  let prevHybrid = 0;
  let prevHouseLiquid = 0;
  let prevRetMf = assumptions.currentMfPortfolioJan2027;

  let carFundAtDec2029 = 0;
  let computedCarEmi = 0;

  for (let year = 2027; year <= 2032; year++) {
    for (let monthIndex = 1; monthIndex <= 12; monthIndex++) {
      const monthKey = `${year}-${String(monthIndex).padStart(2, '0')}`;
      const label = `${MONTH_NAMES[monthIndex - 1]} ${year}`;
      const phase = getPhase(year, monthIndex);
      const ov = overridesByMonth[monthKey];

      // When we enter Jan 2030, compute the Car EMI from the Dec 2029 car corpus
      if (year === 2030 && monthIndex === 1) {
        const carLoan = Math.max(0, assumptions.carOnRoadPrice - carFundAtDec2029);
        computedCarEmi = calculateMonthlyPmt(
          assumptions.carLoanRate,
          assumptions.carLoanTenureMonths,
          carLoan,
        );
      }

      // 1. Net Salary
      const plannedSalary = roundInr(
        assumptions.netMonthlySalary2027 *
          Math.pow(1 + assumptions.salaryGrowthRate, Math.max(0, year - 2027)),
      );
      const netSalary = ov?.actualSalary ?? plannedSalary;

      // 2. Household + Chitty
      const plannedHousehold =
        year === 2027 && monthIndex <= 2
          ? 30000 + assumptions.chittyInstalment
          : roundInr(
              assumptions.householdShareMarDec2027 *
                Math.pow(1 + assumptions.householdInflationRate, Math.max(0, year - 2027)),
            ) + assumptions.chittyInstalment;
      const householdPlusChitty = ov?.actualHouseholdChitty ?? plannedHousehold;

      // 3. Loan / CC / Car EMIs
      let plannedEmi = 0;
      if (year === 2027) {
        plannedEmi = getPlannedDebtEmi2027(monthIndex);
      } else if (year >= 2030 && year <= 2032) {
        plannedEmi = computedCarEmi;
      }
      const loanCcCarEmis = ov?.actualEmis ?? plannedEmi;

      // 4. Insurance Fund
      let plannedInsurance = 0;
      if (year === 2027 && monthIndex >= 8) plannedInsurance = 5000;
      else if (year === 2028 || year === 2029) plannedInsurance = 5000;
      else if (year >= 2030) plannedInsurance = 6000;
      const insuranceFund = ov?.actualInsuranceFund ?? plannedInsurance;

      // 5. Car SIP
      let plannedCarSip = 0;
      if (year === 2027 && monthIndex >= 8) plannedCarSip = 8000;
      else if (year === 2028 || year === 2029) plannedCarSip = 17500;
      const carSip = ov?.actualCarSip ?? plannedCarSip;

      // 6. Retirement SIPs (Nifty 50, Small Cap, Gold FoF)
      let plannedNifty = 0;
      let plannedSmallCap = 0;
      let plannedGold = 0;
      if (year === 2027) {
        if (monthIndex >= 2 && monthIndex <= 7) {
          plannedNifty = 7500;
          plannedSmallCap = 5000;
          plannedGold = 2500;
        } else if (monthIndex >= 8) {
          plannedNifty = 10000;
          plannedSmallCap = 5000;
          plannedGold = 2500;
        }
      } else if (year === 2028) {
        plannedNifty = 11000;
        plannedSmallCap = 5000;
        plannedGold = 2500;
      } else if (year === 2029) {
        plannedNifty = 12000;
        plannedSmallCap = 5000;
        plannedGold = 2500;
      } else if (year === 2030) {
        plannedNifty = 13000;
        plannedSmallCap = 5000;
        plannedGold = 2500;
      } else {
        plannedSmallCap = 5000;
        plannedGold = 3000;
        const retBase = roundInr(
          assumptions.retirementSipBase2031 *
            Math.pow(1 + assumptions.sipStepUp2031_2032, year - 2031),
        );
        plannedNifty = Math.max(0, retBase - plannedSmallCap - plannedGold);
      }

      const nifty50Sip = ov?.actualNiftySip ?? plannedNifty;
      const smallCapSip = ov?.actualSmallCapSip ?? plannedSmallCap;
      const goldFofSip = ov?.actualGoldSip ?? plannedGold;

      // Custom / newly added SIPs active in this month
      let customRetSip = 0;
      let customCarSip = 0;
      let customHouseSip = 0;
      let customEmergSip = 0;
      for (const cs of customSips) {
        if (!cs.isActive || cs.monthlyAmount <= 0) continue;
        if (monthKey < cs.startMonth) continue;
        if (cs.endMonth && monthKey > cs.endMonth) continue;
        if (cs.goalBucket === 'retirement') customRetSip += cs.monthlyAmount;
        else if (cs.goalBucket === 'car') customCarSip += cs.monthlyAmount;
        else if (cs.goalBucket === 'house') customHouseSip += cs.monthlyAmount;
        else if (cs.goalBucket === 'emergency') customEmergSip += cs.monthlyAmount;
      }
      const customSipsTotal =
        customRetSip + customCarSip + customHouseSip + customEmergSip;

      // 7. Emergency / Liquid Top-up & Liquid Withdrawal
      let plannedEmergencyTopUp = 0;
      if (year === 2027 && monthIndex <= 7) {
        plannedEmergencyTopUp =
          netSalary -
          (householdPlusChitty +
            loanCcCarEmis +
            insuranceFund +
            carSip +
            nifty50Sip +
            smallCapSip +
            goldFofSip);
      } else if (year === 2027 && monthIndex >= 8) {
        plannedEmergencyTopUp = 19700;
      } else if (year === 2028 || year === 2029) {
        plannedEmergencyTopUp = 7000;
      } else {
        plannedEmergencyTopUp = 6500;
      }
      const emergencyLiquidTopUp = ov?.actualEmergencyTopUp ?? plannedEmergencyTopUp;

      let plannedWithdrawal = 0;
      if (year === 2027 && monthIndex === 2) plannedWithdrawal = 14000;
      else if (year === 2027 && monthIndex === 3) plannedWithdrawal = 15000;
      else if (year === 2027 && monthIndex === 6)
        plannedWithdrawal = assumptions.loan3ForeclosurePayoffJun2027;
      const liquidFundWithdrawal = ov?.actualLiquidWithdrawal ?? plannedWithdrawal;

      // 8. House Hybrid SIP & House Liquid Top-up
      let plannedHouseHybridSip = 0;
      let plannedHouseLiquidTopUp = 0;
      const fixedOutflows =
        householdPlusChitty +
        loanCcCarEmis +
        insuranceFund +
        carSip +
        nifty50Sip +
        smallCapSip +
        goldFofSip +
        emergencyLiquidTopUp;

      if ((year === 2027 && monthIndex >= 8) || (year >= 2028 && year <= 2030)) {
        plannedHouseHybridSip = netSalary - fixedOutflows;
      } else if (year >= 2031) {
        plannedHouseLiquidTopUp = netSalary - fixedOutflows;
      }

      const houseHybridSip = ov?.actualHouseSip ?? plannedHouseHybridSip;
      const houseLiquidTopUp = ov?.actualHouseLiquidTopUp ?? plannedHouseLiquidTopUp;

      // 9. STP Hybrid -> House Liquid (2032)
      let plannedStp = 0;
      if (year === 2032) {
        const remainingMonths = 13 - monthIndex; // 12 down to 1
        plannedStp = roundInr(
          (prevHybrid * (1 + assumptions.conservativeHybridReturnRate / 12)) /
            remainingMonths,
        );
      }
      const stpHybridToHouseLiquid = ov?.actualStp ?? plannedStp;

      // 10. Compounding Balances
      const isJan2027 = year === 2027 && monthIndex === 1;

      const computedLiquid = isJan2027
        ? emergencyLiquidTopUp + customEmergSip - liquidFundWithdrawal
        : compoundOneMonth(
            prevLiquid,
            assumptions.liquidReturnRate,
            emergencyLiquidTopUp + customEmergSip - liquidFundWithdrawal,
          );
      const estLiquidBalance = ov?.actualLiquidBalance ?? computedLiquid;

      let computedCar = 0;
      if (year === 2029 && monthIndex === 12) {
        carFundAtDec2029 = compoundOneMonth(
          prevCar,
          assumptions.arbitrageReturnRate,
          carSip + customCarSip,
        );
        computedCar = 0; // Redeemed for car down payment
      } else if (year <= 2029) {
        computedCar = isJan2027
          ? carSip + customCarSip
          : compoundOneMonth(prevCar, assumptions.arbitrageReturnRate, carSip + customCarSip);
      }
      const carFundBalance = ov?.actualCarBalance ?? computedCar;

      const computedHybrid = isJan2027
        ? houseHybridSip - stpHybridToHouseLiquid
        : compoundOneMonth(
            prevHybrid,
            assumptions.conservativeHybridReturnRate,
            houseHybridSip - stpHybridToHouseLiquid,
          );
      const consHybridBalance = ov?.actualHybridBalance ?? computedHybrid;

      const computedHouseLiquid = isJan2027
        ? houseLiquidTopUp + customHouseSip + stpHybridToHouseLiquid
        : compoundOneMonth(
            prevHouseLiquid,
            assumptions.liquidReturnRate,
            houseLiquidTopUp + customHouseSip + stpHybridToHouseLiquid,
          );
      const houseLiquidBalance = ov?.actualHouseLiquidBalance ?? computedHouseLiquid;

      const computedRetMf = compoundOneMonth(
        prevRetMf,
        assumptions.retirementEquityGoldReturnRate,
        nifty50Sip + smallCapSip + goldFofSip + customRetSip,
      );
      const retirementMfBalance = ov?.actualRetMfBalance ?? computedRetMf;

      const totalOutflow =
        householdPlusChitty +
        loanCcCarEmis +
        insuranceFund +
        emergencyLiquidTopUp +
        carSip +
        houseHybridSip +
        houseLiquidTopUp +
        nifty50Sip +
        smallCapSip +
        goldFofSip +
        customSipsTotal;
      const unallocatedBalance = netSalary - totalOutflow;

      const hasActualOverride = Boolean(
        ov &&
          (ov.actualSalary != null ||
            ov.actualHouseholdChitty != null ||
            ov.actualEmis != null ||
            ov.actualInsuranceFund != null ||
            ov.actualEmergencyTopUp != null ||
            ov.actualLiquidWithdrawal != null ||
            ov.actualCarSip != null ||
            ov.actualHouseSip != null ||
            ov.actualStp != null ||
            ov.actualHouseLiquidTopUp != null ||
            ov.actualNiftySip != null ||
            ov.actualSmallCapSip != null ||
            ov.actualGoldSip != null ||
            ov.actualLiquidBalance != null ||
            ov.actualCarBalance != null ||
            ov.actualHybridBalance != null ||
            ov.actualHouseLiquidBalance != null ||
            ov.actualRetMfBalance != null),
      );

      const hasShortfallWarning =
        unallocatedBalance < 0 ||
        emergencyLiquidTopUp < 0 ||
        houseHybridSip < 0 ||
        houseLiquidTopUp < 0 ||
        estLiquidBalance < 0;

      rows.push({
        monthKey,
        label,
        year,
        monthIndex,
        phase,
        netSalary,
        householdPlusChitty,
        loanCcCarEmis,
        insuranceFund,
        emergencyLiquidTopUp,
        liquidFundWithdrawal,
        estLiquidBalance,
        carSip,
        carFundBalance,
        houseHybridSip,
        stpHybridToHouseLiquid,
        consHybridBalance,
        houseLiquidTopUp,
        houseLiquidBalance,
        nifty50Sip,
        smallCapSip,
        goldFofSip,
        customSipsTotal,
        retirementMfBalance,
        totalOutflow,
        unallocatedBalance,
        status: ov?.status ?? 'Pending',
        hasActualOverride,
        hasShortfallWarning,
        notes: ov?.notes ?? DEFAULT_NOTES[monthKey] ?? '',
      });

      prevLiquid = estLiquidBalance;
      prevCar = carFundBalance;
      prevHybrid = consHybridBalance;
      prevHouseLiquid = houseLiquidBalance;
      prevRetMf = retirementMfBalance;
    }
  }

  const totals: MonthlyTrackerTotals = rows.reduce(
    (acc, r) => {
      acc.netSalary += r.netSalary;
      acc.householdPlusChitty += r.householdPlusChitty;
      acc.loanCcCarEmis += r.loanCcCarEmis;
      acc.insuranceFund += r.insuranceFund;
      acc.emergencyLiquidTopUp += r.emergencyLiquidTopUp;
      acc.liquidFundWithdrawal += r.liquidFundWithdrawal;
      acc.carSip += r.carSip;
      acc.houseHybridSip += r.houseHybridSip;
      acc.stpHybridToHouseLiquid += r.stpHybridToHouseLiquid;
      acc.houseLiquidTopUp += r.houseLiquidTopUp;
      acc.nifty50Sip += r.nifty50Sip;
      acc.smallCapSip += r.smallCapSip;
      acc.goldFofSip += r.goldFofSip;
      acc.customSipsTotal += r.customSipsTotal;
      acc.totalOutflow += r.totalOutflow;
      acc.unallocatedBalance += r.unallocatedBalance;
      return acc;
    },
    {
      netSalary: 0,
      householdPlusChitty: 0,
      loanCcCarEmis: 0,
      insuranceFund: 0,
      emergencyLiquidTopUp: 0,
      liquidFundWithdrawal: 0,
      carSip: 0,
      houseHybridSip: 0,
      stpHybridToHouseLiquid: 0,
      houseLiquidTopUp: 0,
      nifty50Sip: 0,
      smallCapSip: 0,
      goldFofSip: 0,
      customSipsTotal: 0,
      totalOutflow: 0,
      unallocatedBalance: 0,
    },
  );

  const carLoanAmount = Math.max(0, assumptions.carOnRoadPrice - carFundAtDec2029);
  const carGoal: CarGoalCalculation = {
    onRoadPrice: assumptions.carOnRoadPrice,
    downPaymentFromArbitrage: carFundAtDec2029,
    downPaymentPercent:
      assumptions.carOnRoadPrice > 0 ? carFundAtDec2029 / assumptions.carOnRoadPrice : 0,
    carLoanAmount,
    carLoanRate: assumptions.carLoanRate,
    carLoanTenureMonths: assumptions.carLoanTenureMonths,
    carEmi: computedCarEmi,
  };

  return { rows, totals, carGoal };
}
