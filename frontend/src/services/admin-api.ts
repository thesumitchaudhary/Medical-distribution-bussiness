import axios from "axios";
import api from "../lib/api";

export type RegisterAdminParams = {
  adminName: string;
  email: string;
  password: string;
  confirmedPassword: string;
};

export type LoginAdminParams = {
  email: string;
  password: string;
};

export type VerifyAdminOtpParams = {
  email: string;
  otp: string;
};

export type AddMedicineParams = {
  productName: string;
  quantity: number;
  price: number;
  medicineName?: string;
  company?: string;
  batchNo?: string;
  mrp?: number;
  sellingPrice?: number;
  stock?: number;
  expiryDate?: string;
};

export type UpdateOrderStatusParams = {
  id: string;
  status: StoreOrderStatus;
};

export type GenerateBillParams = {
  orderId: string;
};

type UpdateOrderStatusPayload = Pick<UpdateOrderStatusParams, "status">;

export type AdminResponse = {
  id: string;
  adminName: string;
  email: string;
};

export type StockMedicineResponse = {
  id: string;
  productName: string;
  quantity: number;
  price: number;
  createdAt: string;
  updatedAt: string;
};

export type StoreOrderStatus =
  | "PENDING"
  | "ACCEPTED"
  | "REJECTED"
  | "PROCESSING"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED";

export type StoreOrderJoinResponse = {
  id: string;
  orderNumber: string;
  storeId: string;
  store: {
    id: string;
    storeName: string;
  };
  totalAmount: number;
  status: StoreOrderStatus;
  createdAt: string;
  updatedAt: string;
};

export type StoreOrderMedicineJoinResponse = {
  id: string;
  medicineName: string;
  company: string;
  sellingPrice: number;
};

export type StoreOrderItemJoinResponse = {
  id: string;
  orderId: string;
  medicineId: string;
  medicine: StoreOrderMedicineJoinResponse;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  order: StoreOrderJoinResponse;
};

export type UpdateOrderStatusResponseData = {
  id: string;
  status: StoreOrderStatus;
  invoice?: GeneratedBillResponseData;
};

export type UploadedBillObjectResponse = {
  bucket: string;
  key: string;
  url: string;
};

export type GeneratedBillResponseData = {
  billId: string;
  billNumber: string;
  fileName: string;
  filePath: string;
  s3: UploadedBillObjectResponse;
  subtotal: number;
  gst: number;
  grandTotal: number;
};

export type ApiResponse<T> =
  | {
      success: true;
      message: string;
      data: T;
    }
  | {
      success: false;
      message: string;
    };

export type CreateAdminResponse = ApiResponse<AdminResponse>;
export type LoginAdminResponse = ApiResponse<AdminResponse>;
export type VerifyAdminOtpResponse = ApiResponse<AdminResponse>;
export type CurrentAdminResponse = ApiResponse<AdminResponse>;
export type AddMedicineResponse = ApiResponse<StockMedicineResponse>;
export type ShowStockResponse = ApiResponse<StockMedicineResponse[]>;
export type ShowStoreOrderResponse = ApiResponse<StoreOrderItemJoinResponse[]>;
export type UpdateOrderStatusResponse =
  ApiResponse<UpdateOrderStatusResponseData>;
export type GenerateBillResponse = ApiResponse<GeneratedBillResponseData>;

type AdminApiPath =
  | "/admin/create-admin"
  | "/admin/login-admin"
  | "/admin/verify-otp"
  | "/admin/add-medicine";
type AdminGetApiPath =
  | "/admin/show-stock"
  | "/admin/show-store-order"
  | "/admin/me";
type AdminPutApiPath = `/admin/update-order/${string}`;

const postAdminApi = async <TResponse, TPayload>(
  path: AdminApiPath,
  payload: TPayload,
  failureLabel: string,
): Promise<TResponse> => {
  try {
    return await api.post<TResponse>(path, payload);
  } catch (error) {
    const response = axios.isAxiosError(error) ? error.response : undefined;

    console.log(failureLabel, {
      message: error instanceof Error ? error.message : "Unknown error",
      status: response?.status,
      data: response?.data,
      isNetworkError: !response,
    });
    throw error;
  }
};

const getAdminApi = async <TResponse>(
  path: AdminGetApiPath,
  failureLabel: string,
): Promise<TResponse> => {
  try {
    return await api.get<TResponse>(path);
  } catch (error) {
    const response = axios.isAxiosError(error) ? error.response : undefined;

    console.log(failureLabel, {
      message: error instanceof Error ? error.message : "Unknown error",
      status: response?.status,
      data: response?.data,
      isNetworkError: !response,
    });
    throw error;
  }
};

const putAdminApi = async <TResponse, TPayload>(
  path: AdminPutApiPath,
  payload: TPayload,
  failureLabel: string,
): Promise<TResponse> => {
  try {
    return await api.put<TResponse>(path, payload);
  } catch (error) {
    const response = axios.isAxiosError(error) ? error.response : undefined;

    console.log(failureLabel, {
      message: error instanceof Error ? error.message : "Unknown error",
      status: response?.status,
      data: response?.data,
      isNetworkError: !response,
    });
    throw error;
  }
};

export const registerAdmin = async (
  params: RegisterAdminParams,
): Promise<CreateAdminResponse> =>
  postAdminApi<CreateAdminResponse, RegisterAdminParams>(
    "/admin/create-admin",
    params,
    "Admin registration failed:",
  );

export const loginAdmin = async ({
  email,
  password,
}: LoginAdminParams): Promise<LoginAdminResponse> =>
  postAdminApi<LoginAdminResponse, LoginAdminParams>(
    "/admin/login-admin",
    { email, password },
    "Admin login failed:",
  );

export const verifyAdminOtp = async ({
  email,
  otp,
}: VerifyAdminOtpParams): Promise<VerifyAdminOtpResponse> =>
  postAdminApi<VerifyAdminOtpResponse, VerifyAdminOtpParams>(
    "/admin/verify-otp",
    { email, otp },
    "Admin OTP verification failed:",
  );

export const addMedicine = async ({
  productName,
  quantity,
  price,
  medicineName = productName,
  stock = quantity,
  sellingPrice = price,
  mrp = price,
  company,
  batchNo,
  expiryDate,
}: AddMedicineParams): Promise<AddMedicineResponse> =>
  postAdminApi<AddMedicineResponse, AddMedicineParams>(
    "/admin/add-medicine",
    {
      productName,
      medicineName,
      quantity,
      stock,
      price,
      sellingPrice,
      mrp,
      company,
      batchNo,
      expiryDate,
    },
    "Add medicine failed:",
  );

export const showStock = async <
  TResponse = ShowStockResponse,
>(): Promise<TResponse> =>
  getAdminApi<TResponse>("/admin/show-stock", "Show stock failed:");

export const showStoreOrder = async <
  TResponse = ShowStoreOrderResponse,
>(): Promise<TResponse> =>
  getAdminApi<TResponse>(
    "/admin/show-store-order",
    "Show store orders failed:",
  );

export const getCurrentAdmin = async <
  TResponse = CurrentAdminResponse,
>(): Promise<TResponse> =>
  getAdminApi<TResponse>("/admin/me", "Fetch admin account failed:");

export const updateStatusOfOrder = async <
  TResponse = UpdateOrderStatusResponse,
>({
  id,
  status,
}: UpdateOrderStatusParams): Promise<TResponse> =>
  putAdminApi<TResponse, UpdateOrderStatusPayload>(
    `/admin/update-order/${encodeURIComponent(id)}`,
    { status },
    "Order update status failed:",
  );  

export const generateBill = async <TResponse = GenerateBillResponse>({
  orderId,
}: GenerateBillParams): Promise<TResponse> => {
  try {
    const response = await api.post<TResponse>("/admin/generate-bill", {
      orderId,
    });

    return response;
  } catch (error) {
    console.log("Failed to generate file", error);
    throw error;
  }
};

export const AddMedicine = addMedicine;
export const ShowStock = showStock;
export const ShowStoreOrder = showStoreOrder;
export const UpdateStatusOfOrder = updateStatusOfOrder;
export const GetCurrentAdmin = getCurrentAdmin;
export const RegisterAdmin = registerAdmin;
export const LoginAdmin = loginAdmin;
export const VerifyAdminOtp = verifyAdminOtp;
export const GenerateBill = generateBill;
