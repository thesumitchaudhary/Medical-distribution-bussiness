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
import { RegisterStore, type RegisterStoreParams } from "../../services/store-api";
import type { AppDispatch } from "../../store/store";

const inputClass =
  "mt-2 h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10";

const labelClass = "text-sm font-semibold text-slate-800";

type SignupFormFields = RegisterStoreParams;

type SignupFormState = SignupFormFields & {
  showPassword: boolean;
  showConfirmPassword: boolean;
  isRegistered: boolean;
  errorMessage: string | null;
};

type SignupFormAction =
  | {
      type: "fieldChanged";
      field: keyof SignupFormFields;
      value: string;
    }
  | { type: "togglePassword" }
  | { type: "toggleConfirmPassword" }
  | { type: "registrationSucceeded" }
  | { type: "registrationFailed"; message: string };

const initialSignupFormState: SignupFormState = {
  storeName: "",
  personName: "",
  contact: "",
  email: "",
  password: "",
  confirmedPassword: "",
  showPassword: false,
  showConfirmPassword: false,
  isRegistered: false,
  errorMessage: null,
};

const signupFormReducer = (
  state: SignupFormState,
  action: SignupFormAction,
): SignupFormState => {
  switch (action.type) {
    case "fieldChanged":
      return {
        ...state,
        [action.field]: action.value,
        isRegistered: false,
        errorMessage: null,
      };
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
        errorMessage: null,
      };
    case "registrationFailed":
      return {
        ...state,
        isRegistered: false,
        errorMessage: action.message,
      };
    default:
      return state;
  }
};

const getRegistrationErrorMessage = (error: unknown): string => {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message ?? error.message;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "Store registration failed";
};

const SignupPage = () => {
  const dispatch = useDispatch<AppDispatch>();
  const [formState, formDispatch] = useReducer(
    signupFormReducer,
    initialSignupFormState,
  );

  const registerMutation = useMutation({
    mutationFn: RegisterStore,
    onMutate: () => {
      dispatch(registerStart());
    },
    onSuccess: (response) => {
      if (response.success) {
        dispatch(registerSuccess(response.data));
        formDispatch({ type: "registrationSucceeded" });
        return;
      }

      dispatch(registerFailure(response.message));
      formDispatch({ type: "registrationFailed", message: response.message });
    },
    onError: (error) => {
      const message = getRegistrationErrorMessage(error);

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

    if (formState.password !== formState.confirmedPassword) {
      const message = "Passwords do not match";

      dispatch(registerFailure(message));
      formDispatch({ type: "registrationFailed", message });
      return;
    }

    registerMutation.mutate({
      storeName: formState.storeName,
      personName: formState.personName,
      contact: formState.contact,
      email: formState.email,
      password: formState.password,
      confirmedPassword: formState.confirmedPassword,
    });
  };

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      <div>
        <label htmlFor="signup-store-name" className={labelClass}>
          Store name
        </label>
        <input
          id="signup-store-name"
          type="text"
          placeholder="Store name"
          className={inputClass}
          value={formState.storeName}
          onChange={handleFieldChange("storeName")}
          required
        />
      </div>

      <div>
        <label htmlFor="signup-person-name" className={labelClass}>
          Person name
        </label>
        <input
          id="signup-person-name"
          type="text"
          placeholder="Your name"
          className={inputClass}
          value={formState.personName}
          onChange={handleFieldChange("personName")}
          required
        />
      </div>

      <div>
        <label htmlFor="signup-contact" className={labelClass}>
          Contact number
        </label>
        <input
          id="signup-contact"
          type="tel"
          placeholder="Contact number"
          className={inputClass}
          value={formState.contact}
          onChange={handleFieldChange("contact")}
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
            aria-label={formState.showPassword ? "Hide password" : "Show password"}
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

      {formState.isRegistered ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm font-semibold text-emerald-800">
          Account created successfully.
        </div>
      ) : null}

      <button
        type="submit"
        disabled={registerMutation.isPending}
        className="h-11 w-full rounded-lg bg-slate-950 px-4 text-sm font-bold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-400"
      >
        {registerMutation.isPending ? "Creating account..." : "Create account"}
      </button>
    </form>
  );
};

export default SignupPage;
