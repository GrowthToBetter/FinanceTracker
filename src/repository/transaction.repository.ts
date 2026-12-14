import { prismaClient } from "../web/database.js";
import { Transaction, TransactionStatus, TransactionType } from "@prisma/client";
import { ListTransactionsRequest } from "../validation/transaction.validation.js";
import { buildTransactionWhereClause } from "../util/validation.util.js";

interface LockedWallet {
  id: number;
  userId: number;
  balance: bigint;
}

interface LockedTransaction {
  id: number;
  userId: number;
  fromWalletId: number;
  toWalletId: number | null;
  type: TransactionType;
  status: TransactionStatus;
  amount: bigint;
}

const findById = async (id: number): Promise<Transaction | null> => {
  return prismaClient.transaction.findUnique({
    where: { id },
  });
};

const findByIdAndUserId = async (
  id: number,
  userId: number
): Promise<Transaction | null> => {
  return prismaClient.transaction.findFirst({
    where: { id, userId },
  });
};

const findByIdempotencyKey = async (
  userId: number,
  key: string
): Promise<Transaction | null> => {
  return prismaClient.transaction.findUnique({
    where: {
      userId_idempotencyKey: {
        userId,
        idempotencyKey: key,
      },
    },
  });
};

const findMany = async (
  userId: number,
  filters: ListTransactionsRequest
): Promise<{ transactions: Transaction[]; total: number }> => {
  const where = buildTransactionWhereClause(userId, filters);
  const skip = (filters.page - 1) * filters.size;

  const [transactions, total] = await Promise.all([
    prismaClient.transaction.findMany({
      where,
      orderBy: { date: "desc" },
      skip,
      take: filters.size,
    }),
    prismaClient.transaction.count({ where }),
  ]);

  return { transactions, total };
};

const lockWallet = async (
  tx: any,
  walletId: number
): Promise<LockedWallet | null> => {
  const rows: LockedWallet[] = await tx.$queryRaw`
    SELECT id, "userId", balance
    FROM "Wallet"
    WHERE id = ${walletId}
    FOR UPDATE
  `;
  return rows[0] ?? null;
};

const lockWalletsOrdered = async (
  tx: any,
  walletId1: number,
  walletId2: number
): Promise<LockedWallet[]> => {
  const [firstId, secondId] =
    walletId1 < walletId2 ? [walletId1, walletId2] : [walletId2, walletId1];

  const rows: LockedWallet[] = await tx.$queryRaw`
    SELECT id, "userId", balance
    FROM "Wallet"
    WHERE id IN (${firstId}, ${secondId})
    ORDER BY id ASC
    FOR UPDATE
  `;
  return rows;
};

const lockTransaction = async (
  tx: any,
  transactionId: number,
  userId: number
): Promise<LockedTransaction | null> => {
  const rows: LockedTransaction[] = await tx.$queryRaw`
    SELECT id, "userId", "fromWalletId", "toWalletId", type::text AS type, status::text AS status, amount
    FROM "Transaction"
    WHERE id = ${transactionId} AND "userId" = ${userId}
    FOR UPDATE
  `;
  return rows[0] ?? null;
};

export default {
  findById,
  findByIdAndUserId,
  findByIdempotencyKey,
  findMany,
  lockWallet,
  lockWalletsOrdered,
  lockTransaction,
};
