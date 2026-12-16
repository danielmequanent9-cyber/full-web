import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDownLeft, ArrowRight, ArrowUpRight, BadgeDollarSign, Bell,
  CalendarDays, Check, ChevronDown, CircleHelp, DollarSign, Eye, EyeOff, Filter, LayoutDashboard,
  LogOut, Menu, Moon, Plus, Search, Settings as SettingsIcon, ShieldCheck, SlidersHorizontal,
  Sparkles, Sun, Tag, Trash2, Wallet, X, Pencil, Receipt,
} from "lucide-react";
import { Navigate, NavLink, Outlet, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { loadAppState, saveAppState } from "./storage.js";
import { categoryKeys, createTranslator, expenseCategories, incomeCategories } from "./translations.js";

const AppContext = createContext(null);
const useApp = () => useContext(AppContext);

function formatCurrency(value, currency) {
  try {
    return new Intl.NumberFormat("en-ET", { style: "currency", currency, maximumFractionDigits: 2 }).format(Number(value) || 0);
  } catch {
    return `${currency} ${(Number(value) || 0).toFixed(2)}`;
  }
}

function formatDate(value, language, options = { day: "numeric", month: "short", year: "numeric" }) {
  if (!value) return "—";
  const date = new Date(`${value}T12:00:00`);
  return new Intl.DateTimeFormat(language === "am" ? "am-ET" : "en-ET", options).format(date);
}

function App() {
  const [state, setState] = useState(loadAppState);
  const [toast, setToast] = useState("");
  const toastTimer = useRef(null);
  const t = useMemo(() => createTranslator(state.settings.language), [state.settings.language]);
  const notify = (message) => {
    setToast(message);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(""), 3000);
  };

  useEffect(() => {
    saveAppState(state);
  }, [state]);

  useEffect(() => {
    document.documentElement.dataset.theme = state.settings.theme;
    document.documentElement.lang = state.settings.language;
  }, [state.settings.theme, state.settings.language]);

  const contextValue = { state, setState, t, notify };
  return (
    <AppContext.Provider value={contextValue}>
      <Routes>
        <Route path="/login" element={state.authenticated ? <Navigate to="/dashboard" replace /> : <AuthPage mode="login" />} />
        <Route path="/register" element={state.authenticated ? <Navigate to="/dashboard" replace /> : <AuthPage mode="register" />} />
        <Route path="/forgot-password" element={state.authenticated ? <Navigate to="/dashboard" replace /> : <AuthPage mode="forgot" />} />
        <Route element={state.authenticated ? <Shell /> : <Navigate to="/login" replace />}>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/transactions" element={<TransactionsPage />} />
          <Route path="/budgets" element={<BudgetsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Route>
        <Route path="*" element={<Navigate to={state.authenticated ? "/dashboard" : "/login"} replace />} />
      </Routes>
      {toast && <div className="toast" role="status"><Check size={17} />{toast}</div>}
    </AppContext.Provider>
  );
}

function AuthPage({ mode }) {
  const { state, setState, t, notify } = useApp();
  const navigate = useNavigate();
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  const submit = (event) => {
    event.preventDefault();
    setError("");
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") || "").trim();
    const password = String(form.get("password") || "");
    if (mode === "forgot") {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError(t("loginError"));
      setSent(true);
      return;
    }
    if (mode === "register") {
      const name = String(form.get("name") || "").trim();
      const confirm = String(form.get("confirmPassword") || "");
      if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError(t("requiredFields"));
      if (password.length < 8) return setError(t("passwordShort"));
      if (password !== confirm) return setError(t("passwordMismatch"));
      setState((current) => ({ ...current, user: { name, email }, authenticated: true }));
      notify(t("registered"));
      navigate("/dashboard");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 1) return setError(t("loginError"));
    setState((current) => ({
      ...current,
      user: current.user?.email === email ? current.user : { name: email.split("@")[0], email },
      authenticated: true,
    }));
    notify(t("welcomeToast"));
    navigate("/dashboard");
  };

  const tryDemo = () => {
    setState((current) => ({ ...current, user: { name: "Demo User", email: "hello@daybook.app" }, authenticated: true }));
    notify(t("welcomeToast"));
    navigate("/dashboard");
  };

  const title = mode === "register" ? t("createYourAccount") : mode === "forgot" ? t("forgotPassword") : t("welcomeBack");
  const subtitle = mode === "register" ? t("registerSubtitle") : mode === "forgot" ? t("forgotSubtitle") : t("signInSubtitle");

  return (
    <main className="auth-page">
      <section className="auth-main">
        <div className="auth-topline">
          <label className="language-quick"><span className="sr-only">{t("language")}</span>
            <select value={state.settings.language} onChange={(event) => setState((current) => ({ ...current, settings: { ...current.settings, language: event.target.value } }))}>
              <option value="en">English</option><option value="am">አማርኛ</option>
            </select>
          </label>
        </div>
        <div className="auth-form-wrap">
          <h2>{title}</h2><p className="auth-subtitle">{subtitle}</p>
          {mode === "forgot" && sent ? (
            <div className="success-panel"><span className="success-icon"><Check size={19} /></span><p>{t("resetSent")}</p><NavLink to="/login">{t("backToLogin")}</NavLink></div>
          ) : (
            <form onSubmit={submit} className="form-stack">
              {mode === "register" && <FormField label={t("fullName")} name="name" placeholder={t("namePlaceholder")} autoComplete="name" required />}
              <FormField label={t("email")} name="email" type="email" placeholder={t("emailPlaceholder")} autoComplete="email" required />
              {mode !== "forgot" && <div className="field">
                <label htmlFor="password">{t("password")}</label>
                <div className="password-field"><input id="password" name="password" type={passwordVisible ? "text" : "password"} autoComplete={mode === "register" ? "new-password" : "current-password"} minLength={mode === "register" ? 8 : undefined} required /><button type="button" className="icon-button" aria-label={passwordVisible ? t("close") : t("view")} onClick={() => setPasswordVisible((visible) => !visible)}>{passwordVisible ? <EyeOff size={17} /> : <Eye size={17} />}</button></div>
                {mode === "register" && <small className="field-hint">{t("passwordHint")}</small>}
              </div>}
              {mode === "register" && <FormField label={t("confirmPassword")} name="confirmPassword" type={passwordVisible ? "text" : "password"} autoComplete="new-password" required />}
              {mode === "login" && <div className="forgot-row"><span /> <NavLink to="/forgot-password">{t("forgotPassword")}</NavLink></div>}
              {error && <p className="form-error" role="alert">{error}</p>}
              <button type="submit" className="button button-primary button-wide">{mode === "register" ? t("createAccount") : mode === "forgot" ? t("sendResetLink") : t("signIn")}<ArrowRight size={17} /></button>
            </form>
          )}
          {mode === "login" && <>
            <div className="auth-divider"><span>{t("or")}</span></div>
            <button type="button" className="button button-secondary button-wide" onClick={tryDemo}><Sparkles size={17} />{t("demoLogin")}</button>
          </>}
          {mode !== "forgot" && <p className="auth-switch">{mode === "register" ? t("haveAccount") : t("noAccount")} <NavLink to={mode === "register" ? "/login" : "/register"}>{mode === "register" ? t("signIn") : t("createAccount")}</NavLink></p>}
          {mode === "forgot" && !sent && <p className="auth-switch"><NavLink to="/login">{t("backToLogin")}</NavLink></p>}
        </div>
        <div className="auth-bottom"><span>© {new Date().getFullYear()}</span><span><CircleHelp size={15} /> {t("tagline")}</span></div>
      </section>
    </main>
  );
}

function FormField({ label, name, type = "text", placeholder = "", required = false, autoComplete }) {
  return <div className="field"><label htmlFor={name}>{label}</label><input id={name} name={name} type={type} placeholder={placeholder} required={required} autoComplete={autoComplete} /></div>;
}

const navItems = [
  { path: "/dashboard", key: "dashboard", icon: LayoutDashboard },
  { path: "/transactions", key: "transactions", icon: Receipt },
  { path: "/budgets", key: "budgets", icon: BadgeDollarSign },
];

function Shell() {
  const { state, setState, t, notify } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const titleKey = location.pathname.split("/")[1] || "dashboard";

  useEffect(() => setMobileOpen(false), [location.pathname]);

  const logout = () => {
    setState((current) => ({ ...current, authenticated: false }));
    notify(t("signOutConfirm"));
    navigate("/login");
  };

  return (
    <div className="app-shell">
      {mobileOpen && <button className="mobile-backdrop" aria-label={t("close")} onClick={() => setMobileOpen(false)} />}
      <aside className={`sidebar ${mobileOpen ? "sidebar-open" : ""}`}>
        <div className="sidebar-brand"><span className="brand-mark"><Wallet size={22} /></span><span>{t("appName")}<small>{t("tagline")}</small></span><button className="mobile-close icon-button" onClick={() => setMobileOpen(false)} aria-label={t("close")}><X size={19} /></button></div>
        <div className="nav-caption">{t("overview")}</div>
        <nav className="side-nav">
          {navItems.map(({ path, key, icon: Icon }) => <NavLink key={path} to={path} className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}><Icon size={19} strokeWidth={1.8} /><span>{t(key)}</span></NavLink>)}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-tip"><span className="tip-icon"><Sparkles size={16} /></span><strong>{t("moneySaved")}</strong><p>{t("tagline")}</p></div>
          <NavLink to="/settings" className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}><SettingsIcon size={19} /><span>{t("settings")}</span></NavLink>
          <div className="sidebar-user">
            <span className="avatar">{(state.user?.name || "U").slice(0, 1).toUpperCase()}</span>
            <span className="user-copy"><strong>{state.user?.name || "Demo User"}</strong><small>{state.user?.email}</small></span>
            <button className="icon-button logout-button" title={t("signOut")} aria-label={t("signOut")} onClick={logout}><LogOut size={17} /></button>
          </div>
        </div>
      </aside>
      <main className="main-area">
        <header className="topbar">
          <button className="mobile-menu icon-button" aria-label={t("menu")} onClick={() => setMobileOpen(true)}><Menu size={21} /></button>
          <div className="topbar-title"><h1>{t(titleKey)}</h1><p>{titleKey === "dashboard" ? t("overviewText") : t(`${titleKey}Description`)}</p></div>
          <div className="topbar-actions">
            <span className="today-pill"><CalendarDays size={15} />{formatDate(new Date().toISOString().slice(0, 10), state.settings.language, { weekday: "short", day: "numeric", month: "short" })}</span>
            <button className="icon-button notification-button" aria-label={t("notifications")} title={t("notifications")} onClick={() => notify(t("noNotifications"))}><Bell size={18} /></button>
            <button className="top-avatar" aria-label={t("settings")} onClick={() => navigate("/settings")}>{(state.user?.name || "U").slice(0, 1).toUpperCase()}</button>
          </div>
        </header>
        <div className="page-content"><Outlet /></div>
      </main>
    </div>
  );
}

function Panel({ title, action, children, className = "" }) {
  return <section className={`panel ${className}`}><div className="panel-heading"><h2>{title}</h2>{action}</div>{children}</section>;
}

function StatCard({ title, amount, icon: Icon, tone, footnote }) {
  return <article className={`stat-card ${tone}`}><div className="stat-top"><span>{title}</span><span className="stat-icon"><Icon size={18} /></span></div><strong>{amount}</strong><div className="stat-foot">{footnote}</div></article>;
}

function Dashboard() {
  const { state, setState, t, notify } = useApp();
  const [modal, setModal] = useState(false);
  const currency = state.settings.currency;
  const now = new Date();
  const monthlyTransactions = state.transactions.filter((item) => {
    const date = new Date(`${item.date}T12:00:00`);
    return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
  });
  const sum = (items, type) => items.filter((item) => item.type === type).reduce((total, item) => total + Number(item.amount), 0);
  const income = sum(state.transactions, "income");
  const expenses = sum(state.transactions, "expense");
  const monthExpenses = sum(monthlyTransactions, "expense");

  const addTransaction = (values) => {
    setState((current) => ({ ...current, transactions: [{ ...values, id: `DB-${Date.now()}` }, ...current.transactions] }));
    setModal(false);
    notify(t("transactionSaved"));
  };

  return <div className="page-stack">
    <section className="welcome-row">
      <div><h2>{t("welcome")}, {state.user?.name?.split(" ")[0] || "there"} <span className="wave">✦</span></h2><p>{t("overviewText")}</p></div>
      <div className="welcome-actions"><button className="button button-primary" onClick={() => setModal(true)}><Plus size={18} />{t("addTransaction")}</button></div>
    </section>
    <div className="stats-grid">
      <StatCard title={t("totalBalance")} amount={formatCurrency(income - expenses, currency)} icon={Wallet} tone="stat-blue" footnote={t("allTime")} />
      <StatCard title={t("totalIncome")} amount={formatCurrency(income, currency)} icon={ArrowDownLeft} tone="stat-green" footnote={t("allTime")} />
      <StatCard title={t("totalExpenses")} amount={formatCurrency(expenses, currency)} icon={ArrowUpRight} tone="stat-coral" footnote={t("allTime")} />
      <StatCard title={t("monthlyExpenses")} amount={formatCurrency(monthExpenses, currency)} icon={CalendarDays} tone="stat-violet" footnote={t("thisMonth")} />
    </div>
    {modal && <TransactionModal onClose={() => setModal(false)} onSave={addTransaction} />}
  </div>;
}

function EmptyState({ text }) {
  return <div className="empty-state"><span><Receipt size={22} /></span><p>{text}</p></div>;
}

function TransactionsPage() {
  const { state, setState, t, notify } = useApp();
  const [query, setQuery] = useState("");
  const [type, setType] = useState("all");
  const [category, setCategory] = useState("all");
  const [sort, setSort] = useState("newest");
  const [modal, setModal] = useState(null);
  const [viewing, setViewing] = useState(null);
  const categories = [...new Set(state.transactions.map((item) => item.category))];

  const filtered = useMemo(() => state.transactions.filter((item) => {
    const searchText = `${item.description} ${item.category} ${item.id}`.toLowerCase();
    return searchText.includes(query.toLowerCase()) && (type === "all" || item.type === type) && (category === "all" || item.category === category);
  }).sort((a, b) => sort === "newest" ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date)), [state.transactions, query, type, category, sort]);

  const save = (values) => {
    setState((current) => ({ ...current, transactions: modal?.id ? current.transactions.map((item) => item.id === modal.id ? { ...values, id: item.id } : item) : [{ ...values, id: `DB-${Date.now()}` }, ...current.transactions] }));
    setModal(null);
    notify(t("transactionSaved"));
  };
  const remove = (item) => {
    if (!window.confirm(t("deleteConfirm"))) return;
    setState((current) => ({ ...current, transactions: current.transactions.filter((entry) => entry.id !== item.id) }));
    notify(t("transactionDeleted"));
  };

  return <div className="page-stack">
    <div className="page-heading-row"><div><h2>{t("transactions")}</h2><p>{t("transactionsDescription")}</p></div><button className="button button-primary" onClick={() => setModal({})}><Plus size={18} />{t("addTransaction")}</button></div>
    <section className="panel table-panel">
      <div className="table-toolbar">
        <label className="search-control"><Search size={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("searchTransactions")} aria-label={t("searchTransactions")} /></label>
        <div className="filters">
          <label className="select-control"><Filter size={15} /><select aria-label={t("filterBy")} value={type} onChange={(event) => setType(event.target.value)}><option value="all">{t("allTypes")}</option><option value="income">{t("income")}</option><option value="expense">{t("expense")}</option></select><ChevronDown size={14} /></label>
          <label className="select-control"><Tag size={15} /><select aria-label={t("category")} value={category} onChange={(event) => setCategory(event.target.value)}><option value="all">{t("allCategories")}</option>{categories.map((item) => <option key={item} value={item}>{t(categoryKeys[item] || "other")}</option>)}</select><ChevronDown size={14} /></label>
          <label className="select-control"><SlidersHorizontal size={15} /><select aria-label={t("sortBy")} value={sort} onChange={(event) => setSort(event.target.value)}><option value="newest">{t("newestFirst")}</option><option value="oldest">{t("oldestFirst")}</option></select><ChevronDown size={14} /></label>
        </div>
      </div>
      <div className="table-header"><span>{t("description")}</span><span>{t("category")}</span><span>{t("type")}</span><span>{t("amount")}</span><span>{t("date")}</span><span className="payment-col">{t("paymentMethod")}</span><span>{t("actions")}</span></div>
      {filtered.length ? <div className="table-body">{filtered.map((item) => <div className="table-row" key={item.id}>
        <div className="table-description"><span className={`mini-type ${item.type}`}>{item.type === "income" ? <ArrowDownLeft size={15} /> : <ArrowUpRight size={15} />}</span><span><strong>{item.description || t("noDescription")}</strong><small>{item.id}</small><small className="table-mobile-details">{t(categoryKeys[item.category] || "other")} · {formatDate(item.date, state.settings.language, { day: "numeric", month: "short" })} · {t({ Cash: "cash", Card: "card", "Bank transfer": "bankTransfer", "Mobile money": "mobileMoney" }[item.method] || "other")}</small></span></div>
        <span className="table-category">{t(categoryKeys[item.category] || "other")}</span>
        <span><i className={`type-badge ${item.type}`}>{t(item.type)}</i></span>
        <strong className={`table-amount ${item.type}`}>{item.type === "income" ? "+" : "−"}{formatCurrency(item.amount, state.settings.currency)}</strong>
        <span className="table-date">{formatDate(item.date, state.settings.language, { day: "numeric", month: "short", year: "numeric" })}</span>
        <span className="payment-col">{t({ Cash: "cash", Card: "card", "Bank transfer": "bankTransfer", "Mobile money": "mobileMoney" }[item.method] || "other")}</span>
        <div className="row-actions"><button className="icon-button" title={t("view")} aria-label={`${t("view")} ${item.id}`} onClick={() => setViewing(item)}><Eye size={16} /></button><button className="icon-button" title={t("edit")} aria-label={`${t("edit")} ${item.id}`} onClick={() => setModal(item)}><Pencil size={16} /></button><button className="icon-button danger-button" title={t("delete")} aria-label={`${t("delete")} ${item.id}`} onClick={() => remove(item)}><Trash2 size={16} /></button></div>
      </div>)}</div> : <EmptyState text={t("noTransactions")} />}
      <div className="table-footer"><span>{filtered.length} {t("transactionCount").toLowerCase()}</span></div>
    </section>
    {modal && <TransactionModal transaction={modal.id ? modal : null} onClose={() => setModal(null)} onSave={save} />}
    {viewing && <TransactionModal transaction={viewing} readOnly onClose={() => setViewing(null)} />}
  </div>;
}

function Modal({ title, onClose, children, wide = false }) {
  const { t } = useApp();
  useEffect(() => {
    const onKeyDown = (event) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section className={`modal ${wide ? "modal-wide" : ""}`} role="dialog" aria-modal="true" aria-label={title}>
      <div className="modal-heading"><h2>{title}</h2><button className="icon-button" onClick={onClose} aria-label={t("close")}><X size={19} /></button></div>{children}
    </section>
  </div>;
}

function TransactionModal({ transaction, readOnly = false, onClose, onSave }) {
  const { state, t } = useApp();
  const [error, setError] = useState("");
  const [txType, setTxType] = useState(transaction?.type || "expense");
  const categories = txType === "income" ? incomeCategories : expenseCategories;
  const submit = (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const amount = Number(form.get("amount"));
    if (!amount || amount <= 0) return setError(t("invalidAmount"));
    const description = String(form.get("description") || "").trim();
    const date = String(form.get("date") || "");
    if (!description || !date) return setError(t("requiredFields"));
    onSave?.({ description, amount, date, type: txType, category: String(form.get("category")), method: String(form.get("method")) });
  };
  return <Modal title={readOnly ? t("transactionDetails") : transaction ? t("editTransaction") : t("addTransaction")} onClose={onClose} wide>
    {readOnly ? <div className="detail-list">
      <div><span>{t("transactionId")}</span><strong>{transaction.id}</strong></div><div><span>{t("description")}</span><strong>{transaction.description || t("noDescription")}</strong></div><div><span>{t("category")}</span><strong>{t(categoryKeys[transaction.category] || "other")}</strong></div><div><span>{t("type")}</span><strong>{t(transaction.type)}</strong></div><div><span>{t("amount")}</span><strong>{formatCurrency(transaction.amount, state.settings.currency)}</strong></div><div><span>{t("date")}</span><strong>{formatDate(transaction.date, state.settings.language)}</strong></div><div><span>{t("paymentMethod")}</span><strong>{t({ Cash: "cash", Card: "card", "Bank transfer": "bankTransfer", "Mobile money": "mobileMoney" }[transaction.method] || "other")}</strong></div>
      <button type="button" className="button button-primary button-wide" onClick={onClose}>{t("close")}</button>
    </div> : <form className="form-stack modal-form" onSubmit={submit}>
      <div className="form-grid">
        <div className="field"><label htmlFor="tx-type">{t("type")}</label><select id="tx-type" value={txType} onChange={(event) => setTxType(event.target.value)}><option value="expense">{t("expense")}</option><option value="income">{t("income")}</option></select></div>
        <div className="field"><label htmlFor="tx-category">{t("category")}</label><select id="tx-category" name="category" defaultValue={categories.includes(transaction?.category) ? transaction.category : categories[0]}>{categories.map((item) => <option value={item} key={item}>{t(categoryKeys[item] || "other")}</option>)}</select></div>
        <div className="field form-span"><label htmlFor="tx-description">{t("description")}</label><input id="tx-description" name="description" placeholder={t("descriptionPlaceholder")} defaultValue={transaction?.description || ""} required /></div>
        <div className="field"><label htmlFor="tx-amount">{t("amount")}</label><div className="amount-input"><span>{state.settings.currency}</span><input id="tx-amount" name="amount" type="number" min="0.01" step="0.01" placeholder={t("amountPlaceholder")} defaultValue={transaction?.amount || ""} required /></div></div>
        <div className="field"><label htmlFor="tx-date">{t("date")}</label><input id="tx-date" name="date" type="date" defaultValue={transaction?.date || new Date().toISOString().slice(0, 10)} required /></div>
        <div className="field form-span"><label htmlFor="tx-method">{t("paymentMethod")}</label><select id="tx-method" name="method" defaultValue={transaction?.method || "Cash"}><option value="Cash">{t("cash")}</option><option value="Card">{t("card")}</option><option value="Bank transfer">{t("bankTransfer")}</option><option value="Mobile money">{t("mobileMoney")}</option></select></div>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="modal-actions"><button type="button" className="button button-secondary" onClick={onClose}>{t("cancel")}</button><button type="submit" className="button button-primary"><Check size={17} />{t("saveTransaction")}</button></div>
    </form>}
  </Modal>;
}

function BudgetsPage() {
  const { state, setState, t, notify } = useApp();
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");
  const today = new Date();
  const spentByCategory = useMemo(() => state.transactions.filter((item) => {
    const date = new Date(`${item.date}T12:00:00`);
    return item.type === "expense" && date.getMonth() === today.getMonth() && date.getFullYear() === today.getFullYear();
  }).reduce((result, item) => {
    result[item.category] = (result[item.category] || 0) + Number(item.amount);
    return result;
  }, {}), [state.transactions]);

  const save = (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const amount = Number(form.get("amount"));
    if (!amount || amount <= 0) return setError(t("invalidAmount"));
    const category = String(form.get("category"));
    setState((current) => ({ ...current, budgets: current.budgets.some((budget) => budget.id === editing?.id)
      ? current.budgets.map((budget) => budget.id === editing.id ? { ...budget, amount } : budget)
      : [...current.budgets, { id: `budget-${Date.now()}`, category, amount }] }));
    setEditing(null); setError(""); notify(t("budgetSaved"));
  };
  const remove = (budget) => {
    if (!window.confirm(t("budgetDeleteConfirm"))) return;
    setState((current) => ({ ...current, budgets: current.budgets.filter((item) => item.id !== budget.id) }));
    notify(t("budgetDeleted"));
  };
  const totalBudget = state.budgets.reduce((sum, item) => sum + Number(item.amount), 0);
  const totalSpent = state.budgets.reduce((sum, item) => sum + (spentByCategory[item.category] || 0), 0);

  return <div className="page-stack">
    <div className="page-heading-row"><div><h2>{t("budgets")}</h2><p>{t("budgetDescription")}</p></div><button className="button button-primary" onClick={() => { setError(""); setEditing({}); }}><Plus size={18} />{t("setBudget")}</button></div>
    <section className="budget-overview">
      <div className="budget-overview-main"><span className="budget-overview-icon"><BadgeDollarSign size={19} /></span><div><small>{t("monthlyBudget")}</small><strong>{formatCurrency(totalBudget, state.settings.currency)}</strong><span>{t("budgetProgress")}</span></div></div>
      <div className="budget-overview-detail"><span>{t("spent")} <strong>{formatCurrency(totalSpent, state.settings.currency)}</strong></span><span>{t("remaining")} <strong>{formatCurrency(Math.max(0, totalBudget - totalSpent), state.settings.currency)}</strong></span></div>
      <div className="budget-total-track"><span style={{ width: `${totalBudget ? Math.min(100, totalSpent / totalBudget * 100) : 0}%` }} /></div>
    </section>
    {!state.budgets.length ? <section className="panel empty-budget"><EmptyState text={t("noBudgets")} /><button className="button button-primary" onClick={() => setEditing({})}><Plus size={17} />{t("setBudget")}</button></section> :
      <div className="budget-grid">{state.budgets.map((budget, index) => {
        const spent = spentByCategory[budget.category] || 0;
        const progress = budget.amount ? spent / budget.amount * 100 : 0;
        const warning = progress >= 80;
        const over = progress >= 100;
        return <article className="panel budget-card" key={budget.id}>
          <div className="budget-card-top"><span className={`budget-category-icon category-${index % 5}`}><Tag size={18} /></span><div className="budget-card-actions"><button className="icon-button" onClick={() => { setError(""); setEditing(budget); }} aria-label={t("editBudget")}><Pencil size={16} /></button><button className="icon-button danger-button" onClick={() => remove(budget)} aria-label={t("delete")}><Trash2 size={16} /></button></div></div>
          <h3>{t(categoryKeys[budget.category] || "other")}</h3><p>{t("monthlyBudget")}</p>
          <div className="budget-values"><strong>{formatCurrency(spent, state.settings.currency)}</strong><span>{t("spent")} {t("of")} {formatCurrency(budget.amount, state.settings.currency)}</span></div>
          <div className={`progress-track budget-track ${over ? "is-over" : warning ? "is-warning" : ""}`}><span style={{ width: `${Math.min(100, progress)}%` }} /></div>
          <div className="budget-bottom"><span className={warning ? "warning-text" : ""}>{over ? t("overBudget") : warning ? t("budgetWarning") : t("onTrack")}</span><strong>{formatCurrency(Math.max(0, budget.amount - spent), state.settings.currency)} {t("remaining")}</strong></div>
        </article>;
      })}</div>}
    {editing && <Modal title={editing.id ? t("editBudget") : t("setBudget")} onClose={() => setEditing(null)}>
      <form className="form-stack budget-form" onSubmit={save}>
        <div className="field"><label htmlFor="budget-category">{t("category")}</label><select id="budget-category" name="category" defaultValue={editing.category || expenseCategories.find((category) => !state.budgets.some((budget) => budget.category === category)) || "Other"} disabled={Boolean(editing.id)}>{expenseCategories.map((item) => <option value={item} key={item}>{t(categoryKeys[item] || "other")}</option>)}</select></div>
        <div className="field"><label htmlFor="budget-amount">{t("budgetAmount")}</label><div className="amount-input"><span>{state.settings.currency}</span><input id="budget-amount" name="amount" type="number" min="0.01" step="0.01" defaultValue={editing.amount || ""} placeholder={t("amountPlaceholder")} required /></div></div>
        {error && <p className="form-error">{error}</p>}
        <div className="modal-actions"><button type="button" className="button button-secondary" onClick={() => setEditing(null)}>{t("cancel")}</button><button className="button button-primary" type="submit"><Check size={17} />{t("save")}</button></div>
      </form>
    </Modal>}
  </div>;
}

function SettingsPage() {
  const { state, setState, t, notify } = useApp();
  const [name, setName] = useState(state.user?.name || "");
  const saveProfile = (event) => {
    event.preventDefault();
    if (!name.trim()) return;
    setState((current) => ({ ...current, user: { ...current.user, name: name.trim() } }));
    notify(t("profileSaved"));
  };
  const setSetting = (key, value) => {
    setState((current) => ({ ...current, settings: { ...current.settings, [key]: value } }));
    if (key === "language") notify(createTranslator(value)("languageChanged"));
    if (key === "theme") notify(createTranslator(state.settings.language)("themeChanged"));
  };
  const currencies = ["ETB", "USD", "EUR", "GBP"];

  return <div className="page-stack">
    <div className="page-heading-row"><div><h2>{t("settings")}</h2><p>{t("preferencesDescription")}</p></div></div>
    <div className="settings-layout">
      <div className="settings-main">
        <Panel title={t("profile")} className="settings-panel">
          <p className="panel-description">{t("profileDescription")}</p>
          <form className="settings-form" onSubmit={saveProfile}>
            <div className="profile-header"><span className="profile-avatar">{(name || "U").slice(0, 1).toUpperCase()}</span><div><strong>{state.user?.name}</strong><span>{state.user?.email}</span></div><button className="button button-secondary button-small" type="submit">{t("saveChanges")}</button></div>
            <div className="form-grid"><div className="field"><label htmlFor="profile-name">{t("fullName")}</label><input id="profile-name" value={name} onChange={(event) => setName(event.target.value)} required /></div><div className="field"><label htmlFor="profile-email">{t("email")}</label><input id="profile-email" value={state.user?.email || ""} disabled /></div></div>
          </form>
        </Panel>
        <Panel title={t("preferences")} className="settings-panel">
          <p className="panel-description">{t("preferencesDescription")}</p>
          <div className="preference-row"><span className="preference-icon"><span className="language-icon">文</span></span><span className="preference-copy"><strong>{t("language")}</strong><small>{t("language")}</small></span><label className="settings-select"><span className="sr-only">{t("language")}</span><select value={state.settings.language} onChange={(event) => setSetting("language", event.target.value)}><option value="en">{t("languageEnglish")}</option><option value="am">{t("languageAmharic")}</option></select><ChevronDown size={14} /></label></div>
          <div className="preference-row"><span className="preference-icon"><DollarSign size={18} /></span><span className="preference-copy"><strong>{t("currency")}</strong><small>{t("currency")}</small></span><label className="settings-select"><span className="sr-only">{t("currency")}</span><select value={state.settings.currency} onChange={(event) => setSetting("currency", event.target.value)}>{currencies.map((currency) => <option value={currency} key={currency}>{currency}</option>)}</select><ChevronDown size={14} /></label></div>
          <div className="preference-row"><span className="preference-icon">{state.settings.theme === "light" ? <Sun size={18} /> : <Moon size={18} />}</span><span className="preference-copy"><strong>{t("appearance")}</strong><small>{t(state.settings.theme)}</small></span><div className="theme-picker"><button className={state.settings.theme === "light" ? "selected" : ""} onClick={() => setSetting("theme", "light")} aria-label={t("light")}><Sun size={15} /></button><button className={state.settings.theme === "dark" ? "selected" : ""} onClick={() => setSetting("theme", "dark")} aria-label={t("dark")}><Moon size={15} /></button></div></div>
        </Panel>
      </div>
      <aside className="settings-aside">
        <Panel title={t("accountSettings")} className="account-panel">
          <div className="account-security"><span><ShieldCheck size={20} /></span><div><strong>{t("accountSettings")}</strong><small>{t("tagline")}</small></div></div>
          <div className="account-note"><span>{t("email")}</span><strong>{state.user?.email}</strong></div>
          <button className="button button-secondary button-wide logout-full" onClick={() => { setState((current) => ({ ...current, authenticated: false })); notify(t("signOutConfirm")); }}>{t("signOut")}<LogOut size={16} /></button>
        </Panel>
        <div className="settings-note"><Sparkles size={17} /><p>{t("demoHint")}</p></div>
      </aside>
    </div>
  </div>;
}

export default App;
