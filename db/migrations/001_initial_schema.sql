-- GALAXY INSURANCE PostgreSQL Relational Schema
-- Migration: 001_initial_schema.sql

CREATE TABLE IF NOT EXISTS schema_migrations (
  id SERIAL PRIMARY KEY,
  filename VARCHAR(255) NOT NULL UNIQUE,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 1. Users (Customers & Admins)
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);

-- 2. Customer Profiles
CREATE TABLE IF NOT EXISTS customer_profiles (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  full_name VARCHAR(200) NOT NULL,
  phone VARCHAR(30) NOT NULL DEFAULT '',
  alternate_phone VARCHAR(30) NOT NULL DEFAULT '',
  date_of_birth DATE,
  address TEXT NOT NULL DEFAULT '',
  city VARCHAR(150) NOT NULL DEFAULT '',
  district VARCHAR(150) NOT NULL DEFAULT '',
  state VARCHAR(150) NOT NULL DEFAULT '',
  pincode VARCHAR(20) NOT NULL DEFAULT '',
  preferred_contact_mode VARCHAR(30) NOT NULL DEFAULT 'phone',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Admin Users
CREATE TABLE IF NOT EXISTS admin_users (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  admin_code VARCHAR(50) NOT NULL UNIQUE,
  full_name VARCHAR(200) NOT NULL,
  department VARCHAR(120) NOT NULL DEFAULT 'Operations',
  designation VARCHAR(120) NOT NULL DEFAULT 'Administrator',
  permissions JSONB NOT NULL DEFAULT '["all"]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. States (Canonical hierarchy for dependent dropdowns)
CREATE TABLE IF NOT EXISTS states (
  id SERIAL PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  normalized_name VARCHAR(150) NOT NULL UNIQUE,
  hospital_count INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_states_name ON states(LOWER(name));

-- 5. Districts
CREATE TABLE IF NOT EXISTS districts (
  id SERIAL PRIMARY KEY,
  state_id INTEGER NOT NULL REFERENCES states(id) ON DELETE CASCADE,
  name VARCHAR(150) NOT NULL,
  normalized_name VARCHAR(150) NOT NULL,
  hospital_count INTEGER NOT NULL DEFAULT 0,
  UNIQUE(state_id, normalized_name)
);

CREATE INDEX IF NOT EXISTS idx_districts_state_id ON districts(state_id);
CREATE INDEX IF NOT EXISTS idx_districts_name ON districts(LOWER(name));

-- 6. Cities / Places
CREATE TABLE IF NOT EXISTS cities (
  id SERIAL PRIMARY KEY,
  state_id INTEGER NOT NULL REFERENCES states(id) ON DELETE CASCADE,
  district_id INTEGER NOT NULL REFERENCES districts(id) ON DELETE CASCADE,
  name VARCHAR(150) NOT NULL,
  normalized_name VARCHAR(150) NOT NULL,
  hospital_count INTEGER NOT NULL DEFAULT 0,
  UNIQUE(district_id, normalized_name)
);

CREATE INDEX IF NOT EXISTS idx_cities_district_id ON cities(district_id);
CREATE INDEX IF NOT EXISTS idx_cities_state_id ON cities(state_id);
CREATE INDEX IF NOT EXISTS idx_cities_name ON cities(LOWER(name));

-- 7. Hospitals (Preserves every branch from Excel workbook & approved submissions)
CREATE TABLE IF NOT EXISTS hospitals (
  id SERIAL PRIMARY KEY,
  s_no INTEGER,
  provider_code VARCHAR(64) NOT NULL UNIQUE,
  hospital_name VARCHAR(500) NOT NULL,
  address TEXT NOT NULL DEFAULT '',
  city VARCHAR(150) NOT NULL,
  pincode VARCHAR(32) NOT NULL DEFAULT '',
  district VARCHAR(150) NOT NULL,
  state VARCHAR(150) NOT NULL,
  raw_city VARCHAR(200) NOT NULL DEFAULT '',
  raw_district VARCHAR(200) NOT NULL DEFAULT '',
  raw_state VARCHAR(200) NOT NULL DEFAULT '',
  state_id INTEGER REFERENCES states(id) ON DELETE SET NULL,
  district_id INTEGER REFERENCES districts(id) ON DELETE SET NULL,
  city_id INTEGER REFERENCES cities(id) ON DELETE SET NULL,
  source VARCHAR(50) NOT NULL DEFAULT 'excel_import',
  submission_id INTEGER,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_hospitals_name_lower ON hospitals(LOWER(hospital_name));
CREATE INDEX IF NOT EXISTS idx_hospitals_provider_code_lower ON hospitals(LOWER(provider_code));
CREATE INDEX IF NOT EXISTS idx_hospitals_state_id ON hospitals(state_id);
CREATE INDEX IF NOT EXISTS idx_hospitals_district_id ON hospitals(district_id);
CREATE INDEX IF NOT EXISTS idx_hospitals_city_id ON hospitals(city_id);
CREATE INDEX IF NOT EXISTS idx_hospitals_pincode ON hospitals(pincode);
CREATE INDEX IF NOT EXISTS idx_hospitals_state_lower ON hospitals(LOWER(state));
CREATE INDEX IF NOT EXISTS idx_hospitals_district_lower ON hospitals(LOWER(district));
CREATE INDEX IF NOT EXISTS idx_hospitals_city_lower ON hospitals(LOWER(city));
CREATE INDEX IF NOT EXISTS idx_hospitals_active_hierarchy ON hospitals(is_active, state_id, district_id, city_id);

-- 8. Hospital Submissions (Pending / Verified / Rejected customer submissions)
CREATE TABLE IF NOT EXISTS hospital_submissions (
  id SERIAL PRIMARY KEY,
  submitted_by_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  hospital_name VARCHAR(500) NOT NULL,
  state VARCHAR(150) NOT NULL,
  district VARCHAR(150) NOT NULL,
  city VARCHAR(150) NOT NULL,
  address TEXT NOT NULL DEFAULT '',
  pincode VARCHAR(32) NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  duplicate_warning TEXT NOT NULL DEFAULT '',
  reviewed_by_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  review_notes TEXT NOT NULL DEFAULT '',
  published_hospital_id INTEGER REFERENCES hospitals(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reviewed_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_hospital_submissions_status ON hospital_submissions(status);
CREATE INDEX IF NOT EXISTS idx_hospital_submissions_user ON hospital_submissions(submitted_by_user_id);

-- 9. Insurance Providers (Extensible: LIC, Oriental Insurance, Future Providers)
CREATE TABLE IF NOT EXISTS insurance_providers (
  id SERIAL PRIMARY KEY,
  slug VARCHAR(120) NOT NULL UNIQUE,
  name VARCHAR(255) NOT NULL,
  short_name VARCHAR(80) NOT NULL,
  category VARCHAR(80) NOT NULL,
  tagline VARCHAR(300) NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  website_url VARCHAR(300) NOT NULL DEFAULT '',
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 100,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. Insurance Services (Specific assistance offerings under each provider)
CREATE TABLE IF NOT EXISTS insurance_services (
  id SERIAL PRIMARY KEY,
  provider_id INTEGER NOT NULL REFERENCES insurance_providers(id) ON DELETE CASCADE,
  slug VARCHAR(150) NOT NULL UNIQUE,
  title VARCHAR(255) NOT NULL,
  category VARCHAR(100) NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  assistance_points JSONB NOT NULL DEFAULT '[]'::jsonb,
  disclaimer TEXT NOT NULL DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 100,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_insurance_services_provider ON insurance_services(provider_id);

-- 11. LIC Plans (Admin-editable parameters, bonus rates, GST, rules)
CREATE TABLE IF NOT EXISTS lic_plans (
  id SERIAL PRIMARY KEY,
  plan_number VARCHAR(20) NOT NULL UNIQUE,
  legacy_plan_number VARCHAR(20) NOT NULL DEFAULT '',
  uin VARCHAR(50) NOT NULL DEFAULT '',
  name VARCHAR(200) NOT NULL,
  category VARCHAR(80) NOT NULL,
  tagline VARCHAR(300) NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  min_age INTEGER NOT NULL,
  max_age INTEGER NOT NULL,
  max_maturity_age INTEGER NOT NULL,
  min_term INTEGER NOT NULL,
  max_term INTEGER NOT NULL,
  term_options JSONB NOT NULL DEFAULT '[]'::jsonb,
  ppt_rule JSONB NOT NULL,
  min_sum_assured INTEGER NOT NULL,
  sum_assured_step INTEGER NOT NULL DEFAULT 5000,
  bonus_rate_per_1000 NUMERIC(10, 2) NOT NULL DEFAULT 0,
  bonus_slabs JSONB NOT NULL DEFAULT '[]'::jsonb,
  fab_rate_per_1000 NUMERIC(10, 2) NOT NULL DEFAULT 0,
  guaranteed_addition_per_1000 NUMERIC(10, 2) NOT NULL DEFAULT 0,
  survival_benefit_rules JSONB NOT NULL DEFAULT '{}'::jsonb,
  hsa_rebates JSONB NOT NULL DEFAULT '[]'::jsonb,
  mode_rebates JSONB NOT NULL DEFAULT '{"yearly": 0.02, "half_yearly": 0.01, "quarterly": 0, "monthly": 0}'::jsonb,
  gst_first_year_pct NUMERIC(5, 2) NOT NULL DEFAULT 0,
  gst_renewal_pct NUMERIC(5, 2) NOT NULL DEFAULT 0,
  gst_note TEXT NOT NULL DEFAULT '',
  riders_supported JSONB NOT NULL DEFAULT '[]'::jsonb,
  monthly_available BOOLEAN NOT NULL DEFAULT TRUE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. LIC Verified Tabular Premium Rates (per Rs 1,000 Basic Sum Assured)
CREATE TABLE IF NOT EXISTS lic_premium_rates (
  id SERIAL PRIMARY KEY,
  plan_id INTEGER NOT NULL REFERENCES lic_plans(id) ON DELETE CASCADE,
  age INTEGER NOT NULL,
  policy_term INTEGER NOT NULL,
  ppt INTEGER NOT NULL,
  rate_per_1000 NUMERIC(10, 2) NOT NULL,
  source_note VARCHAR(255) NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(plan_id, age, policy_term, ppt)
);

CREATE INDEX IF NOT EXISTS idx_lic_premium_rates_lookup ON lic_premium_rates(plan_id, age, policy_term, ppt);

-- 13. Insurance Enquiries
CREATE TABLE IF NOT EXISTS insurance_enquiries (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  service_id INTEGER REFERENCES insurance_services(id) ON DELETE SET NULL,
  provider_name VARCHAR(150) NOT NULL DEFAULT 'Galaxy Insurance',
  service_name VARCHAR(200) NOT NULL DEFAULT 'General Enquiry',
  customer_name VARCHAR(200) NOT NULL,
  phone VARCHAR(30) NOT NULL,
  email VARCHAR(255) NOT NULL,
  city VARCHAR(150) NOT NULL DEFAULT '',
  subject VARCHAR(300) NOT NULL DEFAULT '',
  message TEXT NOT NULL,
  calculator_snapshot JSONB,
  status VARCHAR(30) NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'in_review', 'contacted', 'quoted', 'closed')),
  assigned_admin_notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_enquiries_user_id ON insurance_enquiries(user_id);
CREATE INDEX IF NOT EXISTS idx_enquiries_status ON insurance_enquiries(status);

-- 14. Enquiry Status History
CREATE TABLE IF NOT EXISTS enquiry_status_history (
  id SERIAL PRIMARY KEY,
  enquiry_id INTEGER NOT NULL REFERENCES insurance_enquiries(id) ON DELETE CASCADE,
  old_status VARCHAR(30),
  new_status VARCHAR(30) NOT NULL,
  changed_by_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  remarks TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_enquiry_history_enquiry ON enquiry_status_history(enquiry_id);

-- 15. Audit Logs (Administrative changes & security trail)
CREATE TABLE IF NOT EXISTS audit_logs (
  id SERIAL PRIMARY KEY,
  actor_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  actor_role VARCHAR(30) NOT NULL DEFAULT 'system',
  action VARCHAR(120) NOT NULL,
  entity_type VARCHAR(80) NOT NULL,
  entity_id VARCHAR(80) NOT NULL DEFAULT '',
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  ip_address VARCHAR(64) NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON audit_logs(entity_type, entity_id);

-- 16. Saved Quotations (Calculator quotation history & shareable quote numbers)
CREATE TABLE IF NOT EXISTS saved_quotations (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  plan_id INTEGER NOT NULL REFERENCES lic_plans(id) ON DELETE CASCADE,
  quote_number VARCHAR(64) NOT NULL UNIQUE,
  input_payload JSONB NOT NULL,
  result_payload JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
