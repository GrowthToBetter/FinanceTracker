import { PrismaClient } from "@prisma/client";
import { logger } from "./logging.js";

declare global {
  interface BigInt {
    toJSON(): number | string;
  }
}

BigInt.prototype.toJSON = function (): number | string {
  const num = Number(this);
  return Number.isSafeInteger(num) ? num : this.toString();
};

const isDevelopment = process.env.NODE_ENV === "development";

const logConfig: Array<{ emit: "event"; level: "query" | "error" | "info" | "warn" }> = isDevelopment
  ? [
      { emit: "event", level: "query" },
      { emit: "event", level: "error" },
      { emit: "event", level: "info" },
      { emit: "event", level: "warn" },
    ]
  : [
      { emit: "event", level: "error" },
      { emit: "event", level: "warn" },
    ];

export const prismaClient = new PrismaClient({
  log: logConfig,
});

prismaClient.$on("error" as never, (e: { message: string }) => {
  logger.error(`Error: ${e.message}`);
});

prismaClient.$on("warn" as never, (e: { message: string }) => {
  logger.warn(`Warn: ${e.message}`);
});

if (isDevelopment) {
  prismaClient.$on("info" as never, (e: { message: string }) => {
    logger.info(`Info: ${e.message}`);
  });

  prismaClient.$on("query" as never, (e: { query: string; duration: number }) => {
    logger.info(`Query: ${e.query} | Duration: ${e.duration}ms`);
  });
}
