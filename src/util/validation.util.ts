import { TransactionStatus, TransactionType } from "@prisma/client";
import { ResponseError } from "../error/response.error.js";

export interface TransactionFilterParams {
  type?: TransactionType;
  status?: TransactionStatus;
  walletId?: number;
  categoryId?: number;
  startDate?: string;
  endDate?: string;
}

export const parsePositiveIntId = (
  idParam: string | string[] | undefined,
  resourceName: string
): number => {
  const rawId = Array.isArray(idParam) ? idParam[0] : idParam;
  const id = Number(rawId);
  if (!rawId || isNaN(id) || !Number.isInteger(id) || id <= 0) {
    throw new ResponseError(400, `Invalid ${resourceName} id`);
  }
  return id;
};

export const isValidDateString = (val: string): boolean => !isNaN(Date.parse(val));

export const isValidDateRange = (data: {
  startDate?: string;
  endDate?: string;
}): boolean => {
  if (!data.startDate || !data.endDate) {
    return true;
  }
  return new Date(data.startDate) <= new Date(data.endDate);
};

export const buildTransactionWhereClause = (
  userId: number,
  filters: TransactionFilterParams
): Record<string, any> => {
  const where: Record<string, any> = { userId };

  if (filters.type) {
    where.type = filters.type;
  }

  if (filters.status) {
    where.status = filters.status;
  }

  if (filters.walletId) {
    where.OR = [
      { fromWalletId: filters.walletId },
      { toWalletId: filters.walletId },
    ];
  }

  if (filters.categoryId) {
    where.categoryId = filters.categoryId;
  }

  if (filters.startDate || filters.endDate) {
    where.date = {};
    if (filters.startDate) {
      where.date.gte = new Date(filters.startDate);
    }
    if (filters.endDate) {
      const endStr =
        filters.endDate.length === 10
          ? `${filters.endDate}T23:59:59.999Z`
          : filters.endDate;
      where.date.lte = new Date(endStr);
    }
  }

  return where;
};

export const escapeCsvField = (
  value: string | number | null | undefined
): string => {
  if (value === null || value === undefined) {
    return "";
  }
  let str = String(value);
  if (typeof value === "string" && /^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (str.includes(",") || str.includes('"') || str.includes("\n") || str.includes("\r")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};
