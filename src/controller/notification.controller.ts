import { Request, Response, NextFunction } from "express";
import notificationService from "../service/notification.service.js";
import { parsePositiveIntId } from "../util/validation.util.js";

const list = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await notificationService.list(req.user!.id);
    res.status(200).json({
      status: 200,
      data: result,
      message: "Get notifications success",
    });
  } catch (error) {
    next(error);
  }
};

const markAsRead = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const notificationId = parsePositiveIntId(req.params.id, "notification");
    const result = await notificationService.markAsRead(
      req.user!.id,
      notificationId
    );
    res.status(200).json({
      status: 200,
      data: result,
      message: "Notification marked as read",
    });
  } catch (error) {
    next(error);
  }
};

export default {
  list,
  markAsRead,
};
