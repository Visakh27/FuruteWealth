import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getWealthRepository } from '../db/nativeDriver';
import type { AnnualReviewRecord, AuditLogEntry, WealthRepository } from '../db/repository';
import {
  DEFAULT_ASSUMPTIONS,
  calculateFullPlan,
  type ActionChecklistItem,
  type AssumptionItem,
  type AssumptionsMap,
  type CustomSip,
  type DebtItem,
  type FullPlanProjection,
  type InvestmentInstrument,
  type MonthlyActualOverride,
  type PropertyCheckItem,
} from '../engine';
import { shareJsonBackup, shareMonthlyTrackerCsv } from '../services/backup';
import { syncScheduledReminders } from '../services/notifications';

interface WealthContextValue {
  ready: boolean;
  assumptions: AssumptionsMap;
  assumptionItems: AssumptionItem[];
  monthlyOverrides: Record<string, MonthlyActualOverride>;
  debts: DebtItem[];
  actionItems: ActionChecklistItem[];
  investments: InvestmentInstrument[];
  propertyChecks: PropertyCheckItem[];
  annualReviews: AnnualReviewRecord[];
  auditLogs: AuditLogEntry[];
  customSips: CustomSip[];
  biometricLockEnabled: boolean;
  plan: FullPlanProjection;
  setBiometricLockEnabled: (enabled: boolean) => void;
  updateAssumption: (key: keyof AssumptionsMap, value: number) => void;
  resetAssumptions: () => void;
  saveMonthlyOverride: (ov: MonthlyActualOverride) => void;
  applySipOverridesFromMonth: (
    fromMonthKey: string,
    patch: {
      actualEmergencyTopUp?: number | null;
      actualCarSip?: number | null;
      actualHouseSip?: number | null;
      actualHouseLiquidTopUp?: number | null;
      actualNiftySip?: number | null;
      actualSmallCapSip?: number | null;
      actualGoldSip?: number | null;
    },
  ) => void;
  addCustomSip: (sip: Omit<CustomSip, 'id' | 'isActive'>) => void;
  toggleCustomSip: (id: string, isActive: boolean) => void;
  deleteCustomSip: (id: string) => void;
  updateDebtStatus: (id: string, status: DebtItem['status'], nocCollected: boolean) => void;
  updateActionStatus: (id: string, status: ActionChecklistItem['status'], remarks?: string) => void;
  toggleActionReminder: (id: string, enabled: boolean) => void;
  addCustomAction: (item: {
    targetDate: string;
    category: string;
    title: string;
    targetMetric?: string;
    remarks?: string;
  }) => void;
  updateInvestment: (
    id: string,
    patch: {
      status?: InvestmentInstrument['status'];
      currentValue?: number;
      investedValue?: number;
      notes?: string;
    },
  ) => void;
  updatePropertyCheck: (id: string, status: PropertyCheckItem['status'], notes?: string) => void;
  addAnnualReview: (rec: Omit<AnnualReviewRecord, 'id'>) => void;
  exportJsonBackup: () => Promise<void>;
  exportCsvTracker: () => Promise<void>;
  importJsonBackup: (json: string) => void;
  syncNotifications: () => Promise<number>;
}

const WealthContext = createContext<WealthContextValue | null>(null);

export function WealthProvider({ children }: { children: React.ReactNode }) {
  const [repo, setRepo] = useState<WealthRepository | null>(null);
  const [ready, setReady] = useState(false);
  const [assumptions, setAssumptions] = useState<AssumptionsMap>(DEFAULT_ASSUMPTIONS);
  const [assumptionItems, setAssumptionItems] = useState<AssumptionItem[]>([]);
  const [monthlyOverrides, setMonthlyOverrides] = useState<Record<string, MonthlyActualOverride>>(
    {},
  );
  const [debts, setDebts] = useState<DebtItem[]>([]);
  const [actionItems, setActionItems] = useState<ActionChecklistItem[]>([]);
  const [investments, setInvestments] = useState<InvestmentInstrument[]>([]);
  const [propertyChecks, setPropertyChecks] = useState<PropertyCheckItem[]>([]);
  const [annualReviews, setAnnualReviews] = useState<AnnualReviewRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [customSips, setCustomSips] = useState<CustomSip[]>([]);
  const [biometricLockEnabled, setBiometricLockState] = useState(true);

  const reloadFromRepo = useCallback(async (r: WealthRepository) => {
    const [aMap, aItems, mOv, dList, actList, invList, propList, revList, logs, cSips, bioSetting] =
      await Promise.all([
        r.getAssumptionsMap(),
        r.getAssumptionItems(),
        r.getMonthlyOverrides(),
        r.getDebts(),
        r.getActionItems(),
        r.getInvestments(),
        r.getPropertyChecks(),
        r.getAnnualReviews(),
        r.getAuditLogs(40),
        r.getCustomSips(),
        r.getSetting('biometric_lock_enabled', 'true'),
      ]);
    setAssumptions(aMap);
    setAssumptionItems(aItems);
    setMonthlyOverrides(mOv);
    setDebts(dList);
    setActionItems(actList);
    setInvestments(invList);
    setPropertyChecks(propList);
    setAnnualReviews(revList);
    setAuditLogs(logs);
    setCustomSips(cSips);
    setBiometricLockState(bioSetting === 'true');
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const r = await getWealthRepository();
      if (!mounted) return;
      setRepo(r);
      await reloadFromRepo(r);
      if (mounted) setReady(true);
    })();
    return () => {
      mounted = false;
    };
  }, [reloadFromRepo]);

  const plan = useMemo(
    () => calculateFullPlan(assumptions, monthlyOverrides, undefined, customSips),
    [assumptions, monthlyOverrides, customSips],
  );

  const updateAssumption = useCallback(
    (key: keyof AssumptionsMap, value: number) => {
      if (!repo) return;
      void repo.updateAssumption(key, value).then(() => reloadFromRepo(repo));
    },
    [repo, reloadFromRepo],
  );

  const resetAssumptions = useCallback(() => {
    if (!repo) return;
    void repo.resetAssumptionsToBaseline().then(() => reloadFromRepo(repo));
  }, [repo, reloadFromRepo]);

  const saveMonthlyOverride = useCallback(
    (ov: MonthlyActualOverride) => {
      if (!repo) return;
      void repo.upsertMonthlyOverride(ov).then(() => reloadFromRepo(repo));
    },
    [repo, reloadFromRepo],
  );

  const applySipOverridesFromMonth = useCallback(
    (
      fromMonthKey: string,
      patch: {
        actualEmergencyTopUp?: number | null;
        actualCarSip?: number | null;
        actualHouseSip?: number | null;
        actualHouseLiquidTopUp?: number | null;
        actualNiftySip?: number | null;
        actualSmallCapSip?: number | null;
        actualGoldSip?: number | null;
      },
    ) => {
      if (!repo) return;
      void repo
        .applySipOverridesFromMonth(fromMonthKey, patch)
        .then(() => reloadFromRepo(repo));
    },
    [repo, reloadFromRepo],
  );

  const addCustomSip = useCallback(
    (sip: Omit<CustomSip, 'id' | 'isActive'>) => {
      if (!repo) return;
      void repo.addCustomSip(sip).then(() => reloadFromRepo(repo));
    },
    [repo, reloadFromRepo],
  );

  const toggleCustomSip = useCallback(
    (id: string, isActive: boolean) => {
      if (!repo) return;
      void repo.toggleCustomSip(id, isActive).then(() => reloadFromRepo(repo));
    },
    [repo, reloadFromRepo],
  );

  const deleteCustomSip = useCallback(
    (id: string) => {
      if (!repo) return;
      void repo.deleteCustomSip(id).then(() => reloadFromRepo(repo));
    },
    [repo, reloadFromRepo],
  );

  const updateDebtStatus = useCallback(
    (id: string, status: DebtItem['status'], nocCollected: boolean) => {
      if (!repo) return;
      void repo.updateDebtStatus(id, status, nocCollected).then(() => reloadFromRepo(repo));
    },
    [repo, reloadFromRepo],
  );

  const updateActionStatus = useCallback(
    (id: string, status: ActionChecklistItem['status'], remarks?: string) => {
      if (!repo) return;
      void repo.updateActionItem(id, status, remarks).then(() => reloadFromRepo(repo));
    },
    [repo, reloadFromRepo],
  );

  const toggleActionReminder = useCallback(
    (id: string, enabled: boolean) => {
      if (!repo) return;
      void repo.toggleActionReminder(id, enabled).then(() => reloadFromRepo(repo));
    },
    [repo, reloadFromRepo],
  );

  const addCustomAction = useCallback(
    (item: {
      targetDate: string;
      category: string;
      title: string;
      targetMetric?: string;
      remarks?: string;
    }) => {
      if (!repo) return;
      void repo.addCustomActionItem(item).then(() => reloadFromRepo(repo));
    },
    [repo, reloadFromRepo],
  );

  const updateInvestment = useCallback(
    (
      id: string,
      patch: {
        status?: InvestmentInstrument['status'];
        currentValue?: number;
        investedValue?: number;
        notes?: string;
      },
    ) => {
      if (!repo) return;
      void repo.updateInvestmentHolding(id, patch).then(() => reloadFromRepo(repo));
    },
    [repo, reloadFromRepo],
  );

  const updatePropertyCheck = useCallback(
    (id: string, status: PropertyCheckItem['status'], notes?: string) => {
      if (!repo) return;
      void repo.updatePropertyCheck(id, status, notes).then(() => reloadFromRepo(repo));
    },
    [repo, reloadFromRepo],
  );

  const addAnnualReview = useCallback(
    (rec: Omit<AnnualReviewRecord, 'id'>) => {
      if (!repo) return;
      void repo.addAnnualReview(rec).then(() => reloadFromRepo(repo));
    },
    [repo, reloadFromRepo],
  );

  const exportJsonBackup = useCallback(async () => {
    if (!repo) return;
    const json = await repo.exportBackupJson();
    await shareJsonBackup(json);
  }, [repo]);

  const exportCsvTracker = useCallback(async () => {
    await shareMonthlyTrackerCsv(plan.monthlyRows);
  }, [plan.monthlyRows]);

  const importJsonBackup = useCallback(
    (json: string) => {
      if (!repo) return;
      void repo.importBackupJson(json).then(() => reloadFromRepo(repo));
    },
    [repo, reloadFromRepo],
  );

  const syncNotifications = useCallback(async () => {
    return syncScheduledReminders(actionItems);
  }, [actionItems]);

  const setBiometricLockEnabled = useCallback(
    (enabled: boolean) => {
      setBiometricLockState(enabled);
      if (!repo) return;
      void repo.setSetting('biometric_lock_enabled', enabled ? 'true' : 'false');
    },
    [repo],
  );

  return (
    <WealthContext.Provider
      value={{
        ready,
        assumptions,
        assumptionItems,
        monthlyOverrides,
        debts,
        actionItems,
        investments,
        propertyChecks,
        annualReviews,
        auditLogs,
        customSips,
        biometricLockEnabled,
        plan,
        setBiometricLockEnabled,
        updateAssumption,
        resetAssumptions,
        saveMonthlyOverride,
        applySipOverridesFromMonth,
        addCustomSip,
        toggleCustomSip,
        deleteCustomSip,
        updateDebtStatus,
        updateActionStatus,
        toggleActionReminder,
        addCustomAction,
        updateInvestment,
        updatePropertyCheck,
        addAnnualReview,
        exportJsonBackup,
        exportCsvTracker,
        importJsonBackup,
        syncNotifications,
      }}
    >
      {children}
    </WealthContext.Provider>
  );
}

export function useWealth(): WealthContextValue {
  const ctx = useContext(WealthContext);
  if (!ctx) throw new Error('useWealth must be used inside WealthProvider');
  return ctx;
}
