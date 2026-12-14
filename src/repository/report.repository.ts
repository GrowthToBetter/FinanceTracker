import { prismaClient } from "../web/database.js";
import { ExportReportRequest } from "../validation/report.validation.js";
import { buildTransactionWhereClause } from "../util/validation.util.js";

const findTransactionsForExport = async (
  userId: number,
  filters: ExportReportRequest
) => {
  const where = buildTransactionWhereClause(userId, filters);

  return prismaClient.transaction.findMany({
    where,
    include: {
      fromWallet: { select: { name: true } },
      toWallet: { select: { name: true } },
      category: { select: { name: true } },
    },
    orderBy: { date: "desc" },
  });
};

export default {
  findTransactionsForExport,
};
