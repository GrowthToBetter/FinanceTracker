import budgetRepository from "../repository/budget.repository.js";
import categoryRepository from "../repository/category.repository.js";
import notificationRepository from "../repository/notification.repository.js";
import { logger } from "../web/logging.js";

export const checkBudgetThreshold = async (
  userId: number,
  categoryId: number,
  date: Date = new Date()
): Promise<void> => {
  try {
    const month = date.getUTCMonth() + 1;
    const year = date.getUTCFullYear();

    const budget = await budgetRepository.findByUserCategoryMonthYear(
      userId,
      categoryId,
      month,
      year
    );

    if (!budget || budget.amount <= 0n) {
      return;
    }

    const category = await categoryRepository.findByIdAndUserId(
      categoryId,
      userId
    );
    const categoryName = category?.name ?? "Category";

    const usedAmount = await budgetRepository.getUsedAmount(
      userId,
      categoryId,
      month,
      year
    );

    const percentage = (Number(usedAmount) / Number(budget.amount)) * 100;
    const percentageFixed = percentage.toFixed(2);

    let tier: "100%" | "80%" | null = null;
    if (percentage >= 100) {
      tier = "100%";
    } else if (percentage >= 80) {
      tier = "80%";
    }

    if (!tier) {
      return;
    }

    const prefix = `Warning [${tier}]: ${categoryName} budget (${month}/${year})`;
    const alreadySent = await notificationRepository.existsByUserAndMessagePrefix(
      userId,
      prefix
    );

    if (alreadySent) {
      return;
    }

    const message = `${prefix} reached ${percentageFixed}% of monthly limit`;
    await notificationRepository.create(userId, message);
  } catch (err: any) {
    logger.error(`Failed to process budget alert: ${err.message}`);
  }
};
