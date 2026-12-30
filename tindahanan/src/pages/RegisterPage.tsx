import { useState } from "react";
import { Link, useNavigate } from "react-router";

import { registerUser } from "../services/authService";

const registerVisual = "/visual1.png";

export default function RegisterPage() {
  const navigate = useNavigate();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleRegister(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setError("");

    if (!acceptedTerms) {
      setError(
        "Please agree to the Terms and Conditions and Privacy Policy before continuing."
      );
      return;
    }

    setLoading(true);

    try {
      const result = await registerUser({
        fullName,
        email,
        password,
      });

      if (!result.session) {
        navigate("/verify-email", {
          state: { email },
        });
      } else {
        navigate("/dashboard");
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Registration failed."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid h-screen grid-cols-1 overflow-hidden bg-zinc-950 lg:grid-cols-2">
      {/* LEFT: MAIN VISUAL */}
      <div className="relative hidden h-screen overflow-hidden bg-gradient-to-br from-orange-600 via-orange-500 to-amber-400 lg:flex lg:p-6">
        <div
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(255,255,255,0.22),transparent_55%)]"
          aria-hidden="true"
        />

        <div className="relative z-10 h-full w-full overflow-hidden rounded-2xl bg-orange-950/10 shadow-2xl">
          <img
            src={registerVisual}
            alt="MineYu Merchant Hub storefront, order management, and analytics preview"
            className="h-full w-full object-cover object-center"
          />
        </div>
      </div>

      {/* RIGHT: REGISTER CONTAINER */}
      <div className="flex h-screen items-center justify-center overflow-hidden px-4 py-6 sm:px-8">
        <div className="w-full max-w-md rounded-2xl border border-white/10 bg-zinc-900 p-6 shadow-2xl sm:p-8">
          {/* MineYu Logo */}
          <Link to="/" className="mb-5 inline-flex items-center gap-2.5">
            <img src="/official-logo.webp" alt="MineYu" className="w-9" />
            <span className="text-xl font-bold tracking-tight text-white">
              MineYu
            </span>
          </Link>

          <h1 className="text-2xl font-bold text-white">
            Create your MineYu account
          </h1>

          <p className="mt-1 text-sm text-zinc-400">
            Start building your online store today.
          </p>

          <form onSubmit={handleRegister} className="mt-5 space-y-3.5">
            {/* Full Name */}
            <div>
              <label className="mb-1.5 block text-sm font-medium text-zinc-300">
                Full name
              </label>

              <input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none transition focus:border-orange-500"
                placeholder="Your full name"
              />
            </div>

            {/* Email */}
            <div>
              <label className="mb-1.5 block text-sm font-medium text-zinc-300">
                Email address
              </label>

              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none transition focus:border-orange-500"
                placeholder="you@example.com"
              />
            </div>

            {/* Password */}
            <div>
              <label className="mb-1.5 block text-sm font-medium text-zinc-300">
                Password
              </label>

              <input
                required
                minLength={8}
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none transition focus:border-orange-500"
                placeholder="At least 8 characters"
              />
            </div>

            {/* Terms and Privacy Agreement */}
            <label className="flex cursor-pointer items-start gap-2.5 pt-0.5 text-xs leading-5 text-zinc-400">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer rounded border-zinc-700 bg-zinc-950 accent-orange-500"
              />

              <span>
                I have read and agree to MineYu&apos;s{" "}
                <Link
                  to="/terms-and-conditions"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-orange-400 hover:text-orange-300 hover:underline"
                >
                  Terms and Conditions
                </Link>{" "}
                and{" "}
                <Link
                  to="/privacy-policy"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-orange-400 hover:text-orange-300 hover:underline"
                >
                  Privacy Policy
                </Link>
                .
              </span>
            </label>

            {/* Error */}
            {error && (
              <p className="rounded-lg border border-red-500/20 bg-red-500/10 p-2.5 text-sm text-red-400">
                {error}
              </p>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={loading || !acceptedTerms}
              className="w-full rounded-lg bg-orange-500 py-3 text-sm font-semibold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Creating account..." : "Create account"}
            </button>
          </form>

          <div className="mt-5 border-t border-zinc-800 pt-5 text-center">
            <p className="text-sm text-zinc-400">
              Already have an account?{" "}
              <Link
                to="/login"
                className="font-semibold text-orange-400 transition hover:text-orange-300"
              >
                Login
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
