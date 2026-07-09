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

export const registerStore = async ({
  storeName,
  personName,
  contact,
  email,
  password,
  confirmedPassword,
}: RegisterStoreParams): Promise<CreateStoreResponse> => {
  try {
    return await api.post<CreateStoreResponse>("/create-store", {
      storeName,
      personName,
      contact,
      email,
      password,
      confirmedPassword,
    });
  } catch (error) {
    const response = axios.isAxiosError(error) ? error.response : undefined;

    console.log("Store Registration Failed: ", {
      message: error instanceof Error ? error.message : "Unknown error",
      status: response?.status,
      data: response?.data,
      isNetworkError: !response,
    });
    throw error;
  }
};

export const RegisterStore = registerStore;
