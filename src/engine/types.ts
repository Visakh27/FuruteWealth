export type AssumptionDataType = 'currency' | 'percent' | 'integer' | 'decimal';

export interface AssumptionItem {
  key: string;
  label: string;
  category:
    | 'income_expenses'
    | 'returns'
    | 'loan_foreclosure'
    | 'car_goal'
    | 'house_goal'
    | 'retirement';
  value: number;
  unit: string;
  dataType: AssumptionDataType;
  isKeyLever: boolean;
  note: string;
  updatedAt?: string;
}

export interface AssumptionsMap {
  netMonthlySalary2027: number;
  salaryGrowthRate: number;
  householdShareMarDec2027: number;
  householdInflationRate: number;
  chittyInstalment: number;

  liquidReturnRate: number;
  arbitrageReturnRate: number;
  conservativeHybridReturnRate: number;
  retirementEquityGoldReturnRate: number;

  loan3ForeclosurePayoffJun2027: number;

  carOnRoadPrice: number;
  carLoanRate: number;
  carLoanTenureMonths: number;

  housePrice: number;
  keralaStampDutyRegRate: number;
  houseLegalMovingInteriorCosts: number;
  homeLoanRate: number;
  homeLoanTargetPayoffMonths: number;

  currentMfPortfolioJan2027: number;
  retirementSipBase2031: number;
  sipStepUp2031_2032: number;
  sipStepUpFrom2033: number;
  spareCashInvestedShare2033Plus: number;
  insuranceSinkingFund2033: number;
  safePotReturnRate: number;
  safePotShare2041_2045: number;
  safePotShare2046_2048: number;
  retirementCoreSpending2027: number;
  retirementHealthSpending2027: number;
  retirementSpendingInflation: number;
  medicalReserveAtRetirement: number;
  plannedRetirementYear: number;
  safeWithdrawalRateTarget: number;
  retirementPortfolioReturnRate: number;
  epfBalanceJan2027: number;
  epfInterestRate: number;
  epfContribution2027: number;
  npsBalanceJan2027: number;
  npsReturnRate: number;
  npsContribution2027: number;
  epfNpsContributionGrowthRate: number;
  npsLumpSumAt60Share: number;
}

export type CustomSipBucket = 'retirement' | 'car' | 'house' | 'emergency';

export interface CustomSip {
  id: string;
  name: string;
  goalBucket: CustomSipBucket;
  monthlyAmount: number;
  startMonth: string; // YYYY-MM
  endMonth: string | null; // YYYY-MM or null for ongoing
  isActive: boolean;
}

export interface MonthlyActualOverride {
  monthKey: string; // YYYY-MM
  status: 'Pending' | 'Done';
  isActualLocked?: boolean;
  actualSalary?: number | null;
  actualHouseholdChitty?: number | null;
  actualEmis?: number | null;
  actualInsuranceFund?: number | null;
  actualEmergencyTopUp?: number | null;
  actualLiquidWithdrawal?: number | null;
  actualCarSip?: number | null;
  actualHouseSip?: number | null;
  actualStp?: number | null;
  actualHouseLiquidTopUp?: number | null;
  actualNiftySip?: number | null;
  actualSmallCapSip?: number | null;
  actualGoldSip?: number | null;
  actualLiquidBalance?: number | null;
  actualCarBalance?: number | null;
  actualHybridBalance?: number | null;
  actualHouseLiquidBalance?: number | null;
  actualRetMfBalance?: number | null;
  notes?: string;
}

export interface MonthlyTrackerRow {
  monthKey: string;
  label: string; // e.g., "Jan 2027"
  year: number;
  monthIndex: number; // 1..12
  phase: string;
  netSalary: number;
  householdPlusChitty: number;
  loanCcCarEmis: number;
  insuranceFund: number;
  emergencyLiquidTopUp: number;
  liquidFundWithdrawal: number;
  estLiquidBalance: number;
  carSip: number;
  carFundBalance: number;
  houseHybridSip: number;
  stpHybridToHouseLiquid: number;
  consHybridBalance: number;
  houseLiquidTopUp: number;
  houseLiquidBalance: number;
  nifty50Sip: number;
  smallCapSip: number;
  goldFofSip: number;
  customSipsTotal: number;
  retirementMfBalance: number;
  totalOutflow: number;
  unallocatedBalance: number;
  status: 'Pending' | 'Done';
  hasActualOverride: boolean;
  hasShortfallWarning: boolean;
  notes: string;
}

export interface MonthlyTrackerTotals {
  netSalary: number;
  householdPlusChitty: number;
  loanCcCarEmis: number;
  insuranceFund: number;
  emergencyLiquidTopUp: number;
  liquidFundWithdrawal: number;
  carSip: number;
  houseHybridSip: number;
  stpHybridToHouseLiquid: number;
  houseLiquidTopUp: number;
  nifty50Sip: number;
  smallCapSip: number;
  goldFofSip: number;
  customSipsTotal: number;
  totalOutflow: number;
  unallocatedBalance: number;
}

export interface CarGoalCalculation {
  onRoadPrice: number;
  downPaymentFromArbitrage: number;
  downPaymentPercent: number;
  carLoanAmount: number;
  carLoanRate: number;
  carLoanTenureMonths: number;
  carEmi: number;
}

export interface HouseGoalCalculation {
  housePrice: number;
  houseCashReadyDec2032: number;
  stampDutyRegRate: number;
  stampDutyRegAmount: number;
  legalMovingInteriorsCost: number;
  downPaymentAvailable: number;
  homeLoanNeeded: number;
  ltvPercent: number;
  ltvWithinCap: boolean;
  homeLoanRate: number;
  contractual20YrEmi: number;
  targetPayoffMonths: number;
  targetPrepayEmi: number;
  emiTo2033TakeHomePercent: number;
  emiWithinSafeRange: boolean;
}

export interface RetirementEngineRow {
  year: number;
  ageJan: number;
  phase: string;
  netSalaryMonthly: number;
  householdShareMonthly: number;
  homeLoanEmiMonthly: number;
  insuranceFundMonthly: number;
  baseRetirementSipMonthly: number;
  freedHomeOutgoToSafePotMonthly: number;
  extraSipFromSpareMonthly: number;
  safePotShareOfSips: number;
  toGrowthPotMonthly: number;
  toSafePotMonthly: number;
  spareCashLeftMonthly: number;
  growthPotYearEnd: number;
  safePotYearEnd: number;
  epfYearEnd: number;
  npsYearEnd: number;
  totalRetirementAssets: number;
  milestoneTarget: number | null;
  retirementSpendingMonthly: number;
  withdrawalRateStartOfYear: number | null;
  notes: string;
}

export interface RetirementReadinessCheck {
  withdrawalRateInPlannedYear: number;
  targetRate: number;
  assetsNeededAtTargetRate: number;
  assetsProjectedDecBeforeRetire: number;
  gap: number;
  dec2045ProjectedAssets: number;
  dec2045CheckpointThreshold: number;
  passes2045Checkpoint: boolean;
  recommendedRetirementYear: number;
}

export interface RetirementIncomeEngineResult {
  totalAssetsDec2048: number;
  spendingYear1Annual: number;
  spendingYear1Monthly: number;
  initialWithdrawalRate: number;
  bucket1Cash: { amount: number; share: number };
  bucket2BondsBridge: { amount: number; share: number };
  npsLocked: { amount: number; share: number };
  reitInvitSleeve: { amount: number; share: number };
  goldHedge: { amount: number; share: number };
  bucket3Growth: { amount: number; share: number };
  safeAssetsAlreadyHeldDec2048: number;
  safeAssetsNeeded: number;
  moveFromGrowthToSafeIn2048: number;
  equityShareAfterRebalance: number;
  illustrativeIncome2049: {
    rbiFrsbMonthly: number;
    gsecSdlMonthly: number;
    reitInvitMonthly: number;
    bucket1InterestMonthly: number;
    cashIncomeSubtotalMonthly: number;
    monthlyNeed2049: number;
    shareCoveredByInterestRent: number;
    scssFromAge60Monthly: number;
  };
  guardrails: {
    year1WithdrawalAnnual: number;
    lowerGuardrailCutRate: number;
    upperGuardrailRaiseRate: number;
  };
}

export interface FullPlanProjection {
  assumptions: AssumptionsMap;
  monthlyRows: MonthlyTrackerRow[];
  monthlyTotals: MonthlyTrackerTotals;
  carGoal: CarGoalCalculation;
  houseGoal: HouseGoalCalculation;
  retirementRows: RetirementEngineRow[];
  readiness: RetirementReadinessCheck;
  incomeEngine: RetirementIncomeEngineResult;
}

export interface DebtItem {
  id: string;
  name: string;
  type: 'loan' | 'cc_emi' | 'cc_bill';
  monthlyEmi: number;
  interestRate: number | null;
  principalBalance: number | null;
  startMonth: string;
  endMonth: string;
  foreclosureMonth: string | null;
  foreclosureAmount: number | null;
  status: 'Active' | 'Closed' | 'Foreclosed';
  nocCollected: boolean;
  notes: string;
}

export interface ActionChecklistItem {
  id: string;
  targetDate: string; // YYYY-MM-DD
  category: string;
  title: string;
  targetMetric: string;
  status: 'Pending' | 'Done' | 'Skipped';
  completionDate: string | null;
  remarks: string;
  reminderEnabled: boolean;
  isCustom: boolean;
}

export interface InvestmentInstrument {
  id: string;
  name: string;
  category: string;
  role: string;
  whenWindow: string;
  howMuch: string;
  yieldOrEr: string;
  taxRule: string;
  lockIn: string;
  mainRisk: string;
  platform: string;
  status: 'Pending' | 'Active' | 'Stopped' | 'Avoid';
  currentValue: number;
  investedValue: number;
  notes: string;
}

export interface PropertyCheckItem {
  id: string;
  checkName: string;
  description: string;
  status: 'Pending' | 'Verified' | 'Issue';
  verifiedDate: string | null;
  notes: string;
}
