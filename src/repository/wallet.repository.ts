import { prismaClient } from "../web/database.js";
import { Wallet, WalletType } from "@prisma/client";
import { ResponseError } from "../error/response.error.js";

interface LockedWalletRow {
  id: number;
  userId: number;
  balance: bigint;
}

const create = async (data: {
  userId: number;
  name: string;
  type: WalletType;
  balance: bigint;
}): Promise<Wallet> => {
  return prismaClient.wallet.create({
    data,
  });
};

const findAllByUserId = async (userId: number): Promise<Wallet[]> => {
  return prismaClient.wallet.findMany({
    where: { userId },
    orderBy: { id: "asc" },
  });
};

const findByIdAndUserId = async (
  id: number,
  userId: number
): Promise<Wallet | null> => {
  return prismaClient.wallet.findFirst({
    where: { id, userId },
  });
};

const update = async (
  id: number,
  userId: number,
  data: { name?: string; type?: WalletType }
): Promise<Wallet> => {
  return prismaClient.wallet.update({
    where: { id, userId },
    data,
  });
};

const deleteAtomic = async (id: number, userId: number): Promise<void> => {
  await prismaClient.$transaction(async (tx) => {
    const rows: LockedWalletRow[] = await tx.$queryRaw`
      SELECT id, "userId", balance
      FROM "Wallet"
      WHERE id = ${id} AND "userId" = ${userId}
      FOR UPDATE
    `;

    const wallet = rows[0];
    if (!wallet) {
      throw new ResponseError(404, "Wallet not found");
    }

    if (BigInt(wallet.balance) !== 0n) {
      throw new ResponseError(400, "Cannot delete wallet with non-zero balance");
    }

    const transactionCount = await tx.transaction.count({
      where: {
        OR: [{ fromWalletId: id }, { toWalletId: id }],
      },
    });

    if (transactionCount > 0) {
      throw new ResponseError(
        400,
        "Cannot delete wallet with existing transactions"
      );
    }

    await tx.savingsGoal.updateMany({
      where: { walletId: id },
      data: { walletId: null },
    });

    await tx.wallet.delete({
      where: { id },
    });
  });
};

export default {
  create,
  findAllByUserId,
  findByIdAndUserId,
  update,
  deleteAtomic,
};
