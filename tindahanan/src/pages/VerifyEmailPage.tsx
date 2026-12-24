
import { useState } from "react";

import { Link, useLocation } from "react-router";
import { resendVerificationEmail } from "../services/authService";

export default function VerifyEmailPage() {
  const location = useLocation();

  const [email, setEmail] = useState(
    location.state?.email ?? ""
  );

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleResend() {
    setLoading(true);
    setMessage("");
    setError("");

    try {
      await resendVerificationEmail(email);

      setMessage("A new verification email has been sent. Please check your inbox.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to resend verification email."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-stone-50 px-4">
      <div className="w-full max-w-md rounded-2xl border bg-white p-8 text-center shadow-sm">

        <div className="mb-5 text-4xl">✉️</div>

        <h1 className="text-2xl font-bold text-stone-900">
          Verify your email
        </h1>

        <p className="mt-3 text-sm text-stone-500">
          We've sent a verification link to your email address.
          Please open the email and click the link to activate
          your MineYu account.
        </p>

        <div className="mt-6 text-left">
          <label className="text-sm font-medium">
            Email address
          </label>

          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="mt-2 w-full rounded-lg border p-3"
          />
        </div>

        {message && (
          <p className="mt-4 text-sm text-green-600">
            {message}
          </p>
        )}

        {error && (
          <p className="mt-4 text-sm text-red-600">
            {error}
          </p>
        )}

        <button
          onClick={handleResend}
          disabled={loading || !email.trim()}
          className="mt-5 w-full rounded-lg bg-stone-900 p-3 font-medium text-white disabled:opacity-50"
        >
          {loading ? "Sending..." : "Resend verification email"}
        </button>

        <Link
          to="/login"
          className="mt-5 block text-sm font-medium text-stone-600"
        >
          Back to Login
        </Link>

      </div>
    </div>
  );
}
