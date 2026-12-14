import dashboardRepository from "../repository/dashboard.repository.js";
import {
  getCache,
  setCache,
  getDashboardSummaryCacheKey,
  getDashboardCashflowCacheKey,
} from "../web/redis.js";

const CACHE_TTL_SECONDS = 300;

export interface DashboardWalletItem {
  id: number;
  name: string;
  type: string;
  balance: number;
}

export interface DashboardSummaryResponse {
  totalBalance: number;
  monthlyIncome: number;
  monthlyExpense: number;
  walletsCount: number;
  activeBudgetsCount: number;
  wallets: DashboardWalletItem[];
}

export interface CashflowItem {
  date: string;
  income: number;
  expense: number;
  net: number;
}

const getSummary = async (userId: number): Promise<DashboardSummaryResponse> => {
  const cacheKey = getDashboardSummaryCacheKey(userId);
  const cached = await getCache<DashboardSummaryResponse>(cacheKey);
  if (cached) {
    return cached;
  }

  const now = new Date();
  const currentMonth = now.getUTCMonth() + 1;
  const currentYear = now.getUTCFullYear();

  const [wallets, monthlyIncomeBigInt, monthlyExpenseBigInt, activeBudgetsCount] =
    await Promise.all([
      dashboardRepository.findWalletsByUserId(userId),
      dashboardRepository.getMonthlyAmountByType(
        userId,
        "INCOME",
        currentMonth,
        currentYear
      ),
      dashboardRepository.getMonthlyAmountByType(
        userId,
        "EXPENSE",
        currentMonth,
        currentYear
      ),
      dashboardRepository.countActiveBudgets(userId, currentMonth, currentYear),
    ]);

  const totalBalanceBigInt = wallets.reduce((acc, w) => acc + w.balance, 0n);

  const summary: DashboardSummaryResponse = {
    totalBalance: Number(totalBalanceBigInt),
    monthlyIncome: Number(monthlyIncomeBigInt),
    monthlyExpense: Number(monthlyExpenseBigInt),
    walletsCount: wallets.length,
    activeBudgetsCount,
    wallets: wallets.map((w) => ({
      id: w.id,
      name: w.name,
      type: w.type,
      balance: Number(w.balance),
    })),
  };

  await setCache(cacheKey, summary, CACHE_TTL_SECONDS);

  return summary;
};

const getCashflow = async (userId: number): Promise<CashflowItem[]> => {
  const cacheKey = getDashboardCashflowCacheKey(userId);
  const cached = await getCache<CashflowItem[]>(cacheKey);
  if (cached) {
    return cached;
  }

  const rows = await dashboardRepository.getDailyCashflow(userId);

  const cashflow: CashflowItem[] = rows.map((row) => {
    const income = Number(row.income);
    const expense = Number(row.expense);
    return {
      date: row.date,
      income,
      expense,
      net: income - expense,
    };
  });

  await setCache(cacheKey, cashflow, CACHE_TTL_SECONDS);

  return cashflow;
};

export default {
  getSummary,
  getCashflow,
};
