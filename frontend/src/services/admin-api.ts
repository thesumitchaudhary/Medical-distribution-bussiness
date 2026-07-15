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

export type AdminResponse = {
  id: string;
  adminName: string;
  email: string;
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

type AdminApiPath =
  | "/admin/create-admin"
  | "/admin/login-admin"
  | "/admin/verify-otp";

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

// export const logoutAdmin = async () => {
//   try {
//     const response = await api.get("/admin/logout");
//   } catch (error) {}
// };

export const RegisterAdmin = registerAdmin;
export const LoginAdmin = loginAdmin;
export const VerifyAdminOtp = verifyAdminOtp;
