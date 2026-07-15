import "../config/env.ts";
import type { NextFunction, Request, RequestHandler, Response } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";
import { getJwtSecret } from "../config/jwt.ts";

type AuthTokenPayload = JwtPayload & {
  id: string;
  role?: string;
};

type AuthErrorResponse = {
  success: false;
  message: string;
};

const isAuthTokenPayload = (
  decoded: string | JwtPayload,
): decoded is AuthTokenPayload =>
  typeof decoded === "object" &&
  decoded !== null &&
  typeof decoded.id === "string";

const getBearerToken = (authHeader: string): string => {
  const [scheme, token] = authHeader.split(" ");

  if (scheme?.toLowerCase() !== "bearer" || !token) {
    return "";
  }

  return token.trim();
};

const sendAuthError = (
  res: Response<AuthErrorResponse>,
  statusCode: number,
  message: string,
): void => {
  res.status(statusCode).json({ success: false, message });
};

const authMiddleware: RequestHandler = (
  req: Request,
  res: Response<AuthErrorResponse>,
  next: NextFunction,
): void => {
  try {
    const cookieToken =
      typeof req.cookies?.token === "string" ? req.cookies.token : "";
    const authHeader = req.get("authorization") ?? "";
    const bearerToken = getBearerToken(authHeader);
    const token = cookieToken || bearerToken;

    if (!token) {
      sendAuthError(res, 401, "Unauthorized");
      return;
    }

    const decoded = jwt.verify(token, getJwtSecret());

    if (!isAuthTokenPayload(decoded)) {
      sendAuthError(res, 401, "Invalid token");
      return;
    }

    req.user = {
      id: decoded.id,
      ...(typeof decoded.role === "string" ? { role: decoded.role } : {}),
    };
    next();
  } catch {
    sendAuthError(res, 401, "Invalid token");
  }
};


export default authMiddleware;
