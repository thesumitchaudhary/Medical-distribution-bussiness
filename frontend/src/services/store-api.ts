import axios from "axios";
import api from "../lib/api";

export type RegisterStoreParams = {
  storeName: string;
  personName: string;
  contact: string;
  email: string;
  password: string;
  confirmedPassword: string;
};

export type LoginStoreParams = Pick<RegisterStoreParams, "email" | "password">;

export type StoreResponse = {
  id: string;
  storeName: string | null;
  personName: string | null;
  contact: string | null;
  email: string;
};

export type CreateStoreResponse =
  | {
      success: true;
      message: string;
      data: StoreResponse;
    }
  | {
      success: false;
      message: string;
    };

export type LoginStoreResponse = CreateStoreResponse;
export type CurrentStoreResponse = CreateStoreResponse;

export type LogoutStoreResponse = {
  success: boolean;
  message: string;
};

export type StockMedicineResponse = {
  id: string;
  productName: string;
  quantity: number;
  price: number;
  createdAt: string;
  updatedAt: string;
};

export type BuyMedicineParams = {
  medicineId: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
};

export type DownloadBillPdfParams = {
  orderId: string;
};

export type BuyMedicineResponseData = {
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

export type StoreOrderStatus =
  | "PENDING"
  | "ACCEPTED"
  | "REJECTED"
  | "PROCESSING"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED";

export type StoreOrderMedicineResponse = {
  id: string;
  medicineName: string;
  company: string;
  sellingPrice: number;
};

export type StoreOrderItemResponse = {
  id: string;
  medicineId: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  medicine: StoreOrderMedicineResponse;
};

export type StoreOrderResponse = {
  id: string;
  orderNumber: string;
  totalAmount: number;
  status: StoreOrderStatus;
  createdAt: string;
  updatedAt: string;
  items: StoreOrderItemResponse[];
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

export type ApiListResponse<T> =
  | {
      success: true;
      message: string;
      data: T[];
    }
  | {
      success: false;
      message: string;
    };

export type AvailableMedicineResponse = ApiListResponse<StockMedicineResponse>;
export type BuyMedicineResponse = ApiResponse<BuyMedicineResponseData>;
export type ShowOrderResponse = ApiResponse<StoreOrderResponse[]>;

type StoreApiPath = "/create-store" | "/login" | "/buy-medicine";
type StoreGetApiPath = "/logout" | "/me" | "/show-medicine" | "/show-order";

const postStoreApi = async <TResponse, TPayload>(
  path: StoreApiPath,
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

const getStoreApi = async <TResponse>(
  path: StoreGetApiPath,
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

export const registerStore = async (
  params: RegisterStoreParams,
): Promise<CreateStoreResponse> =>
  postStoreApi<CreateStoreResponse, RegisterStoreParams>(
    "/create-store",
    params,
    "Store registration failed:",
  );

export const loginStore = async ({
  email,
  password,
}: LoginStoreParams): Promise<LoginStoreResponse> =>
  postStoreApi<LoginStoreResponse, LoginStoreParams>(
    "/login",
    { email, password },
    "Store login failed:",
  );

export const logoutStore = async <
  TResponse = LogoutStoreResponse,
>(): Promise<TResponse> =>
  getStoreApi<TResponse>("/logout", "Store logout failed:");

export const getCurrentStore = async <
  TResponse = CurrentStoreResponse,
>(): Promise<TResponse> =>
  getStoreApi<TResponse>("/me", "Fetch store account failed:");

export const getAvailableMedicine = async <
  TResponse = AvailableMedicineResponse,
>(): Promise<TResponse> =>
  getStoreApi<TResponse>(
    "/show-medicine",
    "Fetch available medicine failed:",
  );

export const buyMedicine = async ({
  medicineId,
  quantity,
  unitPrice,
  totalPrice,
}: BuyMedicineParams): Promise<BuyMedicineResponse> =>
  postStoreApi<BuyMedicineResponse, BuyMedicineParams>(
    "/buy-medicine",
    { medicineId, quantity, unitPrice, totalPrice },
    "Buy medicine failed:",
  );

export const getStoreOrders = async <
  TResponse = ShowOrderResponse,
>(): Promise<TResponse> =>
  getStoreApi<TResponse>("/show-order", "Fetch store orders failed:");

export const downloadBillPdf = async ({
  orderId,
}: DownloadBillPdfParams): Promise<Blob> => {
  try {
    return await api.get<Blob>(
      `/download-bill/${encodeURIComponent(orderId)}`,
      {
        responseType: "blob",
      },
    );
  } catch (error) {
    const response = axios.isAxiosError(error) ? error.response : undefined;

    console.log("Download bill PDF failed:", {
      message: error instanceof Error ? error.message : "Unknown error",
      status: response?.status,
      data: response?.data,
      isNetworkError: !response,
    });
    throw error;
  }
};

export const LogoutStore = logoutStore;
export const GetCurrentStore = getCurrentStore;
export const GetAvailableMedicine = getAvailableMedicine;
export const BuyMedicine = buyMedicine;
export const DownloadBillPdf = downloadBillPdf;
export const GetStoreOrders = getStoreOrders;
export const RegisterStore = registerStore;
export const LoginStore = loginStore;
