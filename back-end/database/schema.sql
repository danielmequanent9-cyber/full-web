CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name VARCHAR(100) NOT NULL,
  email VARCHAR(254) NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS users_email_lower_unique
  ON users (LOWER(email));

CREATE TABLE IF NOT EXISTS categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(60) NOT NULL,
  type VARCHAR(10) NOT NULL CHECK (type IN ('income', 'expense')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (id, type)
);

CREATE UNIQUE INDEX IF NOT EXISTS categories_default_name_unique
  ON categories (type, LOWER(name))
  WHERE owner_user_id IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS categories_user_name_unique
  ON categories (owner_user_id, type, LOWER(name))
  WHERE owner_user_id IS NOT NULL;

INSERT INTO categories (owner_user_id, name, type) VALUES
  (NULL, 'Food', 'expense'),
  (NULL, 'Transportation', 'expense'),
  (NULL, 'Education', 'expense'),
  (NULL, 'Healthcare', 'expense'),
  (NULL, 'Shopping', 'expense'),
  (NULL, 'Entertainment', 'expense'),
  (NULL, 'Housing', 'expense'),
  (NULL, 'Utilities', 'expense'),
  (NULL, 'Other', 'expense'),
  (NULL, 'Salary', 'income'),
  (NULL, 'Freelance', 'income'),
  (NULL, 'Investment', 'income'),
  (NULL, 'Gift', 'income'),
  (NULL, 'Other', 'income')
ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category_id UUID NOT NULL,
  type VARCHAR(10) NOT NULL CHECK (type IN ('income', 'expense')),
  description VARCHAR(500) NOT NULL,
  amount NUMERIC(14, 2) NOT NULL CHECK (amount > 0),
  transaction_date DATE NOT NULL,
  payment_method VARCHAR(30) NOT NULL CHECK (
    payment_method IN ('Cash', 'Card', 'Bank transfer', 'Mobile money')
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT transactions_category_type_fk
    FOREIGN KEY (category_id, type) REFERENCES categories(id, type) ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS transactions_user_date_idx
  ON transactions (user_id, transaction_date DESC);
CREATE INDEX IF NOT EXISTS transactions_user_type_date_idx
  ON transactions (user_id, type, transaction_date DESC);
CREATE INDEX IF NOT EXISTS transactions_user_category_idx
  ON transactions (user_id, category_id);

CREATE TABLE IF NOT EXISTS budgets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category_id UUID REFERENCES categories(id) ON DELETE RESTRICT,
  category_type VARCHAR(10) NOT NULL DEFAULT 'expense' CHECK (category_type = 'expense'),
  month_start DATE NOT NULL CHECK (EXTRACT(DAY FROM month_start) = 1),
  amount NUMERIC(14, 2) NOT NULL CHECK (amount > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT budgets_category_type_fk
    FOREIGN KEY (category_id, category_type) REFERENCES categories(id, type) ON DELETE RESTRICT
);

CREATE UNIQUE INDEX IF NOT EXISTS budgets_user_month_total_unique
  ON budgets (user_id, month_start)
  WHERE category_id IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS budgets_user_month_category_unique
  ON budgets (user_id, month_start, category_id)
  WHERE category_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS budgets_user_month_idx
  ON budgets (user_id, month_start);
