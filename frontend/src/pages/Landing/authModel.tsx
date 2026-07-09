import { useEffect, useState } from "react";
import { Package, X } from "lucide-react";
import SigninPage from "./signinPage";
import SignupPage from "./signupPage";

type AuthMode = "signin" | "signup";

type AuthModelProps = {
  closeSignUp: () => void;
  defaultMode?: AuthMode;
};

const AuthModel = ({ closeSignUp, defaultMode = "signin" }: AuthModelProps) => {
  const [mode, setMode] = useState<AuthMode>(defaultMode);

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeSignUp();
      }
    };

    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [closeSignUp]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      onClick={closeSignUp}
    >
      <div
        className="relative max-h-[calc(100vh-2rem)] w-full max-w-lg overflow-y-auto rounded-lg bg-white p-5 text-black shadow-2xl sm:p-6"
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          aria-label="Close auth modal"
          className="absolute right-4 top-4 rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-black"
          onClick={closeSignUp}
        >
          <X size={20} />
        </button>

        <div className="mb-5 pr-10">
          <div className="mb-4 grid size-11 place-items-center rounded-lg bg-slate-950 text-white">
            <Package className="size-5" />
          </div>
          <h2 id="auth-modal-title" className="text-2xl font-black text-slate-950">
            {mode === "signin" ? "Welcome back" : "Create your account"}
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            {mode === "signin"
              ? "Sign in to manage stock, bills, and store activity."
              : "Start managing your wholesale or retail workflow with BISUPPLY."}
          </p>
        </div>

        <div className="mb-5 grid grid-cols-2 rounded-lg bg-slate-100 p-1">
          <button
            type="button"
            className={`rounded-md px-3 py-2 text-sm font-bold transition ${
              mode === "signin"
                ? "bg-white text-slate-950 shadow-sm"
                : "text-slate-600 hover:text-slate-950"
            }`}
            onClick={() => setMode("signin")}
          >
            Sign in
          </button>
          <button
            type="button"
            className={`rounded-md px-3 py-2 text-sm font-bold transition ${
              mode === "signup"
                ? "bg-white text-slate-950 shadow-sm"
                : "text-slate-600 hover:text-slate-950"
            }`}
            onClick={() => setMode("signup")}
          >
            Sign up
          </button>
        </div>

        {mode === "signin" ? <SigninPage /> : <SignupPage />}
      </div>
    </div>
  );
};

export default AuthModel;
