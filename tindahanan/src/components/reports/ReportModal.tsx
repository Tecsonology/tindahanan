
import { useState } from "react";
import { supabase } from "../../lib/supabase";

type ReportTarget = "store" | "product";

interface ReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetType: ReportTarget;
  storeId: string;
  productId?: string;
  targetName: string;
}

const reportReasons = [
  { value: "scam", label: "Scam or suspicious activity" },
  { value: "fraud", label: "Fraud or deceptive behavior" },
  { value: "fake_product", label: "Fake or counterfeit product" },
  { value: "prohibited_product", label: "Prohibited product" },
  { value: "misleading_information", label: "Misleading information" },
  { value: "inappropriate_content", label: "Inappropriate content" },
  { value: "other", label: "Other" },
];

export default function ReportModal({
  isOpen,
  onClose,
  targetType,
  storeId,
  productId,
  targetName,
}: ReportModalProps) {
  const [reason, setReason] = useState("");
  const [description, setDescription] = useState("");
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    if (!reason) {
      setError("Please select a reason.");
      return;
    }

    if (description.trim().length < 10) {
      setError("Please provide at least 10 characters.");
      return;
    }

    if (description.trim().length > 3000) {
      setError("Description cannot exceed 3000 characters.");
      return;
    }

    if (targetType === "product" && !productId) {
      setError("Product information is missing.");
      return;
    }

    setIsSubmitting(true);

    try {
      const { data, error: functionError } =
        await supabase.functions.invoke("submit-report", {
          body: {
            target_type: targetType,
            store_id: storeId,
            product_id: targetType === "product" ? productId : null,
            reason,
            description: description.trim(),
            reporter_email: email.trim(),
          },
        });

      if (functionError) {
        throw functionError;
      }

      if (!data?.success) {
        throw new Error(data?.error || "Unable to submit your report.");
      }

      setSuccess(true);
    } catch (err) {
      console.error("Report submission error:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setReason("");
    setDescription("");
    setEmail("");
    setError("");
    setSuccess(false);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
      onClick={handleClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="report-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md overflow-hidden rounded-3xl border border-white/10 bg-stone-950 text-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-white/10 p-5">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-rose-400">
              MineYu Safety
            </p>
            <h2 id="report-modal-title" className="mt-1 text-lg font-extrabold">
              {success ? "Report Submitted" : "Report This " + targetType}
            </h2>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/5"
            aria-label="Close report modal"
          >
            ✕
          </button>
        </div>

        {success ? (
          <div className="p-7 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-emerald-400/30 bg-emerald-500/10 text-2xl text-emerald-400">
              ✓
            </div>

            <h3 className="mt-4 text-lg font-bold">
              Thank you for helping keep MineYu safe.
            </h3>

            <p className="mt-2 text-sm leading-relaxed text-white/60">
              Your report has been submitted successfully. Our moderation team
              will review it.
            </p>

            <button
              type="button"
              onClick={handleClose}
              className="mt-6 w-full rounded-xl bg-white px-4 py-3 text-sm font-bold text-stone-950"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 p-5">
            <div>
              <p className="text-xs text-white/50">Reporting:</p>
              <p className="mt-1 truncate text-sm font-bold">{targetName}</p>
            </div>

            <div>
              <label className="text-xs font-semibold text-white/70">
                Reason for reporting *
              </label>

              <select
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                required
                className="mt-1.5 w-full rounded-xl border border-white/10 bg-white/5 px-3 py-3 text-sm text-white outline-none focus:border-rose-400"
              >
                <option value="" className="bg-stone-950">
                  Select a reason
                </option>

                {reportReasons.map((item) => (
                  <option
                    key={item.value}
                    value={item.value}
                    className="bg-stone-950"
                  >
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-white/70">
                Describe the issue *
              </label>

              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
                minLength={10}
                maxLength={3000}
                rows={4}
                placeholder="Please explain why you are reporting this..."
                className="mt-1.5 w-full resize-none rounded-xl border border-white/10 bg-white/5 px-3 py-3 text-sm text-white outline-none placeholder:text-white/30 focus:border-rose-400"
              />

              <p className="mt-1 text-right text-[10px] text-white/40">
                {description.length}/3000
              </p>
            </div>

            <div>
              <label className="text-xs font-semibold text-white/70">
                Email address (optional)
              </label>

              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1.5 w-full rounded-xl border border-white/10 bg-white/5 px-3 py-3 text-sm text-white outline-none placeholder:text-white/30 focus:border-rose-400"
              />
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-xl border border-rose-400/20 bg-rose-500/10 p-3 text-xs text-rose-300"
              >
                {error}
              </p>
            )}

            <p className="text-[10px] leading-relaxed text-white/40">
              Reports are reviewed by MineYu moderators. Submitting false or
              abusive reports may result in restrictions.
            </p>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-xl bg-rose-500 px-4 py-3.5 text-sm font-bold text-white transition hover:bg-rose-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting ? "Submitting..." : "Submit Report"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
