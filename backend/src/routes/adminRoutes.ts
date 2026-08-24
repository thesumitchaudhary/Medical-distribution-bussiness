import "../config/env.ts";
import express from "express";
import type { CookieOptions, Request, Response } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { Prisma as prisma } from "../libs/prisma.ts";
import { generateInvoice } from "../libs/generateInvoice.ts";
import type { GeneratedInvoice } from "../libs/generateInvoice.ts";
import {
  OrderStatus,
  PaymentStatus,
  UserRole,
  type OrderStatus as OrderStatusType,
} from "../generated/prisma/enums.ts";
import type { Prisma as PrismaTypes } from "../generated/prisma/client.ts";
import type { OrderItemFindManyArgs } from "../generated/prisma/models.ts";
import { SendverificationCode } from "../helper/sendVerificationMail.ts";
import authMiddleware from "../middleware/authMiddleware.ts";

import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const router = express.Router();

const S3_REGION =
  process.env.S3_BUCKET_REGION ?? process.env.AWS_REGION ?? "ap-southeast-2";
const S3_BUCKET_NAME = process.env.S3_BUCKET_NAME ?? "prakshal-file";
const INVOICE_UPLOAD_PREFIX = "uploads/user-upload";
const SIGNED_INVOICE_URL_EXPIRES_IN = 60 * 60;

const getRequiredEnv = (name: string): string => {
  const value = process.env[name]?.trim();

  if (!value) {
    throw new Error(`${name} is missing`);
  }

  return value;
};

const s3Client = new S3Client({
  region: S3_REGION,
  credentials: {
    accessKeyId: getRequiredEnv("ACCESS_KEY"),
    secretAccessKey: getRequiredEnv("SECRET_ACCESS_KEY"),
  },
});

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
  medicineName?: unknown;
  company?: unknown;
  batchNo?: unknown;
  mrp?: unknown;
  sellingPrice?: unknown;
  stock?: unknown;
  quantity?: unknown;
  price?: unknown;
  expiryDate?: unknown;
};

type EmptyParams = Record<string, never>;

type UpdateOrderParams = {
  id: string;
};

type UpdateOrderStatusRequestBody = {
  status?: unknown;
};

type GenerateInvoiceRequestBody = {
  orderId?: unknown;
  id?: unknown;
};

type AdminResponse = {
  id: string;
  adminName: string;
  email: string;
};

type StockMedicineResponse = {
  id: string;
  productName: string;
  quantity: number;
  price: number;
  createdAt: string;
  updatedAt: string;
};

type StoreOrderJoinResponse = {
  id: string;
  orderNumber: string;
  storeId: string;
  store: {
    id: string;
    storeName: string;
  };
  totalAmount: number;
  status: OrderStatusType;
  createdAt: string;
  updatedAt: string;
};

type StoreOrderMedicineJoinResponse = {
  id: string;
  medicineName: string;
  company: string;
  sellingPrice: number;
};

type StoreOrderItemJoinResponse = {
  id: string;
  orderId: string;
  medicineId: string;
  medicine: StoreOrderMedicineJoinResponse;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  order: StoreOrderJoinResponse;
};

type UpdateOrderStatusResponseData = {
  id: string;
  status: OrderStatusType;
  invoice?: GeneratedOrderInvoiceResponse;
};

type GeneratedOrderInvoiceResponse = {
  billId: string;
  billNumber: string;
  fileName: string;
  filePath: string;
  s3: UploadedInvoiceObjectResponse;
  subtotal: number;
  gst: number;
  grandTotal: number;
};

type UploadedInvoiceObjectResponse = {
  bucket: string;
  key: string;
  url: string;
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
type ShowStoreOrderResponse = ApiResponse<StoreOrderItemJoinResponse[]>;
type UpdateOrderStatusResponse = ApiResponse<UpdateOrderStatusResponseData>;
type GenerateInvoiceResponse = ApiResponse<GeneratedOrderInvoiceResponse>;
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

const isOrderStatus = (value: unknown): value is OrderStatusType =>
  typeof value === "string" &&
  (Object.values(OrderStatus) as OrderStatusType[]).includes(
    value as OrderStatusType,
  );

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

const UNVERIFIED_DATE = new Date(0);

const toRequiredDate = (value: unknown): Date | null => {
  if (value instanceof Date && Number.isFinite(value.getTime())) {
    return value;
  }

  if (typeof value !== "string" || value.trim().length === 0) {
    return null;
  }

  const date = new Date(value);

  return Number.isFinite(date.getTime()) ? date : null;
};

const createAdminResponse = (user: {
  id: string;
  name: string;
  email: string;
}): AdminResponse => ({
  id: user.id,
  adminName: user.name,
  email: user.email,
});

const mapMedicineToStockResponse = (medicine: {
  id: string;
  medicineName: string;
  sellingPrice: number;
  stock: number;
  createdAt: Date;
  updatedAt: Date;
}): StockMedicineResponse => ({
  id: medicine.id,
  productName: medicine.medicineName,
  quantity: medicine.stock,
  price: medicine.sellingPrice,
  createdAt: medicine.createdAt.toISOString(),
  updatedAt: medicine.updatedAt.toISOString(),
});

const findOrderItems = <TArgs extends OrderItemFindManyArgs>(
  args: PrismaTypes.SelectSubset<TArgs, OrderItemFindManyArgs>,
) => prisma.orderItem.findMany<TArgs>(args);

const mapOrderItemToJoinResponse = (orderItem: {
  id: string;
  orderId: string;
  medicineId: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  order: {
    id: string;
    orderNumber: string;
    storeId: string;
    store: {
      id: string;
      storeName: string;
    };
    totalAmount: number;
    status: OrderStatusType;
    createdAt: Date;
    updatedAt: Date;
  };
  medicine: {
    id: string;
    medicineName: string;
    company: string;
    sellingPrice: number;
  };
}): StoreOrderItemJoinResponse => ({
  id: orderItem.id,
  orderId: orderItem.orderId,
  medicineId: orderItem.medicineId,
  medicine: orderItem.medicine,
  quantity: orderItem.quantity,
  unitPrice: orderItem.unitPrice,
  totalPrice: orderItem.totalPrice,
  order: {
    id: orderItem.order.id,
    orderNumber: orderItem.order.orderNumber,
    storeId: orderItem.order.storeId,
    store: orderItem.order.store,
    totalAmount: orderItem.order.totalAmount,
    status: orderItem.order.status,
    createdAt: orderItem.order.createdAt.toISOString(),
    updatedAt: orderItem.order.updatedAt.toISOString(),
  },
});

const roundCurrency = (value: number): number => Number(value.toFixed(2));

const formatDisplayDate = (date: Date): string =>
  new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);

const formatEnumLabel = (value: string): string =>
  value
    .toLowerCase()
    .split("_")
    .map((word) => `${word.charAt(0).toUpperCase()}${word.slice(1)}`)
    .join(" ");

const createBillNumber = (orderNumber: string): string =>
  `INV-${orderNumber.replace(/^ORD-/, "").replace(/[^a-zA-Z0-9-]/g, "-")}`;

const buildStoreAddress = (store: {
  address: string;
  city: string;
  state: string;
  pincode: string;
  gstNo: string | null;
}): string[] =>
  [
    store.address,
    `${store.city}, ${store.state} ${store.pincode}`,
    store.gstNo ? `GST: ${store.gstNo}` : null,
  ].filter((line): line is string => Boolean(line));

const createInvoiceS3Key = (fileName: string): string =>
  `${INVOICE_UPLOAD_PREFIX}/${fileName}`;

const uploadInvoiceToS3 = async (
  invoice: GeneratedInvoice,
): Promise<UploadedInvoiceObjectResponse> => {
  const key = createInvoiceS3Key(invoice.fileName);

  await s3Client.send(
    new PutObjectCommand({
      Bucket: S3_BUCKET_NAME,
      Key: key,
      Body: Buffer.from(invoice.pdfBytes),
      ContentType: "application/pdf",
      ContentDisposition: `inline; filename="${invoice.fileName}"`,
    }),
  );

  const url = await getSignedUrl(
    s3Client,
    new GetObjectCommand({
      Bucket: S3_BUCKET_NAME,
      Key: key,
      ResponseContentDisposition: `inline; filename="${invoice.fileName}"`,
      ResponseContentType: "application/pdf",
    }),
    {
      expiresIn: SIGNED_INVOICE_URL_EXPIRES_IN,
    },
  );

  return {
    bucket: S3_BUCKET_NAME,
    key,
    url,
  };
};

const generateInvoiceForAcceptedOrder = async (
  orderId: string,
): Promise<GeneratedOrderInvoiceResponse> => {
  const order = await prisma.order.findUnique({
    where: {
      id: orderId,
    },
    include: {
      store: {
        include: {
          user: {
            select: {
              email: true,
            },
          },
        },
      },
      items: {
        include: {
          medicine: {
            select: {
              medicineName: true,
            },
          },
        },
      },
      payment: {
        select: {
          status: true,
        },
      },
    },
  });

  if (!order) {
    throw new Error("ORDER_NOT_FOUND");
  }

  if (order.status !== OrderStatus.ACCEPTED) {
    throw new Error("ORDER_NOT_ACCEPTED");
  }

  if (order.items.length === 0) {
    throw new Error("ORDER_HAS_NO_ITEMS");
  }

  const subtotal = roundCurrency(
    order.items.reduce((sum, item) => sum + item.totalPrice, 0),
  );
  const gst = 0;
  const grandTotal = roundCurrency(order.totalAmount || subtotal + gst);
  const billNumber = createBillNumber(order.orderNumber);

  const bill = await prisma.bill.upsert({
    where: {
      orderId: order.id,
    },
    update: {
      subtotal,
      gst,
      grandTotal,
    },
    create: {
      orderId: order.id,
      billNumber,
      subtotal,
      gst,
      grandTotal,
    },
  });

  const invoice = await generateInvoice({
    invoiceNo: bill.billNumber,
    customerName: order.store.storeName,
    customerEmail: order.store.user.email,
    customerAddress: buildStoreAddress(order.store),
    orderDate: formatDisplayDate(order.createdAt),
    paymentStatus: formatEnumLabel(
      order.payment?.status ?? PaymentStatus.PENDING,
    ),
    items: order.items.map((item) => ({
      name: item.medicine.medicineName,
      price: item.unitPrice,
      quantity: item.quantity,
      total: item.totalPrice,
    })),
    subtotal: bill.subtotal,
    gst: bill.gst,
    grandTotal: bill.grandTotal,
  });
  const uploadedInvoice = await uploadInvoiceToS3(invoice);

  return {
    billId: bill.id,
    billNumber: bill.billNumber,
    fileName: invoice.fileName,
    filePath: invoice.filePath,
    s3: uploadedInvoice,
    subtotal: bill.subtotal,
    gst: bill.gst,
    grandTotal: bill.grandTotal,
  };
};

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
      const name = toRequiredString(req.body.adminName);
      const email = toRequiredString(req.body.email)?.toLowerCase() ?? null;
      const { password } = req.body;
      const confirmedPassword = req.body.confirmedPassword;

      if (
        !name ||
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

      const user = await prisma.user.create({
        data: {
          name,
          email,
          password: hash,
          role: UserRole.ADMIN,
          emailOtp: otp,
          otpExpiresAt: expiresAt,
          verified_at: UNVERIFIED_DATE,
          admin: {
            create: {},
          },
        },
      });

      await SendverificationCode(email, otp);

      const token = jwt.sign(
        {
          id: user.id,
          role: user.role,
        },
        getJwtSecret(),
        {
          expiresIn: "1d",
        },
      );

      res.cookie("token", token, getTokenCookieOptions());

      sendSuccess(
        res,
        201,
        "Admin created successfully",
        createAdminResponse(user),
      );
    } catch (error) {
      if (isPrismaUniqueError(error)) {
        sendError(res, 409, "Email already exists");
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

      const user = await prisma.user.findUnique({
        where: {
          email,
        },
        include: {
          admin: true,
        },
      });

      if (!user || !user.admin || user.role !== UserRole.ADMIN) {
        sendError(res, 404, "Admin not found");
        return;
      }

      if (user.emailOtp !== otp) {
        sendError(res, 401, "Invalid OTP");
        return;
      }

      if (!user.otpExpiresAt || user.otpExpiresAt < new Date()) {
        sendError(res, 410, "OTP expired");
        return;
      }

      const verifiedUser = await prisma.user.update({
        where: {
          id: user.id,
        },
        data: {
          emailOtp: null,
          otpExpiresAt: null,
          verified_at: new Date(),
        },
      });

      sendSuccess(
        res,
        200,
        "OTP verified successfully",
        createAdminResponse(verifiedUser),
      );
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

      const user = await prisma.user.findUnique({
        where: {
          email,
        },
        include: {
          admin: true,
        },
      });

      if (!user || !user.admin || user.role !== UserRole.ADMIN) {
        sendError(res, 404, "Admin not found");
        return;
      }

      const isMatch = await bcrypt.compare(password, user.password);

      if (!isMatch) {
        sendError(res, 401, "Invalid password");
        return;
      }

      const token = jwt.sign(
        {
          id: user.id,
          role: user.role,
        },
        getJwtSecret(),
        {
          expiresIn: "1d",
        },
      );

      res.cookie("token", token, getTokenCookieOptions());

      sendSuccess(res, 200, "Login successful", createAdminResponse(user));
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
      const userId = req.user?.id;

      if (!userId) {
        sendError(res, 401, "Unauthorized");
        return;
      }

      const user = await prisma.user.findUnique({
        where: {
          id: userId,
        },
        include: {
          admin: true,
        },
      });

      if (!user || !user.admin || user.role !== UserRole.ADMIN) {
        sendError(res, 404, "Admin not found");
        return;
      }

      sendSuccess(
        res,
        200,
        "Admin fetched successfully",
        createAdminResponse(user),
      );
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
      const userId = req.user?.id;
      const productName =
        toRequiredString(req.body.medicineName) ??
        toRequiredString(req.body.productName);
      const quantity =
        toRequiredPositiveInteger(req.body.stock) ??
        toRequiredPositiveInteger(req.body.quantity);
      const price =
        toRequiredNumber(req.body.sellingPrice) ??
        toRequiredNumber(req.body.price);
      const mrp = toRequiredNumber(req.body.mrp) ?? price;
      const company = toRequiredString(req.body.company) ?? "Unknown";
      const batchNo = toRequiredString(req.body.batchNo) ?? "MANUAL";
      const expiryDate =
        toRequiredDate(req.body.expiryDate) ??
        new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);

      if (!userId) {
        sendError(res, 401, "Unauthorized");
        return;
      }

      if (
        !productName ||
        quantity === null ||
        price === null ||
        price < 0 ||
        mrp === null ||
        mrp < 0
      ) {
        sendError(res, 400, "Product name, quantity, and price are mandatory");
        return;
      }

      const admin = await prisma.admin.findUnique({
        where: {
          userId,
        },
      });

      if (!admin) {
        sendError(res, 404, "Admin is not available");
        return;
      }

      const addMedicine = await prisma.medicine.create({
        data: {
          adminId: admin.id,
          medicineName: productName,
          company,
          batchNo,
          mrp,
          sellingPrice: price,
          stock: quantity,
          expiryDate,
        },
      });

      sendSuccess(
        res,
        201,
        "Medicine added successfully",
        mapMedicineToStockResponse(addMedicine),
      );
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
      const userId = req.user?.id;

      if (!userId) {
        sendError(res, 401, "Unauthorized");
        return;
      }

      const admin = await prisma.admin.findUnique({
        where: {
          userId,
        },
      });

      if (!admin) {
        sendError(res, 404, "Admin is not available");
        return;
      }

      const showStock = await prisma.medicine.findMany({
        where: {
          adminId: admin.id,
        },
        orderBy: {
          updatedAt: "desc",
        },
      });

      sendSuccess(
        res,
        200,
        "Stock shown successfully",
        showStock.map(mapMedicineToStockResponse),
      );
    } catch (error) {
      console.error("Show Stock Failed:", error);
      sendError(res, 500, "Internal Server Error");
    }
  },
);

router.get<EmptyParams, ShowStoreOrderResponse>(
  "/show-store-order",
  authMiddleware,
  async (
    _req: Request<EmptyParams, ShowStoreOrderResponse>,
    res: Response<ShowStoreOrderResponse>,
  ): Promise<void> => {
    try {
      const orderItems = await findOrderItems({
        include: {
          medicine: {
            select: {
              id: true,
              medicineName: true,
              company: true,
              sellingPrice: true,
            },
          },
          order: {
            select: {
              id: true,
              orderNumber: true,
              storeId: true,
              store: {
                select: {
                  id: true,
                  storeName: true,
                },
              },
              totalAmount: true,
              status: true,
              createdAt: true,
              updatedAt: true,
            },
          },
        },
        orderBy: {
          order: {
            createdAt: "desc",
          },
        },
      });

      sendSuccess(
        res,
        200,
        "Store orders fetched successfully",
        orderItems.map(mapOrderItemToJoinResponse),
      );
    } catch (error) {
      console.error("Show store orders failed:", error);
      sendError(res, 500, "Internal Server Error");
    }
  },
);

router.put<
  UpdateOrderParams,
  UpdateOrderStatusResponse,
  UpdateOrderStatusRequestBody
>(
  "/update-order/:id",
  authMiddleware,
  async (
    req: Request<
      UpdateOrderParams,
      UpdateOrderStatusResponse,
      UpdateOrderStatusRequestBody
    >,
    res: Response<UpdateOrderStatusResponse>,
  ): Promise<void> => {
    try {
      const { id } = req.params;
      const { status } = req.body;

      if (!isOrderStatus(status)) {
        sendError(res, 400, "Invalid order status");
        return;
      }

      const updatedOrder = await prisma.order.update({
        where: {
          id,
        },
        data: {
          status,
        },
        select: {
          id: true,
          status: true,
        },
      });

      const invoice =
        updatedOrder.status === OrderStatus.ACCEPTED
          ? await generateInvoiceForAcceptedOrder(updatedOrder.id)
          : undefined;

      sendSuccess(res, 200, "Order status updated successfully", {
        ...updatedOrder,
        ...(invoice ? { invoice } : {}),
      });
    } catch (error) {
      console.error("Update order status failed:", error);
      sendError(res, 500, "Internal Server Error");
    }
  },
);

router.post<EmptyParams, GenerateInvoiceResponse, GenerateInvoiceRequestBody>(
  "/generate-bill",
  authMiddleware,
  async (
    req: Request<
      EmptyParams,
      GenerateInvoiceResponse,
      GenerateInvoiceRequestBody
    >,
    res: Response<GenerateInvoiceResponse>,
  ): Promise<void> => {
    try {
      const orderId = toRequiredString(req.body.orderId ?? req.body.id);

      if (!orderId) {
        sendError(res, 400, "Order id is mandatory");
        return;
      }

      const invoice = await generateInvoiceForAcceptedOrder(orderId);

      sendSuccess(res, 201, "Invoice generated successfully", invoice);
    } catch (error) {
      if (error instanceof Error && error.message === "ORDER_NOT_FOUND") {
        sendError(res, 404, "Order not found");
        return;
      }

      if (error instanceof Error && error.message === "ORDER_NOT_ACCEPTED") {
        sendError(
          res,
          409,
          "Invoice can be generated only after order is accepted",
        );
        return;
      }

      if (error instanceof Error && error.message === "ORDER_HAS_NO_ITEMS") {
        sendError(res, 409, "Order has no items");
        return;
      }

      console.error("Generate invoice failed:", error);
      sendError(res, 500, "Internal Server Error");
    }
  },
);

export default router;
