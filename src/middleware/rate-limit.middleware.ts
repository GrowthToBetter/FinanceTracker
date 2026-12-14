import { Request, Response, NextFunction } from "express";
import { incrementRateLimitCounter } from "../web/redis.js";
import { ResponseError } from "../error/response.error.js";

interface RateLimitOptions {
  windowSeconds: number;
  maxRequests: number;
  keyPrefix: string;
}

export const createRateLimiter = ({
  windowSeconds,
  maxRequests,
  keyPrefix,
}: RateLimitOptions) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const clientIp =
        (req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() ||
        req.ip ||
        req.socket.remoteAddress ||
        "unknown";
      const key = `ratelimit:${keyPrefix}:${req.path}:${clientIp}`;
      const count = await incrementRateLimitCounter(key, windowSeconds);

      if (count > maxRequests) {
        throw new ResponseError(
          429,
          "Too many requests, please try again later"
        );
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};

export const authRateLimiter = createRateLimiter({
  windowSeconds: 60,
  maxRequests: 20,
  keyPrefix: "auth",
});
