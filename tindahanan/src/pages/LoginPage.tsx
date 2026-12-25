import { useState } from "react";
import { Link, useNavigate } from "react-router";
import authbg from "../../public/authbg.png";

import { loginUser } from "../services/authService";

export default function LoginPage() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
      await loginUser({ email, password });

      navigate("/dashboard");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Login failed."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="relative flex min-h-screen items-center justify-center bg-zinc-950 bg-cover bg-center bg-no-repeat px-4 py-12"
      style={{ backgroundImage: `url(${authbg})` }}
    >
      {/* Subtle dark overlay so the card and text stay crisp over the background */}
      <div className="pointer-events-none absolute inset-0 bg-zinc-950/60 backdrop-blur-[2px]" />

      {/* Glassmorphism Card */}
      <div className="relative z-10 w-full max-w-md rounded-2xl border border-white/10 bg-zinc-900/75 p-8 shadow-2xl backdrop-blur-xl">
        {/* MineYu Logo */}
        <div className="mb-6 flex items-center gap-2.5">
          <div className="flex gap-1">
            <span className="h-5 w-1.5 rounded-full bg-orange-500" />
            <span className="h-5 w-1.5 rounded-full bg-orange-500" />
            <span className="h-5 w-1.5 rounded-full bg-orange-500" />
          </div>
          <span className="text-lg font-bold tracking-tight text-white">
            MineYu
          </span>
        </div>

        <h1 className="text-2xl font-bold text-white">
          Welcome back
        </h1>

        <p className="mt-1.5 text-sm text-zinc-400">
          Login to manage your MineYu store.
        </p>

        <form onSubmit={handleLogin} className="mt-7 space-y-4">
          <div>
            <label className="text-sm font-medium text-zinc-200">
              Email address
            </label>

            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-white/10 bg-zinc-950/60 p-3 text-sm text-white placeholder-zinc-500 outline-none transition focus:border-orange-500/70 focus:ring-2 focus:ring-orange-500/20"
              placeholder="you@example.com"
            />
          </div>

          <div>
            <label className="text-sm font-medium text-zinc-200">
              Password
            </label>

            <input
              required
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-white/10 bg-zinc-950/60 p-3 text-sm text-white placeholder-zinc-500 outline-none transition focus:border-orange-500/70 focus:ring-2 focus:ring-orange-500/20"
              placeholder="Your password"
            />
          </div>

          {error && (
            <p className="rounded-lg border border-red-500/20 bg-red-500/10 p-2.5 text-sm text-red-400">
              {error}
            </p>
          )}

          <button
            disabled={loading}
            className="w-full rounded-lg bg-orange-500 p-3 text-sm font-semibold text-white shadow-lg shadow-orange-500/20 transition hover:bg-orange-600 focus:ring-2 focus:ring-orange-500/40 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-zinc-400">
          Don&apos;t have an account?{" "}
          <Link
            to="/register"
            className="font-semibold text-orange-400 transition hover:text-orange-300"
          >
            Register
          </Link>
        </p>
      </div>
    </div>
  );
}
