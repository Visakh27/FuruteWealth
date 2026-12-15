import { NativeModules, Platform } from 'react-native';

export interface BudgetTrackerMonthlyResult {
  year: number;
  month: number;
  totalExpense: number;
  expenseCount: number;
}

const { BudgetTrackerBridge } = NativeModules;

export async function fetchBudgetTrackerMonthlyExpense(
  year: number,
  month: number,
): Promise<BudgetTrackerMonthlyResult> {
  if (Platform.OS !== 'android' || !BudgetTrackerBridge) {
    throw new Error('Budget Tracker sync is only available on Android.');
  }
  return BudgetTrackerBridge.getMonthlyExpense(year, month);
}
