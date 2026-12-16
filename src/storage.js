const STORAGE_KEY = "daybook.frontend.v1";

const dateOffset = (days) => {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date.toISOString().slice(0, 10);
};

const demoTransactions = [
  { id: "DB-1001", description: "Monthly salary", category: "Salary", type: "income", amount: 32500, date: dateOffset(0), method: "Bank transfer" },
  { id: "DB-1002", description: "Grocery shopping", category: "Food", type: "expense", amount: 1450, date: dateOffset(0), method: "Card" },
  { id: "DB-1003", description: "Taxi to work", category: "Transportation", type: "expense", amount: 280, date: dateOffset(1), method: "Cash" },
  { id: "DB-1004", description: "Freelance project", category: "Freelance", type: "income", amount: 6800, date: dateOffset(3), method: "Bank transfer" },
  { id: "DB-1005", description: "Electricity bill", category: "Utilities", type: "expense", amount: 920, date: dateOffset(4), method: "Mobile money" },
  { id: "DB-1006", description: "Online course", category: "Education", type: "expense", amount: 1200, date: dateOffset(6), method: "Card" },
  { id: "DB-1007", description: "Dinner with friends", category: "Food", type: "expense", amount: 740, date: dateOffset(8), method: "Cash" },
  { id: "DB-1008", description: "Apartment rent", category: "Housing", type: "expense", amount: 9500, date: dateOffset(12), method: "Bank transfer" },
  { id: "DB-1009", description: "Consulting work", category: "Freelance", type: "income", amount: 4200, date: dateOffset(17), method: "Bank transfer" },
];

export function loadAppState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const state = JSON.parse(saved);
      if (state && Array.isArray(state.transactions) && Array.isArray(state.budgets)) {
        return {
          ...state,
          user: state.user || { name: "Demo User", email: "hello@daybook.app" },
          settings: { language: "en", currency: "ETB", theme: "light", ...state.settings },
          authenticated: Boolean(state.authenticated),
        };
      }
    }
  } catch (error) {
    console.error("Could not load saved Daybook data.", error);
  }

  return {
    user: { name: "Demo User", email: "hello@daybook.app" },
    authenticated: false,
    settings: { language: "en", currency: "ETB", theme: "light" },
    transactions: demoTransactions,
    budgets: [
      { id: "budget-food", category: "Food", amount: 5000 },
      { id: "budget-transport", category: "Transportation", amount: 2500 },
      { id: "budget-housing", category: "Housing", amount: 12000 },
      { id: "budget-utilities", category: "Utilities", amount: 2200 },
    ],
  };
}

export function saveAppState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    console.error("Could not save Daybook data.", error);
  }
}
