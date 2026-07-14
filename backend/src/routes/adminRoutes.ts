import express from "express";
import type { Request, Response } from "express";
import bcrypt from "bcrypt";
import { Prisma as prisma } from "../libs/prisma.ts";
import { SendverificationCode } from "../helper/sendVerificationMail.ts";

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

type AdminResponse = {
  id: string;
  adminName: string;
  email: string;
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
type UserRequestResponse = ApiResponse<never>;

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

const isPrismaUniqueError = (error: unknown): boolean =>
  typeof error === "object" &&
  error !== null &&
  "code" in error &&
  (error as { code?: unknown }).code === "P2002";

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

router.get<Record<string, never>, UserRequestResponse>(
  "/user-request",
  (
    req: Request<Record<string, never>, UserRequestResponse>,
    res: Response<UserRequestResponse>,
  ): void => {
    sendError(res, 501, "Not implemented");
  },
);

export default router;