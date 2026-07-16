import express from "express";
import type { CookieOptions, Request, Response } from "express";
import { Prisma as prisma } from "../libs/prisma.ts";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { getJwtSecret } from "../config/jwt.ts";
import authMiddleware from "../middleware/authMiddleware.ts";

const router = express.Router();

type CreateStoreRequestBody = {
  storeName?: unknown;
  personName?: unknown;
  contact?: unknown;
  email?: unknown;
  password?: unknown;
  confirmedPassword?: unknown;
};

type StoreResponse = {
  id: string;
  storeName: string | null;
  personName: string | null;
  contact: string | null;
  email: string;
};

type CreateStoreResponse =
  | {
      success: true;
      message: string;
      data: StoreResponse;
    }
  | {
      success: false;
      message: string;
    };

type LoginRequestBody = {
  email?: unknown;
  password?: unknown;
};

type AuthResponse =
  | {
      success: true;
      message: string;
      data: StoreResponse;
    }
  | {
      success: false;
      message: string;
    };

type BasicResponse = {
  success: boolean;
  message: string;
};

const toRequiredString = (value: unknown): string | null => {
  if (typeof value === "string" && value.trim().length > 0) {
    return value.trim();
  }

  return null;
};

const toRequiredContact = (value: unknown): string | null => {
  if (typeof value === "string" && value.trim().length > 0) {
    return value.trim();
  }

  if (typeof value === "number" && Number.isFinite(value)) {
    return String(value);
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

router.get<Record<string, never>, string>(
  "/",
  (
    req: Request<Record<string, never>, string>,
    res: Response<string>,
  ): void => {
    res.send("hey store routes is working too good");
  },
);

router.post<Record<string, never>, CreateStoreResponse, CreateStoreRequestBody>(
  "/create-store",
  async (
    req: Request<
      Record<string, never>,
      CreateStoreResponse,
      CreateStoreRequestBody
    >,
    res: Response<CreateStoreResponse>,
  ): Promise<void> => {
    try {
      const storeName = toRequiredString(req.body.storeName);
      const personName = toRequiredString(req.body.personName);
      const contact = toRequiredContact(req.body.contact);
      const email = toRequiredString(req.body.email)?.toLowerCase() ?? null;
      const { password } = req.body;
      const confirmedPassword = req.body.confirmedPassword;
      if (
        !storeName ||
        !personName ||
        !contact ||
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

      const storeDetail = await prisma.storeDetails.create({
        data: {
          storeName,
          personName,
          contact,
          email,
          password: hash,
        },
      });

      const token = jwt.sign(
        {
          id: storeDetail.id,
          role: "store",
        },
        getJwtSecret(),
        {
          expiresIn: "1d",
        },
      );

      res.cookie("token", token, getTokenCookieOptions());

      res.status(201).json({
        success: true,
        message: "Store created successfully",
        data: {
          id: storeDetail.id,
          storeName: storeDetail.storeName,
          personName: storeDetail.personName,
          contact: storeDetail.contact,
          email: storeDetail.email,
        },
      });
    } catch (error) {
      if (isPrismaUniqueError(error)) {
        res
          .status(409)
          .json({ success: false, message: "Email already exists" });
        return;
      }

      console.error("Create store failed:", error);
      res
        .status(500)
        .json({ success: false, message: "Internal server error" });
    }
  },
);

router.post<Record<string, never>, AuthResponse, LoginRequestBody>(
  "/login",
  async (
    req: Request<Record<string, never>, AuthResponse, LoginRequestBody>,
    res: Response<AuthResponse>,
  ): Promise<void> => {
    try {
      const email = toRequiredString(req.body.email)?.toLowerCase() ?? null;
      const { password } = req.body;

      if (!email || !isRequiredPassword(password)) {
        res
          .status(400)
          .json({ success: false, message: "All fields are mandatory" });
        return;
      }

      const user = await prisma.storeDetails.findUnique({
        where: {
          email,
        },
      });

      if (!user) {
        res.status(404).json({ success: false, message: "User not found" });
        return;
      }

      const isMatch = await bcrypt.compare(password, user.password);

      if (!isMatch) {
        res.status(401).json({ success: false, message: "Invalid password" });
        return;
      }

      const token = jwt.sign(
        {
          id: user.id,
          role: "store",
        },
        getJwtSecret(),
        {
          expiresIn: "1d",
        },
      );

      res.cookie("token", token, getTokenCookieOptions());

      res.status(200).json({
        success: true,
        message: "Login successful",
        data: {
          id: user.id,
          storeName: user.storeName,
          personName: user.personName,
          contact: user.contact,
          email: user.email,
        },
      });
    } catch (error) {
      console.error("Login failed:", error);
      res
        .status(500)
        .json({ success: false, message: "Internal Server Error" });
    }
  },
);

router.get<Record<string, never>, BasicResponse>(
  "/logout",
  (
    req: Request<Record<string, never>, BasicResponse>,
    res: Response<BasicResponse>,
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

router.get<Record<string, never>, AuthResponse>(
  "/me",
  authMiddleware,
  async (
    req: Request<Record<string, never>, AuthResponse>,
    res: Response<AuthResponse>,
  ): Promise<void> => {
    try {
      const id = req.user?.id;

      if (!id) {
        res.status(401).json({ success: false, message: "Unauthorized" });
        return;
      }

      const user = await prisma.storeDetails.findUnique({
        where: {
          id,
        },
      });

      if (!user) {
        res.status(404).json({ success: false, message: "User not found" });
        return;
      }

      res.status(200).json({
        success: true,
        message: "User fetched successfully",
        data: {
          id: user.id,
          storeName: user.storeName,
          personName: user.personName,
          contact: user.contact,
          email: user.email,
        },
      });
    } catch (error) {
      console.error("Fetch user failed:", error);
      res
        .status(500)
        .json({ success: false, message: "Internal Server Error" });
    }
  },
);

export default router;
