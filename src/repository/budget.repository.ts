import { prismaClient } from "../web/database.js";
import { Budget } from "@prisma/client";

interface MonthlyCategoryUsageRow {
  categoryId: number;
  month: number;
  year: number;
  total: bigint;
}

const create = async (data: {
  userId: number;
  categoryId: number;
  amount: bigint;
  month: number;
  year: number;
}): Promise<Budget> => {
  return prismaClient.budget.create({
    data,
  });
};

const findByUserCategoryMonthYear = async (
  userId: number,
  categoryId: number,
  month: number,
  year: number
): Promise<Budget | null> => {
  return prismaClient.budget.findUnique({
    where: {
      userId_categoryId_month_year: {
        userId,
        categoryId,
        month,
        year,
      },
    },
  });
};

const findManyByUserId = async (userId: number) => {
  return prismaClient.budget.findMany({
    where: { userId },
    include: {
      category: true,
    },
    orderBy: { createdAt: "desc" },
  });
};

const findByIdAndUserId = async (id: number, userId: number) => {
  return prismaClient.budget.findFirst({
    where: { id, userId },
    include: {
      category: true,
    },
  });
};

const update = async (id: number, amount: bigint): Promise<Budget> => {
  return prismaClient.budget.update({
    where: { id },
    data: { amount },
  });
};

const deleteById = async (id: number): Promise<Budget> => {
  return prismaClient.budget.delete({
    where: { id },
  });
};

const getUsedAmount = async (
  userId: number,
  categoryId: number,
  month: number,
  year: number
): Promise<bigint> => {
  const startDate = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0, 0));
  const endDate = new Date(Date.UTC(year, month, 0, 23, 59, 59, 999));

  const result = await prismaClient.transaction.aggregate({
    _sum: { amount: true },
    where: {
      userId,
      categoryId,
      type: "EXPENSE",
      status: "POSTED",
      date: {
        gte: startDate,
        lte: endDate,
      },
    },
  });

  return result._sum.amount ?? 0n;
};

const getUsedAmountsMapByUserId = async (
  userId: number
): Promise<Map<string, bigint>> => {
  const rows: MonthlyCategoryUsageRow[] = await prismaClient.$queryRaw`
    SELECT
      "categoryId",
      EXTRACT(MONTH FROM ("date" AT TIME ZONE 'UTC'))::int AS month,
      EXTRACT(YEAR FROM ("date" AT TIME ZONE 'UTC'))::int AS year,
      COALESCE(SUM(amount), 0)::bigint AS total
    FROM "Transaction"
    WHERE "userId" = ${userId}
      AND type = 'EXPENSE'
      AND status = 'POSTED'
      AND "categoryId" IS NOT NULL
    GROUP BY "categoryId", month, year
  `;

  const usageMap = new Map<string, bigint>();
  for (const row of rows) {
    usageMap.set(`${row.categoryId}-${row.month}-${row.year}`, BigInt(row.total));
  }
  return usageMap;
};

export default {
  create,
  findByUserCategoryMonthYear,
  findManyByUserId,
  findByIdAndUserId,
  update,
  deleteById,
  getUsedAmount,
  getUsedAmountsMapByUserId,
};
