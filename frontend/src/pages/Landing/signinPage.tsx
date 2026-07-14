import axios from "axios";
import { Eye, EyeOff } from "lucide-react";
import { type ChangeEvent, type FormEvent, useState } from "react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import {
  loginFailure,
  loginStart,
  loginSuccess,
} from "../../features/auth/authSlice";
import { LoginAdmin } from "../../services/admin-api";
import { LoginStore } from "../../services/store-api";
import type { AppDispatch } from "../../store/store";

const inputClass =
  "mt-2 h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10";

const labelClass = "text-sm font-semibold text-slate-800";

type SigninFormState = {
  email: string;
  password: string;
  showPassword: boolean;
  errorMessage: string | null;
};

type LoginMutationResult =
  | {
      role: "admin";
      response: Awaited<ReturnType<typeof LoginAdmin>>;
    }
  | {
      role: "store";
      response: Awaited<ReturnType<typeof LoginStore>>;
    };

const initialSigninFormState: SigninFormState = {
  email: "",
  password: "",
  showPassword: false,
  errorMessage: null,
};

const invalidLoginMessage = "Invalid email or password";

const getLoginErrorMessage = (
  error: unknown,
  fallbackMessage: string,
): string => {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message ?? error.message;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return fallbackMessage;
};

const SigninPage = () => {
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const [formState, setFormState] = useState(initialSigninFormState);

  const loginMutation = useMutation({
    mutationFn: async (): Promise<LoginMutationResult> => {
      const credentials = {
        email: formState.email,
        password: formState.password,
      };

      try {
        const storeResponse = await LoginStore(credentials);

        if (storeResponse.success) {
          return {
            role: "store",
            response: storeResponse,
          };
        }
      } catch {
        // Admin login stays hidden behind the same email/password form.
      }

      try {
        const adminResponse = await LoginAdmin(credentials);

        if (adminResponse.success) {
          return {
            role: "admin",
            response: adminResponse,
          };
        }
      } catch {
        throw new Error(invalidLoginMessage);
      }

      throw new Error(invalidLoginMessage);
    },
    onMutate: () => {
      dispatch(loginStart());
      setFormState((currentState) => ({
        ...currentState,
        errorMessage: null,
      }));
    },
    onSuccess: (result) => {
      if (result.role === "admin") {
        const { response } = result;

        if (!response.success) {
          dispatch(loginFailure(invalidLoginMessage));
          setFormState((currentState) => ({
            ...currentState,
            errorMessage: invalidLoginMessage,
          }));
          return;
        }

        dispatch(loginSuccess({ role: "admin", user: response.data }));
        navigate("/admin-dashboard");
        return;
      }

      const { response } = result;

      if (!response.success) {
        dispatch(loginFailure(invalidLoginMessage));
        setFormState((currentState) => ({
          ...currentState,
          errorMessage: invalidLoginMessage,
        }));
        return;
      }

      dispatch(loginSuccess({ role: "store", user: response.data }));
      navigate("/user-dashboard");
    },
    onError: (error) => {
      const message = getLoginErrorMessage(error, invalidLoginMessage);

      dispatch(loginFailure(message));
      setFormState((currentState) => ({
        ...currentState,
        errorMessage: message,
      }));
    },
  });

  const handleFieldChange =
    (field: "email" | "password") =>
    (event: ChangeEvent<HTMLInputElement>) => {
      setFormState((currentState) => ({
        ...currentState,
        [field]: event.target.value,
        errorMessage: null,
      }));
    };

  const togglePasswordVisibility = () => {
    setFormState((currentState) => ({
      ...currentState,
      showPassword: !currentState.showPassword,
    }));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    loginMutation.mutate();
  };

  const isSubmitting = loginMutation.isPending;

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      <div>
        <label htmlFor="signin-email" className={labelClass}>
          Email address
        </label>
        <input
          id="signin-email"
          type="email"
          placeholder="you@example.com"
          className={inputClass}
          value={formState.email}
          onChange={handleFieldChange("email")}
          required
        />
      </div>

      <div>
        <label htmlFor="signin-password" className={labelClass}>
          Password
        </label>
        <div className="relative">
          <input
            id="signin-password"
            type={formState.showPassword ? "text" : "password"}
            placeholder="Enter your password"
            className={`${inputClass} pr-11`}
            value={formState.password}
            onChange={handleFieldChange("password")}
            required
          />
          <button
            type="button"
            aria-label={
              formState.showPassword ? "Hide password" : "Show password"
            }
            className="absolute inset-y-0 right-0 mt-2 grid w-11 place-items-center text-slate-500 transition hover:text-slate-950"
            onClick={togglePasswordVisibility}
          >
            {formState.showPassword ? <Eye size={18} /> : <EyeOff size={18} />}
          </button>
        </div>
      </div>

      {formState.errorMessage ? (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-700">
          {formState.errorMessage}
        </div>
      ) : null}

      <button
        type="submit"
        disabled={isSubmitting}
        className="h-11 w-full rounded-lg bg-slate-950 px-4 text-sm font-bold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-400"
      >
        {isSubmitting ? "Logging in..." : "Login"}
      </button>
    </form>
  );
};

export default SigninPage;
