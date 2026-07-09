import express from "express";
import type { Request, Response } from "express";
import bcrypt from "bcrypt";
import { Prisma as prisma } from "../libs/prisma.ts";
import { SendverificationCode } from "../helper/sendVerificationMail.ts";
import type { responseEncoding } from "axios";

const router = express.Router();

type CreateAdminRequestBody = {
  adminName?: unknown;
  email?: unknown;
  password?: unknown;
  confirmedPassword?: unknown;
};

type AdminResponse = {
  id: string;
  adminName: string;
  email: string;
};

type CreateAdminResponse =
  | {
      success: true;
      message: string;
      data: AdminResponse;
    }
  | {
      success: false;
      message: string;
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
        res
          .status(400)
          .json({ success: false, message: "All fields are mandatory" });
        return;
      }

      if (password !== confirmedPassword) {
        res
          .status(401)
          .json({ success: false, message: "Passwords do not match" });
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

      res.status(201).json({
        success: true,
        message: "Admin created successfully",
        data: {
          id: admin.id,
          adminName: admin.adminName,
          email: admin.email,
        },
      });
    } catch (error) {
      if (isPrismaUniqueError(error)) {
        res.status(409).json({
          success: false,
          message: "Admin name or email already exists",
        });
        return;
      }

      console.error("Create admin failed:", error);
      res
        .status(500)
        .json({ success: false, message: "Internal Server Error" });
    }
  },
);

router.post("/login", (req: Request, res: Response) => {
  try {
  
    
  } catch (error) {
    if (isPrismaUniqueError(error)) {
      res.status(409).json({
        success: false,
        message: "Admin name or Email already exists",
      });
      return;
    }

    console.error("Login admin failed: ", error);
    res.status(500).json({ success: false, message: "Internal Server Error" });
  }
});

export default router;
