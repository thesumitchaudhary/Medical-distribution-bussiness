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

type StoreApiPath = "/create-store" | "/login";
type StoreGetApiPath = "/logout" | "/me";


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

export const LogoutStore = logoutStore;

export const GetCurrentStore = getCurrentStore;
export const RegisterStore = registerStore;
export const LoginStore = loginStore;
