import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useLocation, useNavigate } from "react-router-dom";
import {
  loginFailure,
  loginStart,
  loginSuccess,
  logout,
  type AuthRole,
  type AuthSuccessPayload,
} from "../features/auth/authSlice";
import { getCurrentAdmin } from "../services/admin-api";
import { getCurrentStore } from "../services/store-api";
import type { AppDispatch, RootState } from "../store/store";

const getRouteRole = (pathname: string): AuthRole | null => {
  if (pathname.startsWith("/admin-")) return "admin";
  if (pathname.startsWith("/user-")) return "store";

  return null;
};

const restoreSession = async (
  role: AuthRole,
): Promise<AuthSuccessPayload> => {
  if (role === "admin") {
    const response = await getCurrentAdmin();

    if (!response.success) {
      throw new Error(response.message);
    }

    return { role: "admin", user: response.data };
  }

  const response = await getCurrentStore();

  if (!response.success) {
    throw new Error(response.message);
  }

  return { role: "store", user: response.data };
};

export default function AuthSessionSync() {
  const dispatch = useDispatch<AppDispatch>();
  const location = useLocation();
  const navigate = useNavigate();
  const auth = useSelector((state: RootState) => state.auth);
  const routeRole = getRouteRole(location.pathname);

  useEffect(() => {
    if (!routeRole || (auth.role === routeRole && auth.user)) {
      return;
    }

    let isCurrent = true;

    const syncSession = async () => {
      try {
        dispatch(loginStart());
        const payload = await restoreSession(routeRole);

        if (!isCurrent) return;

        dispatch(loginSuccess(payload));
      } catch (error) {
        if (!isCurrent) return;

        const message =
          error instanceof Error ? error.message : "Session expired";
        dispatch(loginFailure(message));
        dispatch(logout());
        navigate("/", { replace: true });
      }
    };

    syncSession();

    return () => {
      isCurrent = false;
    };
  }, [auth.role, auth.user, dispatch, navigate, routeRole]);

  return null;
}
