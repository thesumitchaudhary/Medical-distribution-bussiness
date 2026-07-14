import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { AdminResponse } from "../../services/admin-api";
import type { StoreResponse } from "../../services/store-api";

export type AuthRole = "admin" | "store";

type AuthUser = StoreResponse | AdminResponse;

export type AuthSuccessPayload =
  | {
      role: "admin";
      user: AdminResponse;
    }
  | {
      role: "store";
      user: StoreResponse;
    };

type AuthState = {
  user: AuthUser | null;
  role: AuthRole | null;
  isLoading: boolean;
  error: string | null;
};

const initialState: AuthState = {
  user: null,
  role: null,
  isLoading: false,
  error: null,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    registerStart: (state) => {
      state.isLoading = true;
      state.error = null;
    },
    registerSuccess: (state, action: PayloadAction<AuthSuccessPayload>) => {
      state.isLoading = false;
      state.user = action.payload.user;
      state.role = action.payload.role;
      state.error = null;
    },
    registerFailure: (state, action: PayloadAction<string>) => {
      state.isLoading = false;
      state.error = action.payload;
    },
    loginStart: (state) => {
      state.isLoading = true;
      state.error = null;
    },
    loginSuccess: (state, action: PayloadAction<AuthSuccessPayload>) => {
      state.isLoading = false;
      state.user = action.payload.user;
      state.role = action.payload.role;
      state.error = null;
    },
    loginFailure: (state, action: PayloadAction<string>) => {
      state.isLoading = false;
      state.error = action.payload;
    },
    logout: (state) => {
      state.user = null;
      state.role = null;
      state.isLoading = false;
      state.error = null;
    },
  },
});

export const {
  registerStart,
  registerSuccess,
  registerFailure,
  loginStart,
  loginSuccess,
  loginFailure,
  logout,
} = authSlice.actions;

export default authSlice.reducer;
