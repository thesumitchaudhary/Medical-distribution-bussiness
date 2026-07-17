import "../config/env.ts";
import express from "express";
import type { CookieOptions, Request, Response } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { Prisma as prisma } from "../libs/prisma.ts";
import { SendverificationCode } from "../helper/sendVerificationMail.ts";
import authMiddleware from "../middleware/authMiddleware.ts";

const router = express.Router();

type CreateAdminRequestBody = {
  adminName?: unknown;
  email?: unknown;
  password?: unknown;
  confirmedPassword?: unknown;
};

type LoginRequestBody = {
  email?: unknown;
  password?: unknown;
};

type VerifyAdminOtpRequestBody = {
  email?: unknown;
  otp?: unknown;
};

type AddMedicineRequestBody = {
  productName?: unknown;
  quantity?: unknown;
  price?: unknown;
};

type AdminResponse = {
  id: string;
  adminName: string;
  email: string;
};

type StockMedicineResponse = {
  id: string;
  productName: string | null;
  quantity: number;
  price: number;
};

type ApiResponse<T> =
  | {
      success: true;
      message: string;
      data: T;
    }
  | {
      success: false;
      message: string;
    };

type CreateAdminResponse = ApiResponse<AdminResponse>;
type LoginAdminResponse = ApiResponse<AdminResponse>;
type VerifyAdminOtpResponse = ApiResponse<AdminResponse>;
type CurrentAdminResponse = ApiResponse<AdminResponse>;
type AddMedicineResponse = ApiResponse<StockMedicineResponse>;
type ShowStockResponse = ApiResponse<StockMedicineResponse[]>;
type LogoutResponse =
  | {
      success: true;
      message: string;
    }
  | {
      success: false;
      message: string;
    };

const sendSuccess = <T>(
  res: Response<ApiResponse<T>>,
  statusCode: number,
  message: string,
  data: T,
): void => {
  res.status(statusCode).json({ success: true, message, data });
};

const sendError = <T>(
  res: Response<ApiResponse<T>>,
  statusCode: number,
  message: string,
): void => {
  res.status(statusCode).json({ success: false, message });
};

const toRequiredString = (value: unknown): string | null => {
  if (typeof value === "string" && value.trim().length > 0) {
    return value.trim();
  }

  return null;
};

const isRequiredPassword = (value: unknown): value is string =>
  typeof value === "string" && value.length > 0;

const toRequiredNumber = (value: unknown): number | null => {
  const numericValue =
    typeof value === "number"
      ? value
      : typeof value === "string" && value.trim().length > 0
        ? Number(value)
        : Number.NaN;

  return Number.isFinite(numericValue) ? numericValue : null;
};

const toRequiredPositiveInteger = (value: unknown): number | null => {
  const numericValue = toRequiredNumber(value);

  if (
    numericValue === null ||
    !Number.isInteger(numericValue) ||
    numericValue <= 0
  ) {
    return null;
  }

  return numericValue;
};

const isPrismaUniqueError = (error: unknown): boolean =>
  typeof error === "object" &&
  error !== null &&
  "code" in error &&
  (error as { code?: unknown }).code === "P2002";

const getJwtSecret = (): string => {
  const jwtSecret = process.env.JWTSECRET?.trim();

  if (!jwtSecret) {
    throw new Error("JWTSECRET is missing");
  }

  return jwtSecret;
};

const getBaseTokenCookieOptions = (): CookieOptions => {
  const isProduction = process.env.NODE_ENV === "production";

  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "none" : "lax",
    path: "/",
  };
};

const getTokenCookieOptions = (): CookieOptions => ({
  ...getBaseTokenCookieOptions(),
  maxAge: 24 * 60 * 60 * 1000,
});

router.post<Record<string, never>, CreateAdminResponse, CreateAdminRequestBody>(
  "/create-admin",
  async (
    req: Request<
      Record<string, never>,
      CreateAdminResponse,
      CreateAdminRequestBody
    >,
    res: Response<CreateAdminResponse>,
  ): Promise<void> => {
    try {
      const adminName = toRequiredString(req.body.adminName);
      const email = toRequiredString(req.body.email)?.toLowerCase() ?? null;
      const { password } = req.body;
      const confirmedPassword = req.body.confirmedPassword;

      if (
        !adminName ||
        !email ||
        !isRequiredPassword(password) ||
        !isRequiredPassword(confirmedPassword)
      ) {
        sendError(res, 400, "All fields are mandatory");
        return;
      }

      if (password !== confirmedPassword) {
        sendError(res, 401, "Passwords do not match");
        return;
      }

      const salt = await bcrypt.genSalt(10);
      const hash = await bcrypt.hash(password, salt);
      const otp = Math.floor(100000 + Math.random() * 900000).toString();
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

      const admin = await prisma.adminRegi.create({
        data: {
          adminName,
          email,
          password: hash,
          otps: {
            create: {
              otp,
              expiresAt,
            },
          },
        },
      });

      await SendverificationCode(email, otp);

      const token = jwt.sign(
        {
          id: admin.id,
          role: "admin",
        },
        getJwtSecret(),
        {
          expiresIn: "1d",
        },
      );

      res.cookie("token", token, getTokenCookieOptions());

      sendSuccess(res, 201, "Admin created successfully", {
        id: admin.id,
        adminName: admin.adminName,
        email: admin.email,
      });
    } catch (error) {
      if (isPrismaUniqueError(error)) {
        sendError(res, 409, "Admin name or email already exists");
        return;
      }

      console.error("Create admin failed:", error);
      sendError(res, 500, "Internal Server Error");
    }
  },
);

router.post<
  Record<string, never>,
  VerifyAdminOtpResponse,
  VerifyAdminOtpRequestBody
>(
  "/verify-otp",
  async (
    req: Request<
      Record<string, never>,
      VerifyAdminOtpResponse,
      VerifyAdminOtpRequestBody
    >,
    res: Response<VerifyAdminOtpResponse>,
  ): Promise<void> => {
    try {
      const email = toRequiredString(req.body.email)?.toLowerCase() ?? null;
      const otp = toRequiredString(req.body.otp);

      if (!email || !otp) {
        sendError(res, 400, "Email and OTP are mandatory");
        return;
      }

      const admin = await prisma.adminRegi.findUnique({
        where: {
          email,
        },
      });

      if (!admin) {
        sendError(res, 404, "Admin not found");
        return;
      }

      const verificationOtp = await prisma.emailOTP.findFirst({
        where: {
          adminId: admin.id,
          otp,
          isUsed: false,
        },
        orderBy: {
          createdAt: "desc",
        },
      });

      if (!verificationOtp) {
        sendError(res, 401, "Invalid OTP");
        return;
      }

      if (verificationOtp.expiresAt < new Date()) {
        sendError(res, 410, "OTP expired");
        return;
      }

      await prisma.emailOTP.update({
        where: {
          id: verificationOtp.id,
        },
        data: {
          isUsed: true,
        },
      });

      sendSuccess(res, 200, "OTP verified successfully", {
        id: admin.id,
        adminName: admin.adminName,
        email: admin.email,
      });
    } catch (error) {
      console.error("Verify admin OTP failed:", error);
      sendError(res, 500, "Internal Server Error");
    }
  },
);

router.post<Record<string, never>, LoginAdminResponse, LoginRequestBody>(
  "/login-admin",
  async (
    req: Request<Record<string, never>, LoginAdminResponse, LoginRequestBody>,
    res: Response<LoginAdminResponse>,
  ): Promise<void> => {
    try {
      const email = toRequiredString(req.body.email)?.toLowerCase() ?? null;
      const { password } = req.body;

      if (!email || !isRequiredPassword(password)) {
        sendError(res, 400, "All fields are mandatory");
        return;
      }

      const admin = await prisma.adminRegi.findUnique({
        where: {
          email,
        },
      });

      if (!admin) {
        sendError(res, 404, "Admin not found");
        return;
      }

      const isMatch = await bcrypt.compare(password, admin.password);

      if (!isMatch) {
        sendError(res, 401, "Invalid password");
        return;
      }

      const token = jwt.sign(
        {
          id: admin.id,
          role: "admin",
        },
        getJwtSecret(),
        {
          expiresIn: "1d",
        },
      );

      res.cookie("token", token, getTokenCookieOptions());

      sendSuccess(res, 200, "Login successful", {
        id: admin.id,
        adminName: admin.adminName,
        email: admin.email,
      });
    } catch (error) {
      console.error("Login admin failed:", error);
      sendError(res, 500, "Internal Server Error");
    }
  },
);

router.get<Record<string, never>, LogoutResponse>(
  "/logout",
  (
    _req: Request<Record<string, never>, LogoutResponse>,
    res: Response<LogoutResponse>,
  ): void => {
    try {
      res.clearCookie("token", getBaseTokenCookieOptions());
      res.status(200).json({ success: true, message: "Logout successful" });
    } catch (error) {
      console.error("Logout failed:", error);
      res
        .status(500)
        .json({ success: false, message: "Internal Server Error" });
    }
  },
);

router.get<Record<string, never>, CurrentAdminResponse>(
  "/me",
  authMiddleware,
  async (
    req: Request<Record<string, never>, CurrentAdminResponse>,
    res: Response<CurrentAdminResponse>,
  ): Promise<void> => {
    try {
      const adminId = req.user?.id;

      if (!adminId) {
        sendError(res, 401, "Unauthorized");
        return;
      }

      const admin = await prisma.adminRegi.findUnique({
        where: {
          id: adminId,
        },
      });

      if (!admin) {
        sendError(res, 404, "Admin not found");
        return;
      }

      sendSuccess(res, 200, "Admin fetched successfully", {
        id: admin.id,
        adminName: admin.adminName,
        email: admin.email,
      });
    } catch (error) {
      console.error("Fetch admin failed:", error);
      sendError(res, 500, "Internal Server Error");
    }
  },
);

router.post<Record<string, never>, AddMedicineResponse, AddMedicineRequestBody>(
  "/add-medicine",
  authMiddleware,
  async (
    req: Request<
      Record<string, never>,
      AddMedicineResponse,
      AddMedicineRequestBody
    >,
    res: Response<AddMedicineResponse>,
  ): Promise<void> => {
    try {
      const adminId = req.user?.id;
      const productName = toRequiredString(req.body.productName);
      const quantity = toRequiredPositiveInteger(req.body.quantity);
      const price = toRequiredNumber(req.body.price);

      if (!adminId) {
        sendError(res, 401, "Unauthorized");
        return;
      }

      if (!productName || quantity === null || price === null || price < 0) {
        sendError(res, 400, "Product name, quantity, and price are mandatory");
        return;
      }

      const admin = await prisma.adminRegi.findUnique({
        where: {
          id: adminId,
        },
      });

      if (!admin) {
        sendError(res, 404, "Admin is not available");
        return;
      }

      const addMedicine = await prisma.stockDetails.create({
        data: {
          adminId: admin.id,
          productName,
          quantity,
          price,
        },
      });

      sendSuccess(res, 201, "Medicine added successfully", {
        id: addMedicine.id,
        productName: addMedicine.productName,
        quantity: addMedicine.quantity,
        price: addMedicine.price,
      });
    } catch (error) {
      console.error("Add medicine failed:", error);
      sendError(res, 500, "Internal Server Error");
    }
  },
);

router.get<Record<string, never>, ShowStockResponse>(
  "/show-stock",
  authMiddleware,
  async (
    req: Request<Record<string, never>, ShowStockResponse>,
    res: Response<ShowStockResponse>,
  ): Promise<void> => {
    try {
      const adminId = req.user?.id;

      if (!adminId) {
        sendError(res, 401, "Unauthorized");
        return;
      }

      const showStock = await prisma.stockDetails.findMany({
        where: {
          adminId,
        },
        orderBy: {
          updatedAt: "desc",
        },
      });

      sendSuccess(res, 200, "Stock shown successfully", showStock);
    } catch (error) {
      console.error("Show Stock Failed:", error);
      sendError(res, 500, "Internal Server Error");
    }
  },
);

export default router;
