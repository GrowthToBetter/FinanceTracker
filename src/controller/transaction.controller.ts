import { Request, Response, NextFunction } from "express";
import transactionService from "../service/transaction.service.js";
import { parsePositiveIntId } from "../util/validation.util.js";

const create = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const idempotencyKey = req.idempotencyKey || req.header("Idempotency-Key")!;
    const { transaction, replayed } = await transactionService.create(
      req.user!.id,
      idempotencyKey,
      req.body
    );
    const status = replayed ? 200 : 201;
    res.status(status).json({
      status,
      data: transaction,
      message: "Create transaction success",
    });
  } catch (error) {
    next(error);
  }
};

const transfer = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const idempotencyKey = req.idempotencyKey || req.header("Idempotency-Key")!;
    const { transaction, replayed } = await transactionService.transfer(
      req.user!.id,
      idempotencyKey,
      req.body
    );
    const status = replayed ? 200 : 201;
    res.status(status).json({
      status,
      data: transaction,
      message: "Transfer transaction success",
    });
  } catch (error) {
    next(error);
  }
};

const list = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await transactionService.list(
      req.user!.id,
      req.query as any
    );
    res.status(200).json({
      status: 200,
      data: result.data,
      paging: result.paging,
      message: "Get transactions success",
    });
  } catch (error) {
    next(error);
  }
};

const get = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const transactionId = parsePositiveIntId(req.params.id, "transaction");
    const result = await transactionService.get(req.user!.id, transactionId);
    res.status(200).json({
      status: 200,
      data: result,
      message: "Get transaction detail success",
    });
  } catch (error) {
    next(error);
  }
};

const voidTransaction = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const transactionId = parsePositiveIntId(req.params.id, "transaction");
    const result = await transactionService.voidTransaction(
      req.user!.id,
      transactionId
    );
    res.status(200).json({
      status: 200,
      data: result,
      message: "Transaction voided successfully",
    });
  } catch (error) {
    next(error);
  }
};

export default {
  create,
  transfer,
  list,
  get,
  voidTransaction,
};
