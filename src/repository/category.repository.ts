import { prismaClient } from "../web/database.js";
import { Category } from "@prisma/client";

const create = async (userId: number, name: string): Promise<Category> => {
  return prismaClient.category.create({
    data: { userId, name },
  });
};

const findAllByUserId = async (userId: number): Promise<Category[]> => {
  return prismaClient.category.findMany({
    where: { userId },
    orderBy: { id: "asc" },
  });
};

const findByIdAndUserId = async (
  id: number,
  userId: number
): Promise<Category | null> => {
  return prismaClient.category.findFirst({
    where: { id, userId },
  });
};

const update = async (id: number, name: string): Promise<Category> => {
  return prismaClient.category.update({
    where: { id },
    data: { name },
  });
};

const deleteById = async (id: number): Promise<Category> => {
  return prismaClient.category.delete({
    where: { id },
  });
};

const countReferences = async (
  id: number
): Promise<{ transactions: number; budgets: number }> => {
  const [transactions, budgets] = await Promise.all([
    prismaClient.transaction.count({ where: { categoryId: id } }),
    prismaClient.budget.count({ where: { categoryId: id } }),
  ]);

  return { transactions, budgets };
};

export default {
  create,
  findAllByUserId,
  findByIdAndUserId,
  update,
  deleteById,
  countReferences,
};
