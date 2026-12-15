import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import type { SqlDriver } from '../src/db/driver.ts';
import { WealthRepository } from '../src/db/repository.ts';
import { calculateFullPlan } from '../src/engine/index.ts';

function createNodeTestDriver(): SqlDriver {
  const db = new DatabaseSync(':memory:');
  return {
    async exec(sql: string) {
      db.exec(sql);
    },
    async run(sql: string, params: unknown[] = []) {
      db.prepare(sql).run(...(params as (string | number | null)[]));
    },
    async get<T = Record<string, unknown>>(sql: string, params: unknown[] = []) {
      return db.prepare(sql).get(...(params as (string | number | null)[])) as
        | T
        | undefined;
    },
    async all<T = Record<string, unknown>>(sql: string, params: unknown[] = []) {
      return db.prepare(sql).all(...(params as (string | number | null)[])) as T[];
    },
    async transaction(fn: () => Promise<void>) {
      db.exec('BEGIN');
      try {
        await fn();
        db.exec('COMMIT');
      } catch (err) {
        db.exec('ROLLBACK');
        throw err;
      }
    },
  };
}

test('SQLite repository seeds idempotently and calculates baseline plan', async () => {
  const repo = new WealthRepository(createNodeTestDriver());
  await repo.initAndSeed();
  await repo.initAndSeed(); // idempotent check

  const assumptions = await repo.getAssumptionsMap();
  assert.equal(assumptions.netMonthlySalary2027, 98006);
  assert.equal((await repo.getDebts()).length, 8);
  assert.equal((await repo.getActionItems()).length, 30);
  assert.equal((await repo.getInvestments()).length, 18);
  assert.equal((await repo.getPropertyChecks()).length, 6);

  const plan = calculateFullPlan(assumptions, await repo.getMonthlyOverrides());
  assert.equal(plan.monthlyRows.length, 72);
  assert.equal(plan.readiness.assetsProjectedDecBeforeRetire, 55345532);
});

test('SQLite repository persists mutations, audit logs, and backup/restore round-trip', async () => {
  const repo = new WealthRepository(createNodeTestDriver());
  await repo.initAndSeed();

  // Mutate assumption
  await repo.updateAssumption('netMonthlySalary2027', 105000);
  assert.equal((await repo.getAssumptionsMap()).netMonthlySalary2027, 105000);

  // Mutate monthly override
  await repo.upsertMonthlyOverride({
    monthKey: '2027-01',
    status: 'Done',
    actualSalary: 105000,
    actualLiquidBalance: 20000,
    notes: 'Actual Jan salary higher',
  });

  // Mutate debt & action item & property check
  await repo.updateDebtStatus('loan-3', 'Foreclosed', true);
  await repo.updateActionItem('act-2026-12-20', 'Done', 'Bought ₹2 Cr term');
  await repo.updatePropertyCheck('prop-btr', 'Verified', 'Confirmed purayidam');

  // Export JSON backup
  const backupJson = await repo.exportBackupJson();

  // Restore into a fresh DB
  const repo2 = new WealthRepository(createNodeTestDriver());
  await repo2.initAndSeed();
  await repo2.importBackupJson(backupJson);

  assert.equal((await repo2.getAssumptionsMap()).netMonthlySalary2027, 105000);
  const janOv = (await repo2.getMonthlyOverrides())['2027-01'];
  assert.equal(janOv.status, 'Done');
  assert.equal(janOv.actualLiquidBalance, 20000);
  const loan3 = (await repo2.getDebts()).find((d) => d.id === 'loan-3');
  assert.equal(loan3?.status, 'Foreclosed');
  assert.equal(loan3?.nocCollected, true);
  const termAct = (await repo2.getActionItems()).find((a) => a.id === 'act-2026-12-20');
  assert.equal(termAct?.status, 'Done');
  const btr = (await repo2.getPropertyChecks()).find((p) => p.id === 'prop-btr');
  assert.equal(btr?.status, 'Verified');

  // Reset assumptions to baseline
  await repo2.resetAssumptionsToBaseline();
  assert.equal((await repo2.getAssumptionsMap()).netMonthlySalary2027, 98006);
  assert.ok((await repo2.getAuditLogs()).length > 0);

  // Biometric setting persistence
  assert.equal(await repo.getSetting('biometric_lock_enabled', 'true'), 'true');
  await repo.setSetting('biometric_lock_enabled', 'false');
  assert.equal(await repo.getSetting('biometric_lock_enabled', 'true'), 'false');

  // Custom SIPs & bulk mid-way SIP override
  const csipId = await repo.addCustomSip({
    name: 'Nifty Next 50 Direct',
    goalBucket: 'retirement',
    monthlyAmount: 3000,
    startMonth: '2028-01',
    endMonth: null,
  });
  assert.equal((await repo.getCustomSips()).length, 1);
  await repo.toggleCustomSip(csipId, false);
  assert.equal((await repo.getCustomSips())[0].isActive, false);

  await repo.applySipOverridesFromMonth('2028-06', { actualSmallCapSip: 0 });
  const ovs = await repo.getMonthlyOverrides();
  assert.equal(ovs['2028-05']?.actualSmallCapSip, undefined);
  assert.equal(ovs['2028-06']?.actualSmallCapSip, 0);
  assert.equal(ovs['2032-12']?.actualSmallCapSip, 0);
});
