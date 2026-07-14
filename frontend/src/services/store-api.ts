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

type StoreApiPath = "/create-store" | "/login";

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

export const RegisterStore = registerStore;
export const LoginStore = loginStore;
