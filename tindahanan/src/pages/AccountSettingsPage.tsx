
import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "../lib/supabase";
import {
  User,
  Mail,
  Lock,
  Save,
  Loader2,
  LogOut,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { useNavigate } from "react-router";

function AccountSettingsPage() {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadAccount() {
      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError) throw authError;
        if (!user) {
          navigate("/login");
          return;
        }

        setEmail(user.email ?? "");
        setNewEmail(user.email ?? "");

        const { data: profile } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", user.id)
          .maybeSingle();

        setFullName(
          profile?.full_name ??
          user.user_metadata?.full_name ??
          ""
        );
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load account information."
        );
      } finally {
        setLoading(false);
      }
    }

    loadAccount();
  }, [navigate]);

  const handleProfileSave = async (event: FormEvent) => {
    event.preventDefault();

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;
      if (!user) throw new Error("Please sign in again.");

      const { error: updateError } = await supabase
        .from("profiles")
        .upsert(
          {
            id: user.id,
            full_name: fullName.trim(),
          },
          { onConflict: "id" }
        );

      if (updateError) throw updateError;

      const { error: metadataError } =
        await supabase.auth.updateUser({
          data: { full_name: fullName.trim() },
        });

      if (metadataError) throw metadataError;

      setMessage("Profile updated successfully.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update profile."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleEmailUpdate = async (event: FormEvent) => {
    event.preventDefault();

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const normalizedEmail = newEmail.trim().toLowerCase();

      if (!normalizedEmail) {
        throw new Error("Please enter a valid email address.");
      }

      if (normalizedEmail === email.toLowerCase()) {
        throw new Error("This is already your current email.");
      }

      const { error: updateError } =
        await supabase.auth.updateUser({
          email: normalizedEmail,
        });

      if (updateError) throw updateError;

      setMessage(
        "Email update requested. Check your inbox for confirmation."
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update email."
      );
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordUpdate = async (event: FormEvent) => {
    event.preventDefault();

    setChangingPassword(true);
    setError("");
    setMessage("");

    try {
      if (password.length < 8) {
        throw new Error(
          "Your password must contain at least 8 characters."
        );
      }

      if (password !== confirmPassword) {
        throw new Error("Passwords do not match.");
      }

      const { error: updateError } =
        await supabase.auth.updateUser({
          password,
        });

      if (updateError) throw updateError;

      setPassword("");
      setConfirmPassword("");
      setMessage("Password updated successfully.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update password."
      );
    } finally {
      setChangingPassword(false);
    }
  };

  const handleSignOut = async () => {
    setSigningOut(true);

    const { error: signOutError } =
      await supabase.auth.signOut();

    if (signOutError) {
      setError(signOutError.message);
      setSigningOut(false);
      return;
    }

    navigate("/login", { replace: true });
  };

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <Loader2 className="animate-spin text-orange-500" size={28} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-7 pb-10">

      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-orange-600">
          Account Settings
        </p>

        <h1 className="mt-2 text-2xl font-bold text-zinc-900">
          My Account
        </h1>

        <p className="mt-1 text-sm text-zinc-500">
          Manage your personal information and account security.
        </p>
      </div>

      {message && (
        <div className="flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
          <CheckCircle2 size={18} />
          {message}
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {/* PROFILE */}
      <section className="rounded-2xl border border-zinc-200 bg-white shadow-sm">
        <div className="border-b border-zinc-100 p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
              <User size={21} />
            </div>

            <div>
              <h2 className="font-bold text-zinc-900">
                Profile Information
              </h2>
              <p className="text-xs text-zinc-500">
                Update your personal details.
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleProfileSave} className="space-y-5 p-6">
          <div>
            <label className="mb-2 block text-sm font-semibold text-zinc-700">
              Full Name
            </label>

            <input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Enter your full name"
              required
              className="w-full rounded-xl border border-zinc-200 px-4 py-3 text-sm outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-zinc-700">
              Email Address
            </label>

            <input
              value={email}
              readOnly
              className="w-full cursor-not-allowed rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm text-zinc-500"
            />

            <p className="mt-1.5 text-xs text-zinc-400">
              Change your email in the email settings below.
            </p>
          </div>

          <div className="flex justify-end">
            <button
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-orange-600 disabled:opacity-50"
            >
              {saving ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Save size={16} />
              )}
              Save Profile
            </button>
          </div>
        </form>
      </section>

      {/* EMAIL */}
      <section className="rounded-2xl border border-zinc-200 bg-white shadow-sm">
        <div className="border-b border-zinc-100 p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Mail size={21} />
            </div>

            <div>
              <h2 className="font-bold text-zinc-900">
                Email Address
              </h2>
              <p className="text-xs text-zinc-500">
                Request a change to your login email.
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleEmailUpdate} className="space-y-5 p-6">
          <div>
            <label className="mb-2 block text-sm font-semibold text-zinc-700">
              New Email Address
            </label>

            <input
              type="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              required
              className="w-full rounded-xl border border-zinc-200 px-4 py-3 text-sm outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
            />
          </div>

          <div className="flex justify-end">
            <button
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-zinc-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-zinc-800 disabled:opacity-50"
            >
              <Mail size={16} />
              Update Email
            </button>
          </div>
        </form>
      </section>

      {/* PASSWORD */}
      <section className="rounded-2xl border border-zinc-200 bg-white shadow-sm">
        <div className="border-b border-zinc-100 p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
              <Lock size={21} />
            </div>

            <div>
              <h2 className="font-bold text-zinc-900">
                Change Password
              </h2>
              <p className="text-xs text-zinc-500">
                Keep your account secure with a strong password.
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handlePasswordUpdate} className="space-y-5 p-6">
          <div>
            <label className="mb-2 block text-sm font-semibold text-zinc-700">
              New Password
            </label>

            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={8}
              required
              autoComplete="new-password"
              className="w-full rounded-xl border border-zinc-200 px-4 py-3 text-sm outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-zinc-700">
              Confirm New Password
            </label>

            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              minLength={8}
              required
              autoComplete="new-password"
              className="w-full rounded-xl border border-zinc-200 px-4 py-3 text-sm outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
            />
          </div>

          <div className="flex justify-end">
            <button
              disabled={changingPassword}
              className="inline-flex items-center gap-2 rounded-xl bg-zinc-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-zinc-800 disabled:opacity-50"
            >
              {changingPassword ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Lock size={16} />
              )}
              Update Password
            </button>
          </div>
        </form>
      </section>

      {/* SIGN OUT */}
      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-red-100 bg-red-50/50 p-6 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-bold text-zinc-900">
            Sign out of MineYu
          </h2>
          <p className="mt-1 text-sm text-zinc-500">
            End your current session on this device.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSignOut}
          disabled={signingOut}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-white px-5 py-3 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
        >
          {signingOut ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <LogOut size={16} />
          )}
          Sign Out
        </button>
      </section>
    </div>
  );
}

export default AccountSettingsPage;
