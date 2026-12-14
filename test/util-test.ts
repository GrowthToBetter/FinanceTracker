import bcrypt from "bcrypt";
import { prismaClient } from "../src/web/database.js";
import { invalidateDashboardCache } from "../src/web/redis.js";
import { WalletType } from "@prisma/client";

const removeTestUser = async (email = "testuser@example.com") => {
  const user = await prismaClient.user.findUnique({
    where: { email },
  });

  if (user) {
    await invalidateDashboardCache(user.id);
    await prismaClient.$transaction([
      prismaClient.notification.deleteMany({
        where: { userId: user.id },
      }),
      prismaClient.transaction.deleteMany({
        where: {
          OR: [
            { userId: user.id },
            { fromWallet: { userId: user.id } },
            { toWallet: { userId: user.id } },
          ],
        },
      }),
      prismaClient.budget.deleteMany({
        where: { userId: user.id },
      }),
      prismaClient.savingsGoal.deleteMany({
        where: { userId: user.id },
      }),
      prismaClient.category.deleteMany({
        where: { userId: user.id },
      }),
      prismaClient.wallet.deleteMany({
        where: { userId: user.id },
      }),
      prismaClient.user.delete({
        where: { id: user.id },
      }),
    ]);
  }
};

const createTestUser = async (
  email = "testuser@example.com",
  token = "test-token"
) => {
  await removeTestUser(email);
  const hashedPassword = await bcrypt.hash("password123", 10);
  return prismaClient.user.create({
    data: {
      name: "Test User",
      email,
      password: hashedPassword,
      token,
    },
  });
};

const createTestWallet = async (
  userId: number,
  name = "Test Wallet",
  type: WalletType = "BANK",
  balance = 0n
) => {
  return prismaClient.wallet.create({
    data: {
      userId,
      name,
      type,
      balance,
    },
  });
};

const removeTestCategory = async (name = "Test Category") => {
  const categories = await prismaClient.category.findMany({
    where: { name },
  });

  const categoryIds = categories.map((cat) => cat.id);
  if (categoryIds.length > 0) {
    await prismaClient.$transaction([
      prismaClient.budget.deleteMany({
        where: { categoryId: { in: categoryIds } },
      }),
      prismaClient.transaction.deleteMany({
        where: { categoryId: { in: categoryIds } },
      }),
      prismaClient.category.deleteMany({
        where: { id: { in: categoryIds } },
      }),
    ]);
  }
};

const createTestCategory = async (userId: number, name = "Test Category") => {
  return prismaClient.category.create({
    data: { userId, name },
  });
};

export {
  removeTestUser,
  createTestUser,
  createTestWallet,
  removeTestCategory,
  createTestCategory,
};
