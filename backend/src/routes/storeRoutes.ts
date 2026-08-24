import express from "express";
import type { CookieOptions, Request, Response } from "express";
import { GetObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { Prisma as prisma } from "../libs/prisma.ts";
import {
  UserRole,
  type OrderStatus,
  type PaymentStatus,
} from "../generated/prisma/enums.ts";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { getJwtSecret } from "../config/jwt.ts";
import authMiddleware from "../middleware/authMiddleware.ts";

const router = express.Router();

const S3_REGION =
  process.env.S3_BUCKET_REGION ?? process.env.AWS_REGION ?? "ap-southeast-2";
const S3_BUCKET_NAME = process.env.S3_BUCKET_NAME ?? "prakshal-file";
const INVOICE_UPLOAD_PREFIX = "uploads/user-upload";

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


type CreateStoreRequestBody = {
  storeName?: unknown;
  personName?: unknown;
  contact?: unknown;
  gstNo?: unknown;
  address?: unknown;
  city?: unknown;
  state?: unknown;
  pincode?: unknown;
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

type EmptyParams = Record<string, never>;

type DownloadBillParams = {
  orderId: string;
};

type DownloadBillErrorResponse = {
  success: false;
  message: string;
};

type ApiListResponse<T> =
  | {
      success: true;
      message: string;
      data: T[];
    }
  | {
      success: false;
      message: string;
    };

type StockMedicineResponse = {
  id: string;
  productName: string;
  quantity: number;
  price: number;
  createdAt: string;
  updatedAt: string;
};

type BuyMedicineRequestBody = {
  medicineId?: unknown;
  quantity?: unknown;
  qauntity?: unknown;
  unitPrice?: unknown;
  totalPrice?: unknown;
};

type BuyMedicineResponseData = {
  orderId: string;
  orderNumber: string;
  totalAmount: number;
  item: {
    id: string;
    medicineId: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
  };
  medicine: StockMedicineResponse;
};

type BuyMedicineResponse = ApiResponse<BuyMedicineResponseData>;

type ShowOrderMedicineResponse = {
  id: string;
  medicineName: string;
  company: string;
  sellingPrice: number;
};

type ShowOrderItemResponse = {
  id: string;
  medicineId: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  medicine: ShowOrderMedicineResponse;
};

type ShowOrderBillResponse = {
  id: string;
  billNumber: string;
  subtotal: number;
  gst: number;
  grandTotal: number;
  createdAt: string;
};

type ShowOrderPaymentResponse = {
  status: PaymentStatus;
} | null;

type StoreOrderResponse = {
  id: string;
  orderNumber: string;
  totalAmount: number;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
  items: ShowOrderItemResponse[];
  bill: ShowOrderBillResponse | null;
  payment: ShowOrderPaymentResponse;
};

type ShowOrderResponse = ApiResponse<StoreOrderResponse[]>;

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

const createOrderNumber = (): string =>
  `ORD-${Date.now()}-${Math.floor(100000 + Math.random() * 900000)}`;

const areCurrencyValuesEqual = (firstValue: number, secondValue: number) =>
  Math.abs(firstValue - secondValue) <= 0.01;

const sanitizeFileName = (value: string): string =>
  value.replace(/[^a-zA-Z0-9_-]/g, "-");

const createInvoiceS3Key = (fileName: string): string =>
  `${INVOICE_UPLOAD_PREFIX}/${fileName}`;

const createBillPdfFileName = (billNumber: string): string =>
  `${sanitizeFileName(billNumber)}.pdf`;

type S3BodyWithByteArray = {
  transformToByteArray: () => Promise<Uint8Array>;
};

const hasTransformToByteArray = (
  body: unknown,
): body is S3BodyWithByteArray =>
  typeof body === "object" &&
  body !== null &&
  "transformToByteArray" in body &&
  typeof (body as { transformToByteArray?: unknown }).transformToByteArray ===
    "function";

const sendDownloadError = (
  res: Response<DownloadBillErrorResponse>,
  statusCode: number,
  message: string,
): void => {
  res.status(statusCode).json({ success: false, message });
};

const streamS3ObjectBody = async (
  body: unknown,
  res: Response<DownloadBillErrorResponse>,
): Promise<void> => {
  if (body instanceof Readable) {
    await pipeline(body, res);
    return;
  }

  if (hasTransformToByteArray(body)) {
    const bytes = await body.transformToByteArray();
    res.end(Buffer.from(bytes));
    return;
  }

  throw new Error("INVALID_S3_BODY");
};

const isMissingS3ObjectError = (error: unknown): boolean => {
  if (typeof error !== "object" || error === null) {
    return false;
  }

  const errorDetails = error as {
    name?: unknown;
    $metadata?: {
      httpStatusCode?: unknown;
    };
  };

  return (
    errorDetails.name === "NoSuchKey" ||
    errorDetails.name === "NotFound" ||
    errorDetails.$metadata?.httpStatusCode === 404
  );
};

const createStoreResponse = (user: {
  id: string;
  name: string;
  email: string;
  store: {
    storeName: string;
  } | null;
}): StoreResponse => ({
  id: user.id,
  storeName: user.store?.storeName ?? null,
  personName: user.name,
  contact: null,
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

const mapOrderToResponse = (order: {
  id: string;
  orderNumber: string;
  totalAmount: number;
  status: OrderStatus;
  createdAt: Date;
  updatedAt: Date;
  items: {
    id: string;
    medicineId: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
    medicine: ShowOrderMedicineResponse;
  }[];
  bill: {
    id: string;
    billNumber: string;
    subtotal: number;
    gst: number;
    grandTotal: number;
    createdAt: Date;
  } | null;
  payment: {
    status: PaymentStatus;
  } | null;
}): StoreOrderResponse => ({
  id: order.id,
  orderNumber: order.orderNumber,
  totalAmount: order.totalAmount,
  status: order.status,
  createdAt: order.createdAt.toISOString(),
  updatedAt: order.updatedAt.toISOString(),
  items: order.items.map((item) => ({
    id: item.id,
    medicineId: item.medicineId,
    quantity: item.quantity,
    unitPrice: item.unitPrice,
    totalPrice: item.totalPrice,
    medicine: item.medicine,
  })),
  bill: order.bill
    ? {
        id: order.bill.id,
        billNumber: order.bill.billNumber,
        subtotal: order.bill.subtotal,
        gst: order.bill.gst,
        grandTotal: order.bill.grandTotal,
        createdAt: order.bill.createdAt.toISOString(),
      }
    : null,
  payment: order.payment,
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
      const gstNo = toRequiredString(req.body.gstNo);
      const address = toRequiredString(req.body.address) ?? "Address not set";
      const city = toRequiredString(req.body.city) ?? "Unknown";
      const state = toRequiredString(req.body.state) ?? "Unknown";
      const pincode = toRequiredString(req.body.pincode) ?? "000000";
      const email = toRequiredString(req.body.email)?.toLowerCase() ?? null;
      const { password } = req.body;
      const confirmedPassword = req.body.confirmedPassword;
      if (
        !storeName ||
        !personName ||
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

      const user = await prisma.user.create({
        data: {
          name: personName,
          email,
          password: hash,
          role: UserRole.STORE_OWNER,
          verified_at: new Date(),
          store: {
            create: {
              storeName,
              gstNo,
              address,
              city,
              state,
              pincode,
            },
          },
        },
        include: {
          store: true,
        },
      });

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

      res.status(201).json({
        success: true,
        message: "Store created successfully",
        data: createStoreResponse(user),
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

      const user = await prisma.user.findUnique({
        where: {
          email,
        },
        include: {
          store: true,
        },
      });

      if (!user || !user.store || user.role !== UserRole.STORE_OWNER) {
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
          role: user.role,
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
        data: createStoreResponse(user),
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

      const user = await prisma.user.findUnique({
        where: {
          id,
        },
        include: {
          store: true,
        },
      });

      if (!user || !user.store || user.role !== UserRole.STORE_OWNER) {
        res.status(404).json({ success: false, message: "User not found" });
        return;
      }

      res.status(200).json({
        success: true,
        message: "User fetched successfully",
        data: createStoreResponse(user),
      });
    } catch (error) {
      console.error("Fetch user failed:", error);
      res
        .status(500)
        .json({ success: false, message: "Internal Server Error" });
    }
  },
);

router.get<EmptyParams, ApiListResponse<StockMedicineResponse>>(
  "/show-medicine",
  async (
    _req: Request<EmptyParams, ApiListResponse<StockMedicineResponse>>,
    res: Response<ApiListResponse<StockMedicineResponse>>,
  ): Promise<void> => {
    try {
      const showMedicine = await prisma.medicine.findMany({
        orderBy: {
          updatedAt: "desc",
        },
      });

      if (showMedicine.length === 0) {
        res
          .status(404)
          .json({ success: false, message: "Medicine not in stock" });
        return;
      }

      res.status(200).json({
        success: true,
        message: "Medicine fetched successfully",
        data: showMedicine.map(mapMedicineToStockResponse),
      });
    } catch (error) {
      console.error("Fetch medicine failed:", error);
      res
        .status(500)
        .json({ success: false, message: "Internal Server Error" });
    }
  },
);

router.post<EmptyParams, BuyMedicineResponse, BuyMedicineRequestBody>(
  "/buy-medicine",
  authMiddleware,
  async (
    req: Request<EmptyParams, BuyMedicineResponse, BuyMedicineRequestBody>,
    res: Response<BuyMedicineResponse>,
  ): Promise<void> => {
    try {
      const userId = req.user?.id;
      const medicineId = toRequiredString(req.body.medicineId);
      const quantity = toRequiredPositiveInteger(
        req.body.quantity ?? req.body.qauntity,
      );
      const unitPrice = toRequiredNumber(req.body.unitPrice);
      const requestedTotalPrice = toRequiredNumber(req.body.totalPrice);

      if (!userId) {
        sendError(res, 401, "Unauthorized");
        return;
      }

      if (
        !medicineId ||
        quantity === null ||
        unitPrice === null ||
        unitPrice < 0 ||
        requestedTotalPrice === null ||
        requestedTotalPrice < 0
      ) {
        sendError(
          res,
          400,
          "Medicine, quantity, unit price, and total price are mandatory",
        );
        return;
      }

      const totalPrice = Number((quantity * unitPrice).toFixed(2));

      if (!areCurrencyValuesEqual(requestedTotalPrice, totalPrice)) {
        sendError(
          res,
          400,
          "Total price does not match quantity and unit price",
        );
        return;
      }

      const store = await prisma.store.findUnique({
        where: {
          userId,
        },
      });

      if (!store) {
        sendError(res, 404, "Store not found");
        return;
      }

      const medicine = await prisma.medicine.findUnique({
        where: {
          id: medicineId,
        },
      });

      if (!medicine) {
        sendError(res, 404, "Medicine not found");
        return;
      }

      if (medicine.stock < quantity) {
        sendError(res, 409, "Requested quantity is not available");
        return;
      }

      const buyMedicine = await prisma.$transaction(async (transaction) => {
        const stockUpdate = await transaction.medicine.updateMany({
          where: {
            id: medicineId,
            stock: {
              gte: quantity,
            },
          },
          data: {
            stock: {
              decrement: quantity,
            },
          },
        });

        if (stockUpdate.count === 0) {
          throw new Error("INSUFFICIENT_STOCK");
        }

        const order = await transaction.order.create({
          data: {
            orderNumber: createOrderNumber(),
            storeId: store.id,
            totalAmount: totalPrice,
          },
        });

        const orderItem = await transaction.orderItem.create({
          data: {
            orderId: order.id,
            medicineId,
            quantity,
            unitPrice,
            totalPrice,
          },
        });

        const updatedMedicine = await transaction.medicine.findUniqueOrThrow({
          where: {
            id: medicineId,
          },
        });

        return {
          order,
          orderItem,
          updatedMedicine,
        };
      });

      sendSuccess(res, 201, "Ordered successfully", {
        orderId: buyMedicine.order.id,
        orderNumber: buyMedicine.order.orderNumber,
        totalAmount: buyMedicine.order.totalAmount,
        item: {
          id: buyMedicine.orderItem.id,
          medicineId: buyMedicine.orderItem.medicineId,
          quantity: buyMedicine.orderItem.quantity,
          unitPrice: buyMedicine.orderItem.unitPrice,
          totalPrice: buyMedicine.orderItem.totalPrice,
        },
        medicine: mapMedicineToStockResponse(buyMedicine.updatedMedicine),
      });
    } catch (error) {
      if (error instanceof Error && error.message === "INSUFFICIENT_STOCK") {
        sendError(res, 409, "Requested quantity is not available");
        return;
      }

      console.log("Buy medicine failed:", error);
      sendError(res, 500, "Internal Server Error");
    }
  },
);

router.get<EmptyParams, ShowOrderResponse>(
  "/show-order",
  authMiddleware,
  async (
    req: Request<EmptyParams, ShowOrderResponse>,
    res: Response<ShowOrderResponse>,
  ): Promise<void> => {
    try {
      const userId = req.user?.id;

      if (!userId) {
        sendError(res, 401, "Unauthorized");
        return;
      }

      const store = await prisma.store.findUnique({
        where: {
          userId,
        },
        select: {
          id: true,
        },
      });

      if (!store) {
        sendError(res, 404, "Store not found");
        return;
      }

      const orders = await prisma.order.findMany({
        where: {
          storeId: store.id,
        },
        include: {
          items: {
            include: {
              medicine: {
                select: {
                  id: true,
                  medicineName: true,
                  company: true,
                  sellingPrice: true,
                },
              },
            },
          },
          bill: {
            select: {
              id: true,
              billNumber: true,
              subtotal: true,
              gst: true,
              grandTotal: true,
              createdAt: true,
            },
          },
          payment: {
            select: {
              status: true,
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
      });

      sendSuccess(
        res,
        200,
        "Orders fetched successfully",
        orders.map(mapOrderToResponse),
      );
    } catch (error) {
      console.log("Show Order Of medicine Failed", error);
      sendError(res, 500, "Internal Server Error");
    }
  },
);

router.get<DownloadBillParams, DownloadBillErrorResponse>(
  "/download-bill/:orderId",
  authMiddleware,
  async (
    req: Request<DownloadBillParams, DownloadBillErrorResponse>,
    res: Response<DownloadBillErrorResponse>,
  ): Promise<void> => {
    try {
      const userId = req.user?.id;
      const orderId = toRequiredString(req.params.orderId);

      if (!userId) {
        sendDownloadError(res, 401, "Unauthorized");
        return;
      }

      if (!orderId) {
        sendDownloadError(res, 400, "Order id is mandatory");
        return;
      }

      const bill = await prisma.bill.findFirst({
        where: {
          orderId,
          order: {
            store: {
              userId,
            },
          },
        },
        select: {
          billNumber: true,
        },
      });

      if (!bill) {
        sendDownloadError(res, 404, "Bill not found");
        return;
      }

      const fileName = createBillPdfFileName(bill.billNumber);
      const key = createInvoiceS3Key(fileName);
      const s3Object = await s3Client.send(
        new GetObjectCommand({
          Bucket: S3_BUCKET_NAME,
          Key: key,
          ResponseContentDisposition: `attachment; filename="${fileName}"`,
          ResponseContentType: "application/pdf",
        }),
      );

      if (!s3Object.Body) {
        sendDownloadError(res, 502, "Bill PDF could not be downloaded");
        return;
      }

      res.setHeader("Content-Type", s3Object.ContentType ?? "application/pdf");
      res.setHeader("Content-Disposition", `attachment; filename="${fileName}"`);

      if (typeof s3Object.ContentLength === "number") {
        res.setHeader("Content-Length", s3Object.ContentLength.toString());
      }

      await streamS3ObjectBody(s3Object.Body, res);
    } catch (error) {
      if (res.headersSent) {
        res.destroy(error instanceof Error ? error : undefined);
        return;
      }

      if (isMissingS3ObjectError(error)) {
        sendDownloadError(res, 404, "Bill PDF not found in storage");
        return;
      }

      console.error("Download bill PDF failed:", error);
      sendDownloadError(res, 500, "Internal Server Error");
    }
  },
);

export default router;
