import { Request, Response, NextFunction } from "express";
import categoryService from "../service/category.service.js";
import { parsePositiveIntId } from "../util/validation.util.js";

const create = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await categoryService.create(req.user!.id, req.body);
    res.status(201).json({
      status: 201,
      data: result,
      message: "Create category success",
    });
  } catch (error) {
    next(error);
  }
};

const list = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await categoryService.list(req.user!.id);
    res.status(200).json({
      status: 200,
      data: result,
      message: "Get categories success",
    });
  } catch (error) {
    next(error);
  }
};

const update = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const categoryId = parsePositiveIntId(req.params.id, "category");
    const result = await categoryService.update(
      req.user!.id,
      categoryId,
      req.body
    );
    res.status(200).json({
      status: 200,
      data: result,
      message: "Update category success",
    });
  } catch (error) {
    next(error);
  }
};

const deleteCategory = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const categoryId = parsePositiveIntId(req.params.id, "category");
    const result = await categoryService.deleteCategory(
      req.user!.id,
      categoryId
    );
    res.status(200).json({
      status: 200,
      data: result,
      message: "Delete category success",
    });
  } catch (error) {
    next(error);
  }
};

export default {
  create,
  list,
  update,
  deleteCategory,
};
