import { prismaClient } from "../web/database.js";
import { TransactionType } from "@prisma/client";

export interface DailyCashflowRow {
  date: string;
  income: bigint;
  expense: bigint;
}

const findWalletsByUserId = async (userId: number) => {
  return prismaClient.wallet.findMany({
    where: { userId },
    select: {
      id: true,
      name: true,
      type: true,
      balance: true,
    },
    orderBy: { id: "asc" },
  });
};

const getMonthlyAmountByType = async (
  userId: number,
  type: TransactionType,
  month: number,
  year: number
): Promise<bigint> => {
  const startDate = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0, 0));
  const endDate = new Date(Date.UTC(year, month, 0, 23, 59, 59, 999));

  const result = await prismaClient.transaction.aggregate({
    _sum: { amount: true },
    where: {
      userId,
      type,
      status: "POSTED",
      date: {
        gte: startDate,
        lte: endDate,
      },
    },
  });

  return result._sum.amount ?? 0n;
};

const countActiveBudgets = async (
  userId: number,
  month: number,
  year: number
): Promise<number> => {
  return prismaClient.budget.count({
    where: {
      userId,
      month,
      year,
    },
  });
};

const getDailyCashflow = async (userId: number): Promise<DailyCashflowRow[]> => {
  return prismaClient.$queryRaw<DailyCashflowRow[]>`
    SELECT
      TO_CHAR("date" AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS date,
      COALESCE(SUM(CASE WHEN type = 'INCOME' THEN amount ELSE 0 END), 0)::bigint AS income,
      COALESCE(SUM(CASE WHEN type = 'EXPENSE' THEN amount ELSE 0 END), 0)::bigint AS expense
    FROM "Transaction"
    WHERE "userId" = ${userId}
      AND status = 'POSTED'
      AND type IN ('INCOME', 'EXPENSE')
    GROUP BY TO_CHAR("date" AT TIME ZONE 'UTC', 'YYYY-MM-DD')
    ORDER BY date ASC
  `;
};

export default {
  findWalletsByUserId,
  getMonthlyAmountByType,
  countActiveBudgets,
  getDailyCashflow,
};
