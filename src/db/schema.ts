export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS assumptions (
  key TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  category TEXT NOT NULL,
  value REAL NOT NULL,
  unit TEXT NOT NULL,
  data_type TEXT NOT NULL,
  is_key_lever INTEGER NOT NULL DEFAULT 0,
  note TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS debts (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT NOT NULL,
  monthly_emi REAL NOT NULL,
  interest_rate REAL,
  principal_balance REAL,
  start_month TEXT NOT NULL,
  end_month TEXT NOT NULL,
  foreclosure_month TEXT,
  foreclosure_amount REAL,
  status TEXT NOT NULL DEFAULT 'Active',
  noc_collected INTEGER NOT NULL DEFAULT 0,
  notes TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS monthly_entries (
  month_key TEXT PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'Pending',
  is_actual_locked INTEGER NOT NULL DEFAULT 0,
  actual_salary REAL,
  actual_household_chitty REAL,
  actual_emis REAL,
  actual_insurance_fund REAL,
  actual_emergency_topup REAL,
  actual_liquid_withdrawal REAL,
  actual_car_sip REAL,
  actual_house_sip REAL,
  actual_stp REAL,
  actual_house_liquid_topup REAL,
  actual_nifty_sip REAL,
  actual_smallcap_sip REAL,
  actual_gold_sip REAL,
  actual_liquid_bal REAL,
  actual_car_bal REAL,
  actual_hybrid_bal REAL,
  actual_house_liquid_bal REAL,
  actual_ret_mf_bal REAL,
  notes TEXT
);

CREATE TABLE IF NOT EXISTS action_items (
  id TEXT PRIMARY KEY,
  target_date TEXT NOT NULL,
  category TEXT NOT NULL,
  title TEXT NOT NULL,
  target_metric TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Pending',
  completion_date TEXT,
  remarks TEXT NOT NULL DEFAULT '',
  reminder_enabled INTEGER NOT NULL DEFAULT 1,
  is_custom INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS investments (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  role TEXT NOT NULL,
  when_window TEXT NOT NULL,
  how_much TEXT NOT NULL,
  yield_or_er TEXT NOT NULL,
  tax_rule TEXT NOT NULL,
  lock_in TEXT NOT NULL,
  main_risk TEXT NOT NULL,
  platform TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Pending',
  current_value REAL NOT NULL DEFAULT 0,
  invested_value REAL NOT NULL DEFAULT 0,
  notes TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS property_due_diligence (
  id TEXT PRIMARY KEY,
  check_name TEXT NOT NULL,
  description TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Pending',
  verified_date TEXT,
  notes TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS annual_reviews (
  id TEXT PRIMARY KEY,
  review_year INTEGER NOT NULL,
  review_date TEXT NOT NULL,
  actual_net_worth REAL NOT NULL,
  checkpoint_status TEXT NOT NULL,
  ltcg_harvested REAL NOT NULL DEFAULT 0,
  notes TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  timestamp TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  field TEXT NOT NULL,
  old_value TEXT,
  new_value TEXT
);

CREATE TABLE IF NOT EXISTS app_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS custom_sips (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  goal_bucket TEXT NOT NULL,
  monthly_amount REAL NOT NULL,
  start_month TEXT NOT NULL,
  end_month TEXT,
  is_active INTEGER NOT NULL DEFAULT 1
);
`;
