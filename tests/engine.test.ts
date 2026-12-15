import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_ASSUMPTIONS,
  calculateFullPlan,
  calculateMonthlyPmt,
  roundInr,
} from '../src/engine/index.ts';

test('Monthly Tracker (2027-2032) matches 10 Dec 2026 Excel baseline', () => {
  const plan = calculateFullPlan(DEFAULT_ASSUMPTIONS);
  assert.equal(plan.monthlyRows.length, 72);

  const byKey = Object.fromEntries(plan.monthlyRows.map((r) => [r.monthKey, r]));

  // Jan 2027
  assert.equal(byKey['2027-01'].netSalary, 98006);
  assert.equal(byKey['2027-01'].householdPlusChitty, 32500);
  assert.equal(byKey['2027-01'].loanCcCarEmis, 54946);
  assert.equal(byKey['2027-01'].emergencyLiquidTopUp, 10560);
  assert.equal(byKey['2027-01'].estLiquidBalance, 10560);
  assert.equal(byKey['2027-01'].retirementMfBalance, 152381);
  assert.equal(byKey['2027-01'].unallocatedBalance, 0);

  // Feb 2027
  assert.equal(byKey['2027-02'].liquidFundWithdrawal, 14000);
  assert.equal(byKey['2027-02'].estLiquidBalance, 7793);
  assert.equal(byKey['2027-02'].retirementMfBalance, 168651);

  // Mar 2027
  assert.equal(byKey['2027-03'].householdPlusChitty, 34500);
  assert.equal(byKey['2027-03'].estLiquidBalance, 16927);
  assert.equal(byKey['2027-03'].retirementMfBalance, 185056);

  // Jun 2027 (Loan 3 foreclosure)
  assert.equal(byKey['2027-06'].liquidFundWithdrawal, 71900);
  assert.equal(byKey['2027-06'].estLiquidBalance, 53338);

  // Aug 2027 (Debt-free launch)
  assert.equal(byKey['2027-08'].loanCcCarEmis, 0);
  assert.equal(byKey['2027-08'].estLiquidBalance, 115124);
  assert.equal(byKey['2027-08'].carFundBalance, 8000);
  assert.equal(byKey['2027-08'].houseHybridSip, 13306);
  assert.equal(byKey['2027-08'].consHybridBalance, 13306);
  assert.equal(byKey['2027-08'].retirementMfBalance, 271656);

  // Dec 2027
  assert.equal(byKey['2027-12'].estLiquidBalance, 196837);
  assert.equal(byKey['2027-12'].carFundBalance, 40420);
  assert.equal(byKey['2027-12'].consHybridBalance, 67367);
  assert.equal(byKey['2027-12'].retirementMfBalance, 351706);

  // Dec 2028
  assert.equal(byKey['2028-12'].netSalary, 102906);
  assert.equal(byKey['2028-12'].estLiquidBalance, 295326);
  assert.equal(byKey['2028-12'].carFundBalance, 259141);
  assert.equal(byKey['2028-12'].consHybridBalance, 302215);
  assert.equal(byKey['2028-12'].retirementMfBalance, 620997);

  // Dec 2029 (Car redeemed)
  assert.equal(byKey['2029-12'].netSalary, 108052);
  assert.equal(byKey['2029-12'].estLiquidBalance, 399891);
  assert.equal(byKey['2029-12'].carFundBalance, 0);
  assert.equal(byKey['2029-12'].consHybridBalance, 581515);
  assert.equal(byKey['2029-12'].retirementMfBalance, 931054);

  // Dec 2030
  assert.equal(byKey['2030-12'].loanCcCarEmis, 13072);
  assert.equal(byKey['2030-12'].estLiquidBalance, 504737);
  assert.equal(byKey['2030-12'].consHybridBalance, 959163);
  assert.equal(byKey['2030-12'].retirementMfBalance, 1286142);

  // Dec 2031
  assert.equal(byKey['2031-12'].estLiquidBalance, 616051);
  assert.equal(byKey['2031-12'].consHybridBalance, 1033625);
  assert.equal(byKey['2031-12'].houseLiquidBalance, 316481);
  assert.equal(byKey['2031-12'].retirementMfBalance, 1734957);

  // Dec 2032
  assert.equal(byKey['2032-12'].estLiquidBalance, 734228);
  assert.equal(byKey['2032-12'].consHybridBalance, 0);
  assert.equal(byKey['2032-12'].houseLiquidBalance, 1780754);
  assert.equal(byKey['2032-12'].retirementMfBalance, 2252761);

  // 72-month totals
  assert.equal(plan.monthlyTotals.netSalary, 7999536);
  assert.equal(plan.monthlyTotals.totalOutflow, 7999536);
  assert.equal(plan.monthlyTotals.unallocatedBalance, 0);
});

test('Car & House Goal Calculators match 10 Dec 2026 Excel baseline', () => {
  const plan = calculateFullPlan(DEFAULT_ASSUMPTIONS);

  // Car Goal
  assert.equal(plan.carGoal.downPaymentFromArbitrage, 491932);
  assert.equal(plan.carGoal.carLoanAmount, 408068);
  assert.equal(plan.carGoal.carEmi, 13072);
  assert.ok(Math.abs(plan.carGoal.downPaymentPercent - 0.54659) < 0.001);

  // House Goal
  assert.equal(plan.houseGoal.houseCashReadyDec2032, 1780754);
  assert.equal(plan.houseGoal.stampDutyRegAmount, 450000);
  assert.equal(plan.houseGoal.downPaymentAvailable, 1180754);
  assert.equal(plan.houseGoal.homeLoanNeeded, 3319246);
  assert.equal(plan.houseGoal.contractual20YrEmi, 30940);
  assert.equal(plan.houseGoal.targetPrepayEmi, 35794);
  assert.equal(plan.houseGoal.ltvWithinCap, true);
  assert.equal(plan.houseGoal.emiWithinSafeRange, true);
});

test('Retirement Engine (2027-2055) matches 10 Dec 2026 Excel baseline', () => {
  const plan = calculateFullPlan(DEFAULT_ASSUMPTIONS);
  const byYear = Object.fromEntries(plan.retirementRows.map((r) => [r.year, r]));

  assert.equal(byYear[2027].totalRetirementAssets, 639956);
  assert.equal(byYear[2032].totalRetirementAssets, 3866865);
  assert.equal(byYear[2033].homeLoanEmiMonthly, 35794);
  assert.equal(byYear[2033].totalRetirementAssets, 4945144);
  assert.equal(byYear[2035].totalRetirementAssets, 7588593);
  assert.equal(byYear[2040].totalRetirementAssets, 18037057);
  assert.equal(byYear[2045].totalRetirementAssets, 36916064);
  assert.equal(byYear[2046].totalRetirementAssets, 42141067);
  assert.equal(byYear[2047].freedHomeOutgoToSafePotMonthly, 35794);
  assert.equal(byYear[2048].totalRetirementAssets, 55345532);
  assert.equal(byYear[2049].retirementSpendingMonthly, 151349);
  assert.equal(byYear[2052].epfYearEnd, 10015675);
  assert.equal(byYear[2053].epfYearEnd, 0);
  assert.equal(byYear[2055].npsYearEnd, 0);
  assert.equal(byYear[2055].totalRetirementAssets, 77582815);

  // Readiness Check
  assert.equal(plan.readiness.assetsNeededAtTargetRate, 60539600);
  assert.equal(plan.readiness.assetsProjectedDecBeforeRetire, 55345532);
  assert.equal(plan.readiness.gap, -5194068);
  assert.equal(plan.readiness.passes2045Checkpoint, true);
  assert.ok(Math.abs(plan.readiness.withdrawalRateInPlannedYear - 0.032815) < 0.0005);
});

test('Retirement Income Engine (2049+) matches 10 Dec 2026 Excel baseline', () => {
  const plan = calculateFullPlan(DEFAULT_ASSUMPTIONS);
  const inc = plan.incomeEngine;

  assert.equal(inc.totalAssetsDec2048, 55345532);
  assert.equal(inc.spendingYear1Annual, 1816188);
  assert.equal(inc.bucket1Cash.amount, 5540000);
  assert.equal(inc.bucket2BondsBridge.amount, 9990000);
  assert.equal(inc.npsLocked.amount, 7194818);
  assert.equal(inc.reitInvitSleeve.amount, 2770000);
  assert.equal(inc.goldHedge.amount, 4980000);
  assert.equal(inc.bucket3Growth.amount, 24870714);
  assert.equal(inc.safeAssetsAlreadyHeldDec2048, 11990841);
  assert.equal(inc.safeAssetsNeeded, 15530000);
  assert.equal(inc.moveFromGrowthToSafeIn2048, 3539159);

  assert.equal(inc.illustrativeIncome2049.rbiFrsbMonthly, 20125);
  assert.equal(inc.illustrativeIncome2049.gsecSdlMonthly, 15208);
  assert.equal(inc.illustrativeIncome2049.reitInvitMonthly, 13850);
  assert.equal(inc.illustrativeIncome2049.bucket1InterestMonthly, 24213);
  assert.equal(inc.illustrativeIncome2049.cashIncomeSubtotalMonthly, 73396);
  assert.equal(inc.illustrativeIncome2049.scssFromAge60Monthly, 20500);
});

test('Edge cases: zero interest PMT, shortfall detection, and actual override propagation', () => {
  // Zero interest PMT
  assert.equal(calculateMonthlyPmt(0, 12, 120000), 10000);
  assert.equal(calculateMonthlyPmt(0.095, 0, 120000), 0);
  assert.equal(calculateMonthlyPmt(0.095, 36, 0), 0);

  // Actual override propagation
  const planWithActual = calculateFullPlan(DEFAULT_ASSUMPTIONS, {
    '2027-01': {
      monthKey: '2027-01',
      status: 'Done',
      actualLiquidBalance: 25000,
    },
  });
  const jan = planWithActual.monthlyRows[0];
  const feb = planWithActual.monthlyRows[1];
  assert.equal(jan.estLiquidBalance, 25000);
  assert.equal(jan.hasActualOverride, true);
  // Feb compounds from 25000 instead of 10560
  const expectedFebLiquid =
    roundInr(25000 * (1 + DEFAULT_ASSUMPTIONS.liquidReturnRate / 12)) + 11180 - 14000;
  assert.equal(feb.estLiquidBalance, expectedFebLiquid);

  // Shortfall detection when salary drops severely
  const stressedPlan = calculateFullPlan({
    ...DEFAULT_ASSUMPTIONS,
    netMonthlySalary2027: 45000,
  });
  assert.equal(stressedPlan.monthlyRows[0].hasShortfallWarning, true);
});

test('Plot + Self-Construction mode & Stress Test levers match PDF guidance', () => {
  // Plot + Self-Construction: ₹20L plot inside ₹45L total -> stamp duty ₹2L instead of ₹4.5L
  const plotPlan = calculateFullPlan(DEFAULT_ASSUMPTIONS, {}, {
    isPlotPlusConstruction: true,
    plotValueOnly: 2000000,
  });
  assert.equal(plotPlan.houseGoal.stampDutyRegAmount, 200000);
  assert.equal(plotPlan.houseGoal.homeLoanNeeded, 3069246);

  // Retire 1 year later (Jan 2050, age 55) -> SWR drops near ~3.05%
  const retire55 = calculateFullPlan({
    ...DEFAULT_ASSUMPTIONS,
    plannedRetirementYear: 2050,
  });
  assert.ok(retire55.readiness.withdrawalRateInPlannedYear < 0.031);
  assert.ok(
    retire55.readiness.assetsProjectedDecBeforeRetire - 55345532 > 7000000,
  );
});

test('Custom SIPs & mid-way SIP stop affect target buckets and cash-flow totals', () => {
  const customPlan = calculateFullPlan(DEFAULT_ASSUMPTIONS, {}, undefined, [
    {
      id: 'csip-1',
      name: 'Parag Parikh Flexi Cap Direct',
      goalBucket: 'retirement',
      monthlyAmount: 5000,
      startMonth: '2027-08',
      endMonth: '2027-12',
      isActive: true,
    },
  ]);
  const aug2027 = customPlan.monthlyRows.find((r) => r.monthKey === '2027-08')!;
  const jan2028 = customPlan.monthlyRows.find((r) => r.monthKey === '2028-01')!;
  assert.equal(aug2027.customSipsTotal, 5000);
  assert.equal(aug2027.retirementMfBalance, 271656 + 5000);
  assert.equal(jan2028.customSipsTotal, 0);
});
