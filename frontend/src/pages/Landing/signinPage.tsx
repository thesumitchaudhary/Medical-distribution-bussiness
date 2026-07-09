const SigninPage = () => {
  return (
    <form className="space-y-4">
      <div>
        <label htmlFor="signin-email" className="text-sm font-semibold text-slate-800">
          Email address
        </label>
        <input
          id="signin-email"
          type="email"
          placeholder="you@example.com"
          className="mt-2 h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10"
        />
      </div>
      <div>
        <label htmlFor="signin-password" className="text-sm font-semibold text-slate-800">
          Password
        </label>
        <input
          id="signin-password"
          type="password"
          placeholder="Enter your password"
          className="mt-2 h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10"
        />
      </div>
      <button
        type="submit"
        className="h-11 w-full rounded-lg bg-slate-950 px-4 text-sm font-bold text-white transition hover:bg-slate-800"
      >
        Login
      </button>
    </form>
  );
};

export default SigninPage;
