import { type ChangeEvent, type FormEvent, useReducer } from "react";
import { useMutation } from "@tanstack/react-query";
import axios from "axios";
import { Eye, EyeOff } from "lucide-react";
import { useDispatch } from "react-redux";
import {
  registerFailure,
  registerStart,
  registerSuccess,
} from "../../features/auth/authSlice";
import {
  RegisterAdmin,
  VerifyAdminOtp,
  type RegisterAdminParams,
  type VerifyAdminOtpParams,
} from "../../services/admin-api";
import type { AppDispatch } from "../../store/store";
import { useNavigate } from "react-router-dom";

const inputClass =
  "mt-2 h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10";

const labelClass = "text-sm font-semibold text-slate-800";

type SignupFormFields = RegisterAdminParams & VerifyAdminOtpParams;

type SignupFormState = SignupFormFields & {
  showPassword: boolean;
  showConfirmPassword: boolean;
  isRegistered: boolean;
  isVerified: boolean;
  errorMessage: string | null;
  successMessage: string | null;
};

type SignupFormAction =
  | {
      type: "fieldChanged";
      field: keyof SignupFormFields;
      value: string;
    }
  | { type: "togglePassword" }
  | { type: "toggleConfirmPassword" }
  | { type: "registrationSucceeded"; message: string }
  | { type: "otpVerified"; message: string }
  | { type: "registrationFailed"; message: string };

const initialSignupFormState: SignupFormState = {
  adminName: "",
  email: "",
  password: "",
  confirmedPassword: "",
  otp: "",
  showPassword: false,
  showConfirmPassword: false,
  isRegistered: false,
  isVerified: false,
  errorMessage: null,
  successMessage: null,
};

const signupFormReducer = (
  state: SignupFormState,
  action: SignupFormAction,
): SignupFormState => {
  switch (action.type) {
    case "fieldChanged": {
      const isOtpField = action.field === "otp";

      return {
        ...state,
        [action.field]: action.value,
        isRegistered: isOtpField ? state.isRegistered : false,
        isVerified: false,
        errorMessage: null,
        successMessage: isOtpField ? state.successMessage : null,
      };
    }
    case "togglePassword":
      return {
        ...state,
        showPassword: !state.showPassword,
      };
    case "toggleConfirmPassword":
      return {
        ...state,
        showConfirmPassword: !state.showConfirmPassword,
      };
    case "registrationSucceeded":
      return {
        ...state,
        isRegistered: true,
        isVerified: false,
        errorMessage: null,
        successMessage: action.message,
      };
    case "otpVerified":
      return {
        ...state,
        isRegistered: true,
        isVerified: true,
        errorMessage: null,
        successMessage: action.message,
      };
    case "registrationFailed":
      return {
        ...state,
        isRegistered: state.isRegistered,
        isVerified: false,
        errorMessage: action.message,
        successMessage: null,
      };
    default:
      return state;
  }
};

const getAdminErrorMessage = (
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

const SignupPage = () => {
  const dispatch = useDispatch<AppDispatch>();
  const [formState, formDispatch] = useReducer(
    signupFormReducer,
    initialSignupFormState,
  );

  const navigate = useNavigate();

  const registerMutation = useMutation({
    mutationFn: RegisterAdmin,
    onMutate: () => {
      dispatch(registerStart());
    },
    onSuccess: (response) => {
      if (response.success) {
        dispatch(registerSuccess({ role: "admin", user: response.data }));
        formDispatch({
          type: "registrationSucceeded",
          message:
            "OTP sent to your email. Enter it below to verify your account.",
        });
        return;
      }

      dispatch(registerFailure(response.message));
      formDispatch({ type: "registrationFailed", message: response.message });
    },
    onError: (error) => {
      const message = getAdminErrorMessage(error, "Admin registration failed");

      dispatch(registerFailure(message));
      formDispatch({ type: "registrationFailed", message });
    },
  });

  const verifyOtpMutation = useMutation({
    mutationFn: VerifyAdminOtp,
    onMutate: () => {
      dispatch(registerStart());
    },
    onSuccess: (response) => {
      if (response.success) {
        dispatch(registerSuccess({ role: "admin", user: response.data }));
        formDispatch({
          type: "otpVerified",
          message: "OTP verified successfully.",
        });
        navigate("/user-dashboard");
        return;
      }

      dispatch(registerFailure(response.message));
      formDispatch({ type: "registrationFailed", message: response.message });
    },
    onError: (error) => {
      const message = getAdminErrorMessage(error, "OTP verification failed");

      dispatch(registerFailure(message));
      formDispatch({ type: "registrationFailed", message });
    },
  });

  const handleFieldChange =
    (field: keyof SignupFormFields) =>
    (event: ChangeEvent<HTMLInputElement>) => {
      formDispatch({
        type: "fieldChanged",
        field,
        value: event.target.value,
      });
    };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (formState.isRegistered && !formState.isVerified) {
      const otp = formState.otp.trim();

      if (!otp) {
        const message = "Enter the OTP sent to your email";

        dispatch(registerFailure(message));
        formDispatch({ type: "registrationFailed", message });
        return;
      }

      verifyOtpMutation.mutate({
        email: formState.email,
        otp,
      });
      return;
    }

    if (formState.password !== formState.confirmedPassword) {
      const message = "Passwords do not match";

      dispatch(registerFailure(message));
      formDispatch({ type: "registrationFailed", message });
      return;
    }

    registerMutation.mutate({
      adminName: formState.adminName,
      email: formState.email,
      password: formState.password,
      confirmedPassword: formState.confirmedPassword,
    });
  };

  const isSubmitting =
    registerMutation.isPending || verifyOtpMutation.isPending;
  const submitButtonLabel = verifyOtpMutation.isPending
    ? "Verifying OTP..."
    : formState.isVerified
      ? "Verified"
      : formState.isRegistered
        ? "Verify OTP"
        : registerMutation.isPending
          ? "Creating account..."
          : "Create account";

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      <div>
        <label htmlFor="signup-admin-name" className={labelClass}>
          Admin name
        </label>
        <input
          id="signup-admin-name"
          type="text"
          placeholder="Admin name"
          className={inputClass}
          value={formState.adminName}
          onChange={handleFieldChange("adminName")}
          required
        />
      </div>

      <div>
        <label htmlFor="signup-email" className={labelClass}>
          Email address
        </label>
        <input
          id="signup-email"
          type="email"
          placeholder="you@example.com"
          className={inputClass}
          value={formState.email}
          onChange={handleFieldChange("email")}
          required
        />
      </div>

      <div>
        <label htmlFor="signup-password" className={labelClass}>
          Password
        </label>
        <div className="relative">
          <input
            id="signup-password"
            type={formState.showPassword ? "text" : "password"}
            placeholder="Create a password"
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
            onClick={() => formDispatch({ type: "togglePassword" })}
          >
            {formState.showPassword ? <Eye size={18} /> : <EyeOff size={18} />}
          </button>
        </div>
      </div>

      <div>
        <label htmlFor="signup-confirm-password" className={labelClass}>
          Confirm password
        </label>
        <div className="relative">
          <input
            id="signup-confirm-password"
            type={formState.showConfirmPassword ? "text" : "password"}
            placeholder="Confirm password"
            className={`${inputClass} pr-11`}
            value={formState.confirmedPassword}
            onChange={handleFieldChange("confirmedPassword")}
            required
          />
          <button
            type="button"
            aria-label={
              formState.showConfirmPassword
                ? "Hide confirm password"
                : "Show confirm password"
            }
            className="absolute inset-y-0 right-0 mt-2 grid w-11 place-items-center text-slate-500 transition hover:text-slate-950"
            onClick={() => formDispatch({ type: "toggleConfirmPassword" })}
          >
            {formState.showConfirmPassword ? (
              <Eye size={18} />
            ) : (
              <EyeOff size={18} />
            )}
          </button>
        </div>
      </div>

      {formState.errorMessage ? (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-700">
          {formState.errorMessage}
        </div>
      ) : null}

      {formState.successMessage ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm font-semibold text-emerald-800">
          {formState.successMessage}
        </div>
      ) : null}

      {formState.isRegistered && !formState.isVerified ? (
        <div>
          <label htmlFor="signup-otp" className={labelClass}>
            OTP
          </label>
          <input
            id="signup-otp"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            placeholder="Enter OTP"
            className={inputClass}
            value={formState.otp}
            onChange={handleFieldChange("otp")}
            required
          />
        </div>
      ) : null}

      <button
        type="submit"
        disabled={isSubmitting || formState.isVerified}
        className="h-11 w-full rounded-lg bg-slate-950 px-4 text-sm font-bold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-400"
      >
        {submitButtonLabel}
      </button>
    </form>
  );
};

export default SignupPage;
