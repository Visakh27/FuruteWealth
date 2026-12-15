import { ASSUMPTION_METADATA, DEFAULT_ASSUMPTIONS } from '../engine/defaults.ts';
import type {
  ActionChecklistItem,
  AssumptionItem,
  AssumptionsMap,
  CustomSip,
  DebtItem,
  InvestmentInstrument,
  MonthlyActualOverride,
  PropertyCheckItem,
} from '../engine/types.ts';
import type { SqlDriver } from './driver.ts';
import { SCHEMA_SQL } from './schema.ts';
import {
  SEED_ACTION_ITEMS,
  SEED_DEBTS,
  SEED_INVESTMENTS,
  SEED_PROPERTY_CHECKS,
} from './seedData.ts';

export interface AnnualReviewRecord {
  id: string;
  reviewYear: number;
  reviewDate: string;
  actualNetWorth: number;
  checkpointStatus: string;
  ltcgHarvested: number;
  notes: string;
}

export interface AuditLogEntry {
  id: number;
  timestamp: string;
  entityType: string;
  entityId: string;
  field: string;
  oldValue: string | null;
  newValue: string | null;
}

export interface FullBackupPayload {
  version: number;
  exportedAt: string;
  assumptions: { key: string; value: number; updated_at: string }[];
  debts: Record<string, unknown>[];
  monthly_entries: Record<string, unknown>[];
  action_items: Record<string, unknown>[];
  investments: Record<string, unknown>[];
  property_due_diligence: Record<string, unknown>[];
  annual_reviews: Record<string, unknown>[];
  custom_sips?: Record<string, unknown>[];
}

export class WealthRepository {
  private db: SqlDriver;

  constructor(db: SqlDriver) {
    this.db = db;
  }

  async initAndSeed(): Promise<void> {
    await this.db.exec(SCHEMA_SQL);
    const now = new Date().toISOString();

    const countRow = await this.db.get<{ cnt: number }>(
      'SELECT COUNT(*) as cnt FROM assumptions',
    );
    if (!countRow || countRow.cnt === 0) {
      await this.db.transaction(async () => {
        await this.db.run(
          `INSERT OR IGNORE INTO app_settings (key, value, updated_at) VALUES (?, ?, ?)`,
          ['biometric_lock_enabled', 'true', now],
        );
        for (const item of ASSUMPTION_METADATA) {
          await this.db.run(
            `INSERT INTO assumptions (key, label, category, value, unit, data_type, is_key_lever, note, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              item.key,
              item.label,
              item.category,
              item.value,
              item.unit,
              item.dataType,
              item.isKeyLever ? 1 : 0,
              item.note,
              now,
            ],
          );
        }
        for (const d of SEED_DEBTS) {
          await this.db.run(
            `INSERT INTO debts (id, name, type, monthly_emi, interest_rate, principal_balance, start_month, end_month, foreclosure_month, foreclosure_amount, status, noc_collected, notes)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              d.id,
              d.name,
              d.type,
              d.monthlyEmi,
              d.interestRate,
              d.principalBalance,
              d.startMonth,
              d.endMonth,
              d.foreclosureMonth,
              d.foreclosureAmount,
              d.status,
              d.nocCollected ? 1 : 0,
              d.notes,
            ],
          );
        }
        for (const a of SEED_ACTION_ITEMS) {
          await this.db.run(
            `INSERT INTO action_items (id, target_date, category, title, target_metric, status, completion_date, remarks, reminder_enabled, is_custom)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              a.id,
              a.targetDate,
              a.category,
              a.title,
              a.targetMetric,
              a.status,
              a.completionDate,
              a.remarks,
              a.reminderEnabled ? 1 : 0,
              a.isCustom ? 1 : 0,
            ],
          );
        }
        for (const inv of SEED_INVESTMENTS) {
          await this.db.run(
            `INSERT INTO investments (id, name, category, role, when_window, how_much, yield_or_er, tax_rule, lock_in, main_risk, platform, status, current_value, invested_value, notes)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              inv.id,
              inv.name,
              inv.category,
              inv.role,
              inv.whenWindow,
              inv.howMuch,
              inv.yieldOrEr,
              inv.taxRule,
              inv.lockIn,
              inv.mainRisk,
              inv.platform,
              inv.status,
              inv.currentValue,
              inv.investedValue,
              inv.notes,
            ],
          );
        }
        for (const p of SEED_PROPERTY_CHECKS) {
          await this.db.run(
            `INSERT INTO property_due_diligence (id, check_name, description, status, verified_date, notes)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [p.id, p.checkName, p.description, p.status, p.verifiedDate, p.notes],
          );
        }
      });
    }
  }

  private async logAudit(
    entityType: string,
    entityId: string,
    field: string,
    oldValue: unknown,
    newValue: unknown,
  ): Promise<void> {
    await this.db.run(
      `INSERT INTO audit_log (timestamp, entity_type, entity_id, field, old_value, new_value)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        new Date().toISOString(),
        entityType,
        entityId,
        field,
        oldValue == null ? null : String(oldValue),
        newValue == null ? null : String(newValue),
      ],
    );
  }

  // --- Assumptions ---
  async getAssumptionItems(): Promise<AssumptionItem[]> {
    const rows = await this.db.all<{
      key: string;
      label: string;
      category: AssumptionItem['category'];
      value: number;
      unit: string;
      data_type: AssumptionItem['dataType'];
      is_key_lever: number;
      note: string;
      updated_at: string;
    }>('SELECT * FROM assumptions');
    return rows.map((r) => ({
      key: r.key,
      label: r.label,
      category: r.category,
      value: r.value,
      unit: r.unit,
      dataType: r.data_type,
      isKeyLever: r.is_key_lever === 1,
      note: r.note,
      updatedAt: r.updated_at,
    }));
  }

  async getAssumptionsMap(): Promise<AssumptionsMap> {
    const map: Record<string, number> = { ...DEFAULT_ASSUMPTIONS };
    const rows = await this.db.all<{ key: string; value: number }>(
      'SELECT key, value FROM assumptions',
    );
    for (const r of rows) {
      map[r.key] = r.value;
    }
    return map as unknown as AssumptionsMap;
  }

  async updateAssumption(key: keyof AssumptionsMap, value: number): Promise<void> {
    if (!Number.isFinite(value)) throw new Error('Invalid assumption value');
    const existing = await this.db.get<{ value: number }>(
      'SELECT value FROM assumptions WHERE key = ?',
      [key],
    );
    const now = new Date().toISOString();
    await this.db.transaction(async () => {
      await this.db.run(
        'UPDATE assumptions SET value = ?, updated_at = ? WHERE key = ?',
        [value, now, key],
      );
      await this.logAudit('assumption', key, 'value', existing?.value, value);
    });
  }

  async resetAssumptionsToBaseline(): Promise<void> {
    const now = new Date().toISOString();
    await this.db.transaction(async () => {
      for (const item of ASSUMPTION_METADATA) {
        await this.db.run(
          'UPDATE assumptions SET value = ?, updated_at = ? WHERE key = ?',
          [item.value, now, item.key],
        );
      }
      await this.logAudit('assumption', 'ALL', 'reset', 'custom', '10-Dec-2026');
    });
  }

  // --- Monthly Overrides ---
  async getMonthlyOverrides(): Promise<Record<string, MonthlyActualOverride>> {
    const rows = await this.db.all<{
      month_key: string;
      status: 'Pending' | 'Done';
      is_actual_locked: number;
      actual_salary: number | null;
      actual_household_chitty: number | null;
      actual_emis: number | null;
      actual_insurance_fund: number | null;
      actual_emergency_topup: number | null;
      actual_liquid_withdrawal: number | null;
      actual_car_sip: number | null;
      actual_house_sip: number | null;
      actual_stp: number | null;
      actual_house_liquid_topup: number | null;
      actual_nifty_sip: number | null;
      actual_smallcap_sip: number | null;
      actual_gold_sip: number | null;
      actual_liquid_bal: number | null;
      actual_car_bal: number | null;
      actual_hybrid_bal: number | null;
      actual_house_liquid_bal: number | null;
      actual_ret_mf_bal: number | null;
      notes: string | null;
    }>('SELECT * FROM monthly_entries');

    const result: Record<string, MonthlyActualOverride> = {};
    for (const r of rows) {
      result[r.month_key] = {
        monthKey: r.month_key,
        status: r.status,
        isActualLocked: r.is_actual_locked === 1,
        actualSalary: r.actual_salary,
        actualHouseholdChitty: r.actual_household_chitty,
        actualEmis: r.actual_emis,
        actualInsuranceFund: r.actual_insurance_fund,
        actualEmergencyTopUp: r.actual_emergency_topup,
        actualLiquidWithdrawal: r.actual_liquid_withdrawal,
        actualCarSip: r.actual_car_sip,
        actualHouseSip: r.actual_house_sip,
        actualStp: r.actual_stp,
        actualHouseLiquidTopUp: r.actual_house_liquid_topup,
        actualNiftySip: r.actual_nifty_sip,
        actualSmallCapSip: r.actual_smallcap_sip,
        actualGoldSip: r.actual_gold_sip,
        actualLiquidBalance: r.actual_liquid_bal,
        actualCarBalance: r.actual_car_bal,
        actualHybridBalance: r.actual_hybrid_bal,
        actualHouseLiquidBalance: r.actual_house_liquid_bal,
        actualRetMfBalance: r.actual_ret_mf_bal,
        notes: r.notes ?? undefined,
      };
    }
    return result;
  }

  async upsertMonthlyOverride(ov: MonthlyActualOverride): Promise<void> {
    await this.db.transaction(async () => {
      await this.db.run(
        `INSERT INTO monthly_entries (
          month_key, status, is_actual_locked,
          actual_salary, actual_household_chitty, actual_emis, actual_insurance_fund,
          actual_emergency_topup, actual_liquid_withdrawal, actual_car_sip, actual_house_sip,
          actual_stp, actual_house_liquid_topup, actual_nifty_sip, actual_smallcap_sip, actual_gold_sip,
          actual_liquid_bal, actual_car_bal, actual_hybrid_bal, actual_house_liquid_bal, actual_ret_mf_bal, notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(month_key) DO UPDATE SET
          status = excluded.status,
          is_actual_locked = excluded.is_actual_locked,
          actual_salary = excluded.actual_salary,
          actual_household_chitty = excluded.actual_household_chitty,
          actual_emis = excluded.actual_emis,
          actual_insurance_fund = excluded.actual_insurance_fund,
          actual_emergency_topup = excluded.actual_emergency_topup,
          actual_liquid_withdrawal = excluded.actual_liquid_withdrawal,
          actual_car_sip = excluded.actual_car_sip,
          actual_house_sip = excluded.actual_house_sip,
          actual_stp = excluded.actual_stp,
          actual_house_liquid_topup = excluded.actual_house_liquid_topup,
          actual_nifty_sip = excluded.actual_nifty_sip,
          actual_smallcap_sip = excluded.actual_smallcap_sip,
          actual_gold_sip = excluded.actual_gold_sip,
          actual_liquid_bal = excluded.actual_liquid_bal,
          actual_car_bal = excluded.actual_car_bal,
          actual_hybrid_bal = excluded.actual_hybrid_bal,
          actual_house_liquid_bal = excluded.actual_house_liquid_bal,
          actual_ret_mf_bal = excluded.actual_ret_mf_bal,
          notes = excluded.notes`,
        [
          ov.monthKey,
          ov.status,
          ov.isActualLocked ? 1 : 0,
          ov.actualSalary ?? null,
          ov.actualHouseholdChitty ?? null,
          ov.actualEmis ?? null,
          ov.actualInsuranceFund ?? null,
          ov.actualEmergencyTopUp ?? null,
          ov.actualLiquidWithdrawal ?? null,
          ov.actualCarSip ?? null,
          ov.actualHouseSip ?? null,
          ov.actualStp ?? null,
          ov.actualHouseLiquidTopUp ?? null,
          ov.actualNiftySip ?? null,
          ov.actualSmallCapSip ?? null,
          ov.actualGoldSip ?? null,
          ov.actualLiquidBalance ?? null,
          ov.actualCarBalance ?? null,
          ov.actualHybridBalance ?? null,
          ov.actualHouseLiquidBalance ?? null,
          ov.actualRetMfBalance ?? null,
          ov.notes ?? null,
        ],
      );
      await this.logAudit('monthly_entry', ov.monthKey, 'status', null, ov.status);
    });
  }

  // --- Debts ---
  async getDebts(): Promise<DebtItem[]> {
    const rows = await this.db.all<{
      id: string;
      name: string;
      type: DebtItem['type'];
      monthly_emi: number;
      interest_rate: number | null;
      principal_balance: number | null;
      start_month: string;
      end_month: string;
      foreclosure_month: string | null;
      foreclosure_amount: number | null;
      status: DebtItem['status'];
      noc_collected: number;
      notes: string;
    }>('SELECT * FROM debts ORDER BY end_month ASC, monthly_emi DESC');
    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      type: r.type,
      monthlyEmi: r.monthly_emi,
      interestRate: r.interest_rate,
      principalBalance: r.principal_balance,
      startMonth: r.start_month,
      endMonth: r.end_month,
      foreclosureMonth: r.foreclosure_month,
      foreclosureAmount: r.foreclosure_amount,
      status: r.status,
      nocCollected: r.noc_collected === 1,
      notes: r.notes,
    }));
  }

  async updateDebtStatus(
    id: string,
    status: DebtItem['status'],
    nocCollected: boolean,
  ): Promise<void> {
    await this.db.transaction(async () => {
      await this.db.run('UPDATE debts SET status = ?, noc_collected = ? WHERE id = ?', [
        status,
        nocCollected ? 1 : 0,
        id,
      ]);
      await this.logAudit('debt', id, 'status', null, `${status} (NOC=${nocCollected})`);
    });
  }

  // --- Action Checklist ---
  async getActionItems(): Promise<ActionChecklistItem[]> {
    const rows = await this.db.all<{
      id: string;
      target_date: string;
      category: string;
      title: string;
      target_metric: string;
      status: ActionChecklistItem['status'];
      completion_date: string | null;
      remarks: string;
      reminder_enabled: number;
      is_custom: number;
    }>('SELECT * FROM action_items ORDER BY target_date ASC');
    return rows.map((r) => ({
      id: r.id,
      targetDate: r.target_date,
      category: r.category,
      title: r.title,
      targetMetric: r.target_metric,
      status: r.status,
      completionDate: r.completion_date,
      remarks: r.remarks,
      reminderEnabled: r.reminder_enabled === 1,
      isCustom: r.is_custom === 1,
    }));
  }

  async updateActionItem(
    id: string,
    status: ActionChecklistItem['status'],
    remarks?: string,
  ): Promise<void> {
    const completionDate =
      status === 'Done' ? new Date().toISOString().slice(0, 10) : null;
    await this.db.transaction(async () => {
      await this.db.run(
        'UPDATE action_items SET status = ?, completion_date = ?, remarks = COALESCE(?, remarks) WHERE id = ?',
        [status, completionDate, remarks ?? null, id],
      );
      await this.logAudit('action_item', id, 'status', null, status);
    });
  }

  async toggleActionReminder(id: string, enabled: boolean): Promise<void> {
    await this.db.run('UPDATE action_items SET reminder_enabled = ? WHERE id = ?', [
      enabled ? 1 : 0,
      id,
    ]);
  }

  async addCustomActionItem(item: {
    targetDate: string;
    category: string;
    title: string;
    targetMetric?: string;
    remarks?: string;
  }): Promise<string> {
    const id = `custom-${Date.now()}`;
    await this.db.run(
      `INSERT INTO action_items (id, target_date, category, title, target_metric, status, completion_date, remarks, reminder_enabled, is_custom)
       VALUES (?, ?, ?, ?, ?, 'Pending', NULL, ?, 1, 1)`,
      [
        id,
        item.targetDate,
        item.category,
        item.title,
        item.targetMetric ?? '',
        item.remarks ?? '',
      ],
    );
    return id;
  }

  // --- Investments ---
  async getInvestments(): Promise<InvestmentInstrument[]> {
    const rows = await this.db.all<{
      id: string;
      name: string;
      category: string;
      role: string;
      when_window: string;
      how_much: string;
      yield_or_er: string;
      tax_rule: string;
      lock_in: string;
      main_risk: string;
      platform: string;
      status: InvestmentInstrument['status'];
      current_value: number;
      invested_value: number;
      notes: string;
    }>('SELECT * FROM investments ORDER BY category ASC');
    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      category: r.category,
      role: r.role,
      whenWindow: r.when_window,
      howMuch: r.how_much,
      yieldOrEr: r.yield_or_er,
      taxRule: r.tax_rule,
      lockIn: r.lock_in,
      mainRisk: r.main_risk,
      platform: r.platform,
      status: r.status,
      currentValue: r.current_value,
      investedValue: r.invested_value,
      notes: r.notes,
    }));
  }

  async updateInvestmentHolding(
    id: string,
    patch: {
      status?: InvestmentInstrument['status'];
      currentValue?: number;
      investedValue?: number;
      notes?: string;
    },
  ): Promise<void> {
    await this.db.transaction(async () => {
      await this.db.run(
        `UPDATE investments SET
          status = COALESCE(?, status),
          current_value = COALESCE(?, current_value),
          invested_value = COALESCE(?, invested_value),
          notes = COALESCE(?, notes)
         WHERE id = ?`,
        [
          patch.status ?? null,
          patch.currentValue ?? null,
          patch.investedValue ?? null,
          patch.notes ?? null,
          id,
        ],
      );
      await this.logAudit('investment', id, 'holding', null, JSON.stringify(patch));
    });
  }

  // --- Property Due Diligence ---
  async getPropertyChecks(): Promise<PropertyCheckItem[]> {
    const rows = await this.db.all<{
      id: string;
      check_name: string;
      description: string;
      status: PropertyCheckItem['status'];
      verified_date: string | null;
      notes: string;
    }>('SELECT * FROM property_due_diligence');
    return rows.map((r) => ({
      id: r.id,
      checkName: r.check_name,
      description: r.description,
      status: r.status,
      verifiedDate: r.verified_date,
      notes: r.notes,
    }));
  }

  async updatePropertyCheck(
    id: string,
    status: PropertyCheckItem['status'],
    notes?: string,
  ): Promise<void> {
    const verifiedDate =
      status === 'Verified' ? new Date().toISOString().slice(0, 10) : null;
    await this.db.run(
      'UPDATE property_due_diligence SET status = ?, verified_date = ?, notes = COALESCE(?, notes) WHERE id = ?',
      [status, verifiedDate, notes ?? null, id],
    );
  }

  // --- Annual Reviews ---
  async getAnnualReviews(): Promise<AnnualReviewRecord[]> {
    const rows = await this.db.all<{
      id: string;
      review_year: number;
      review_date: string;
      actual_net_worth: number;
      checkpoint_status: string;
      ltcg_harvested: number;
      notes: string;
    }>('SELECT * FROM annual_reviews ORDER BY review_year DESC');
    return rows.map((r) => ({
      id: r.id,
      reviewYear: r.review_year,
      reviewDate: r.review_date,
      actualNetWorth: r.actual_net_worth,
      checkpointStatus: r.checkpoint_status,
      ltcgHarvested: r.ltcg_harvested,
      notes: r.notes,
    }));
  }

  async addAnnualReview(rec: Omit<AnnualReviewRecord, 'id'>): Promise<string> {
    const id = `rev-${rec.reviewYear}-${Date.now()}`;
    await this.db.run(
      `INSERT INTO annual_reviews (id, review_year, review_date, actual_net_worth, checkpoint_status, ltcg_harvested, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        rec.reviewYear,
        rec.reviewDate,
        rec.actualNetWorth,
        rec.checkpointStatus,
        rec.ltcgHarvested,
        rec.notes,
      ],
    );
    return id;
  }

  async getAuditLogs(limit = 50): Promise<AuditLogEntry[]> {
    const rows = await this.db.all<{
      id: number;
      timestamp: string;
      entity_type: string;
      entity_id: string;
      field: string;
      old_value: string | null;
      new_value: string | null;
    }>('SELECT * FROM audit_log ORDER BY id DESC LIMIT ?', [limit]);
    return rows.map((r) => ({
      id: r.id,
      timestamp: r.timestamp,
      entityType: r.entity_type,
      entityId: r.entity_id,
      field: r.field,
      oldValue: r.old_value,
      newValue: r.new_value,
    }));
  }

  async getSetting(key: string, defaultValue = ''): Promise<string> {
    const row = await this.db.get<{ value: string }>(
      'SELECT value FROM app_settings WHERE key = ?',
      [key],
    );
    return row ? row.value : defaultValue;
  }

  async setSetting(key: string, value: string): Promise<void> {
    const now = new Date().toISOString();
    await this.db.run(
      `INSERT INTO app_settings (key, value, updated_at)
       VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
      [key, value, now],
    );
  }

  // --- Custom / New SIPs ---
  async getCustomSips(): Promise<CustomSip[]> {
    const rows = await this.db.all<{
      id: string;
      name: string;
      goal_bucket: CustomSip['goalBucket'];
      monthly_amount: number;
      start_month: string;
      end_month: string | null;
      is_active: number;
    }>('SELECT * FROM custom_sips ORDER BY start_month ASC');
    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      goalBucket: r.goal_bucket,
      monthlyAmount: r.monthly_amount,
      startMonth: r.start_month,
      endMonth: r.end_month,
      isActive: r.is_active === 1,
    }));
  }

  async addCustomSip(sip: Omit<CustomSip, 'id' | 'isActive'>): Promise<string> {
    const id = `csip-${Date.now()}`;
    await this.db.transaction(async () => {
      await this.db.run(
        `INSERT INTO custom_sips (id, name, goal_bucket, monthly_amount, start_month, end_month, is_active)
         VALUES (?, ?, ?, ?, ?, ?, 1)`,
        [id, sip.name, sip.goalBucket, sip.monthlyAmount, sip.startMonth, sip.endMonth ?? null],
      );
      await this.logAudit('custom_sip', id, 'create', null, `${sip.name}: ₹${sip.monthlyAmount}/mo`);
    });
    return id;
  }

  async toggleCustomSip(id: string, isActive: boolean): Promise<void> {
    await this.db.transaction(async () => {
      await this.db.run('UPDATE custom_sips SET is_active = ? WHERE id = ?', [
        isActive ? 1 : 0,
        id,
      ]);
      await this.logAudit('custom_sip', id, 'is_active', null, String(isActive));
    });
  }

  async deleteCustomSip(id: string): Promise<void> {
    await this.db.transaction(async () => {
      await this.db.run('DELETE FROM custom_sips WHERE id = ?', [id]);
      await this.logAudit('custom_sip', id, 'delete', '1', '0');
    });
  }

  async applySipOverridesFromMonth(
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
  ): Promise<void> {
    const existing = await this.getMonthlyOverrides();
    await this.db.transaction(async () => {
      for (let year = 2027; year <= 2032; year++) {
        for (let m = 1; m <= 12; m++) {
          const mk = `${year}-${String(m).padStart(2, '0')}`;
          if (mk < fromMonthKey) continue;
          const prev = existing[mk];
          await this.db.run(
            `INSERT INTO monthly_entries (
              month_key, status, is_actual_locked,
              actual_salary, actual_household_chitty, actual_emis, actual_insurance_fund,
              actual_emergency_topup, actual_liquid_withdrawal, actual_car_sip, actual_house_sip,
              actual_stp, actual_house_liquid_topup, actual_nifty_sip, actual_smallcap_sip, actual_gold_sip,
              actual_liquid_bal, actual_car_bal, actual_hybrid_bal, actual_house_liquid_bal, actual_ret_mf_bal, notes
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(month_key) DO UPDATE SET
              actual_emergency_topup = excluded.actual_emergency_topup,
              actual_car_sip = excluded.actual_car_sip,
              actual_house_sip = excluded.actual_house_sip,
              actual_house_liquid_topup = excluded.actual_house_liquid_topup,
              actual_nifty_sip = excluded.actual_nifty_sip,
              actual_smallcap_sip = excluded.actual_smallcap_sip,
              actual_gold_sip = excluded.actual_gold_sip`,
            [
              mk,
              prev?.status ?? 'Pending',
              prev?.isActualLocked ? 1 : 0,
              prev?.actualSalary ?? null,
              prev?.actualHouseholdChitty ?? null,
              prev?.actualEmis ?? null,
              prev?.actualInsuranceFund ?? null,
              patch.actualEmergencyTopUp !== undefined
                ? patch.actualEmergencyTopUp
                : (prev?.actualEmergencyTopUp ?? null),
              prev?.actualLiquidWithdrawal ?? null,
              patch.actualCarSip !== undefined
                ? patch.actualCarSip
                : (prev?.actualCarSip ?? null),
              patch.actualHouseSip !== undefined
                ? patch.actualHouseSip
                : (prev?.actualHouseSip ?? null),
              prev?.actualStp ?? null,
              patch.actualHouseLiquidTopUp !== undefined
                ? patch.actualHouseLiquidTopUp
                : (prev?.actualHouseLiquidTopUp ?? null),
              patch.actualNiftySip !== undefined
                ? patch.actualNiftySip
                : (prev?.actualNiftySip ?? null),
              patch.actualSmallCapSip !== undefined
                ? patch.actualSmallCapSip
                : (prev?.actualSmallCapSip ?? null),
              patch.actualGoldSip !== undefined
                ? patch.actualGoldSip
                : (prev?.actualGoldSip ?? null),
              prev?.actualLiquidBalance ?? null,
              prev?.actualCarBalance ?? null,
              prev?.actualHybridBalance ?? null,
              prev?.actualHouseLiquidBalance ?? null,
              prev?.actualRetMfBalance ?? null,
              prev?.notes ?? null,
            ],
          );
        }
      }
      await this.logAudit('monthly_entry', fromMonthKey, 'bulk_sip_update', null, JSON.stringify(patch));
    });
  }

  // --- Backup & Restore ---
  async exportBackupJson(): Promise<string> {
    const payload: FullBackupPayload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      assumptions: await this.db.all('SELECT key, value, updated_at FROM assumptions'),
      debts: await this.db.all('SELECT * FROM debts'),
      monthly_entries: await this.db.all('SELECT * FROM monthly_entries'),
      action_items: await this.db.all('SELECT * FROM action_items'),
      investments: await this.db.all('SELECT * FROM investments'),
      property_due_diligence: await this.db.all('SELECT * FROM property_due_diligence'),
      annual_reviews: await this.db.all('SELECT * FROM annual_reviews'),
      custom_sips: await this.db.all('SELECT * FROM custom_sips'),
    };
    return JSON.stringify(payload, null, 2);
  }

  async importBackupJson(jsonString: string): Promise<void> {
    const payload = JSON.parse(jsonString) as FullBackupPayload;
    if (!payload || payload.version !== 1 || !Array.isArray(payload.assumptions)) {
      throw new Error('Invalid FutureWealth backup file');
    }

    await this.db.transaction(async () => {
      for (const a of payload.assumptions) {
        await this.db.run(
          'UPDATE assumptions SET value = ?, updated_at = ? WHERE key = ?',
          [a.value, a.updated_at, a.key],
        );
      }
      await this.db.run('DELETE FROM monthly_entries');
      for (const m of payload.monthly_entries ?? []) {
        await this.db.run(
          `INSERT INTO monthly_entries (
            month_key, status, is_actual_locked,
            actual_salary, actual_household_chitty, actual_emis, actual_insurance_fund,
            actual_emergency_topup, actual_liquid_withdrawal, actual_car_sip, actual_house_sip,
            actual_stp, actual_house_liquid_topup, actual_nifty_sip, actual_smallcap_sip, actual_gold_sip,
            actual_liquid_bal, actual_car_bal, actual_hybrid_bal, actual_house_liquid_bal, actual_ret_mf_bal, notes
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            m.month_key,
            m.status,
            m.is_actual_locked,
            m.actual_salary,
            m.actual_household_chitty,
            m.actual_emis,
            m.actual_insurance_fund,
            m.actual_emergency_topup,
            m.actual_liquid_withdrawal,
            m.actual_car_sip,
            m.actual_house_sip,
            m.actual_stp,
            m.actual_house_liquid_topup,
            m.actual_nifty_sip,
            m.actual_smallcap_sip,
            m.actual_gold_sip,
            m.actual_liquid_bal,
            m.actual_car_bal,
            m.actual_hybrid_bal,
            m.actual_house_liquid_bal,
            m.actual_ret_mf_bal,
            m.notes,
          ],
        );
      }
      for (const d of payload.debts ?? []) {
        await this.db.run(
          'UPDATE debts SET status = ?, noc_collected = ?, notes = ? WHERE id = ?',
          [d.status, d.noc_collected, d.notes, d.id],
        );
      }
      for (const act of payload.action_items ?? []) {
        await this.db.run(
          `INSERT INTO action_items (id, target_date, category, title, target_metric, status, completion_date, remarks, reminder_enabled, is_custom)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(id) DO UPDATE SET
             status = excluded.status,
             completion_date = excluded.completion_date,
             remarks = excluded.remarks,
             reminder_enabled = excluded.reminder_enabled`,
          [
            act.id,
            act.target_date,
            act.category,
            act.title,
            act.target_metric,
            act.status,
            act.completion_date,
            act.remarks,
            act.reminder_enabled,
            act.is_custom,
          ],
        );
      }
      for (const inv of payload.investments ?? []) {
        await this.db.run(
          'UPDATE investments SET status = ?, current_value = ?, invested_value = ?, notes = ? WHERE id = ?',
          [inv.status, inv.current_value, inv.invested_value, inv.notes, inv.id],
        );
      }
      for (const prop of payload.property_due_diligence ?? []) {
        await this.db.run(
          'UPDATE property_due_diligence SET status = ?, verified_date = ?, notes = ? WHERE id = ?',
          [prop.status, prop.verified_date, prop.notes, prop.id],
        );
      }
      await this.db.run('DELETE FROM custom_sips');
      for (const cs of payload.custom_sips ?? []) {
        await this.db.run(
          `INSERT INTO custom_sips (id, name, goal_bucket, monthly_amount, start_month, end_month, is_active)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [cs.id, cs.name, cs.goal_bucket, cs.monthly_amount, cs.start_month, cs.end_month, cs.is_active],
        );
      }
      await this.logAudit('system', 'backup', 'import', null, payload.exportedAt);
    });
  }
}
