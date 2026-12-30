
import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import {
  MessageCircle,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Store,
  ShieldCheck,
  Link2,
  Unplug,
} from "lucide-react";

import MessengerInbox from "../components/dashboard/MessengerInbox";

import { supabase } from "../lib/supabase";
import { useDashboardStore } from "../components/dashboard/DashboardStoreContext";

interface FacebookPage {
  id: string;
  name: string;
  tasks: string[];
}

interface ConnectionResponse {
  success?: boolean;
  error?: string;
  storeId?: string;
  pages?: FacebookPage[];
  connected?: boolean;
  disconnected?: boolean;
  page?: {
    id: string;
    name: string;
    status?: string;
    connectedAt?: string;
  };
}

function FacebookLogo({ className = "w-6 h-6" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-label="Facebook"
      role="img"
    >
      <path d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.098 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.413c0-3.025 1.792-4.696 4.533-4.696 1.312 0 2.686.236 2.686.236v2.973h-1.513c-1.491 0-1.956.93-1.956 1.884v2.263h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.098 24 12.073Z" />
    </svg>
  );
}

export default function MessengerSettingsPage() {
  const { selectedStore } = useDashboardStore();
  const [searchParams, setSearchParams] = useSearchParams();

  const [pages, setPages] = useState<FacebookPage[]>([]);
  const [selectedPage, setSelectedPage] = useState<FacebookPage | null>(null);
  const [oauthState, setOauthState] = useState<string | null>(null);

  const [connectedPage, setConnectedPage] = useState<{
    id: string;
    name: string;
    status?: string;
    connectedAt?: string;
  } | null>(null);

  const [loading, setLoading] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const processedState = useRef<string | null>(null);
  const storeId = selectedStore?.id;

  const canManageMessenger =
    selectedStore?.role === "owner" ||
    selectedStore?.role === "admin";

  // Load available Facebook Pages.
  const loadFacebookPages = useCallback(
    async (state: string) => {
      if (!storeId) return;

      setLoading(true);
      setError("");
      setSuccess("");
      setPages([]);
      setSelectedPage(null);

      try {
        const { data, error: functionError } =
          await supabase.functions.invoke<ConnectionResponse>(
            "meta-list-pages",
            {
              body: { state },
            },
          );

        if (functionError) {
          throw new Error(
            functionError.message ||
              "Unable to retrieve Facebook Pages.",
          );
        }

        if (data?.error) {
          throw new Error(data.error);
        }

        if (!data?.success || !Array.isArray(data.pages)) {
          throw new Error("Invalid Facebook Pages response.");
        }

        if (data.storeId !== storeId) {
          throw new Error(
            "This Facebook authorization belongs to another store.",
          );
        }

        setPages(data.pages);
      } catch (err) {
        console.error("Facebook Pages error:", err);

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load Facebook Pages.",
        );
      } finally {
        setLoading(false);
      }
    },
    [storeId],
  );

  // Load persisted Facebook connection.
  const loadConnectionStatus = useCallback(async () => {
    if (!storeId) return;

    try {
      const { data, error: functionError } =
        await supabase.functions.invoke<ConnectionResponse>(
          "meta-connection-status",
          {
            body: { storeId },
          },
        );

      if (functionError) {
        console.warn(
          "Messenger connection status unavailable:",
          functionError.message,
        );
        return;
      }

      if (data?.error) {
        console.warn(data.error);
        return;
      }

      if (data?.connected && data.page) {
        setConnectedPage(data.page);
      } else {
        setConnectedPage(null);
      }
    } catch (err) {
      console.warn("Connection status error:", err);
    }
  }, [storeId]);

  // Handle Facebook OAuth callback.
  
  // Handle Facebook OAuth callback.
  useEffect(() => {
    const status = searchParams.get("meta_status");
    const state = searchParams.get("meta_state");
    const message = searchParams.get("meta_message");

    if (!status) return;

    // Handle errors immediately.
    if (status === "error") {
      setError(message || "Facebook authorization failed.");
      setSearchParams({}, { replace: true });
      return;
    }

    // Wait until the selected store has loaded.
    // Do not clear the OAuth parameters before then.
    if (status === "select_page" && !storeId) {
      return;
    }

    if (status === "select_page" && state) {
      // Prevent duplicate requests.
      if (processedState.current === state) return;

      processedState.current = state;

      setOauthState(state);

      // Now that storeId exists, load the available Pages.
      loadFacebookPages(state);

      // Clear URL only after starting the request.
      setSearchParams({}, { replace: true });
    }
  }, [
    searchParams,
    setSearchParams,
    loadFacebookPages,
    storeId,
  ]);


  
  // Track the previously selected store.
  const previousStoreId = useRef<string | undefined>(undefined);

  // Load connection whenever the selected store changes.
  useEffect(() => {
    if (!storeId) return;

    const isActualStoreSwitch =
      previousStoreId.current !== undefined &&
      previousStoreId.current !== storeId;

    previousStoreId.current = storeId;

    // Only clear OAuth state when switching between stores.
    // Do not clear it during the initial dashboard store load.
    if (isActualStoreSwitch) {
      setConnectedPage(null);
      setPages([]);
      setSelectedPage(null);
      setOauthState(null);
      setError("");
      setSuccess("");

      processedState.current = null;
    }

    loadConnectionStatus();
  }, [storeId, loadConnectionStatus]);

  // Start Facebook OAuth.
  const handleConnectFacebook = async () => {
    if (!storeId) {
      setError("Please select a store first.");
      return;
    }

    if (!canManageMessenger) {
      setError("Only store owners and admins can connect Facebook.");
      return;
    }

    setConnecting(true);
    setError("");
    setSuccess("");

    try {
      const { data, error: functionError } =
        await supabase.functions.invoke("meta-auth-start", {
          body: { storeId },
        });

      if (functionError) {
        throw new Error(
          functionError.message ||
            "Unable to start Facebook authorization.",
        );
      }

      if (data?.error) {
        throw new Error(data.error);
      }

      if (!data?.authUrl) {
        throw new Error(
          "Facebook authorization URL was not returned.",
        );
      }

      window.location.assign(data.authUrl);
    } catch (err) {
      console.error("Facebook connection error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to connect Facebook.",
      );

      setConnecting(false);
    }
  };

  // Save selected Facebook Page.
  const handleSelectPage = async () => {
    if (!selectedPage) {
      setError("Please select a Facebook Page.");
      return;
    }

    if (!oauthState) {
      setError(
        "Your Facebook authorization session is unavailable. Please reconnect.",
      );
      return;
    }

    if (!canManageMessenger) {
      setError(
        "You do not have permission to manage this connection.",
      );
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const { data, error: functionError } =
        await supabase.functions.invoke("meta-select-page", {
          body: {
            state: oauthState,
            pageId: selectedPage.id,
          },
        });

      if (functionError) {
        throw new Error(
          functionError.message || "Unable to connect this Page.",
        );
      }

      if (data?.error) {
        throw new Error(data.error);
      }

      setConnectedPage({
        id: selectedPage.id,
        name: selectedPage.name,
        status: "active",
      });

      setPages([]);
      setSelectedPage(null);
      setOauthState(null);

      setSuccess(
        `${selectedPage.name} has been connected to ${selectedStore?.name}.`,
      );

      await loadConnectionStatus();
    } catch (err) {
      console.error("Page selection error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to connect this Facebook Page.",
      );
    } finally {
      setSaving(false);
    }
  };

  // Disconnect Facebook Page and delete its stored token.
  const handleDisconnect = async () => {
    if (!storeId) {
      setError("Please select a store first.");
      return;
    }

    if (!canManageMessenger) {
      setError(
        "Only the store owner or an admin can disconnect Facebook.",
      );
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to disconnect this Facebook Page? Messenger integration will stop working for this store.",
    );

    if (!confirmed) return;

    setDisconnecting(true);
    setError("");
    setSuccess("");

    try {
      const { data, error: functionError } =
        await supabase.functions.invoke<ConnectionResponse>(
          "meta-disconnect-page",
          {
            body: { storeId },
          },
        );

      if (functionError) {
        throw new Error(
          functionError.message ||
            "Unable to disconnect Facebook Page.",
        );
      }

      if (data?.error) {
        throw new Error(data.error);
      }

      if (!data?.success || !data?.disconnected) {
        throw new Error(
          "The Facebook Page could not be disconnected.",
        );
      }

      setConnectedPage(null);
      setPages([]);
      setSelectedPage(null);
      setOauthState(null);

      processedState.current = null;

      setSuccess(
        "Facebook Page disconnected successfully. You can connect another Page anytime.",
      );

      await loadConnectionStatus();
    } catch (err) {
      console.error("Facebook disconnect error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to disconnect Facebook Page.",
      );
    } finally {
      setDisconnecting(false);
    }
  };

  const handleCancelSelection = () => {
    setPages([]);
    setSelectedPage(null);
    setOauthState(null);
    setError("");
  };

  if (!selectedStore) {
    return (
      <div className="max-w-3xl mx-auto">
        <div className="bg-white border border-gray-200 rounded-2xl p-8 text-center">
          <Store className="w-10 h-10 text-gray-400 mx-auto mb-3" />

          <h2 className="text-lg font-semibold text-gray-900">
            No store selected
          </h2>

          <p className="text-sm text-gray-500 mt-2">
            Select a store before configuring Messenger.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center">
            <MessageCircle className="w-6 h-6 text-blue-600" />
          </div>

          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Messenger Integration
            </h1>

            <p className="text-sm text-gray-500">
              Connect your Facebook Page to receive customer messages
              and orders.
            </p>
          </div>
        </div>
      </div>

      {/* Selected store */}
      <div className="bg-white border border-gray-200 rounded-2xl p-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gray-100 flex items-center justify-center">
            <Store className="w-5 h-5 text-gray-600" />
          </div>

          <div>
            <p className="text-xs text-gray-500">Selected store</p>

            <p className="font-semibold text-gray-900">
              {selectedStore.name}
            </p>
          </div>

          <div className="ml-auto text-xs font-medium px-3 py-1 rounded-full bg-gray-100 text-gray-600 capitalize">
            {selectedStore.role}
          </div>
        </div>
      </div>

      {/* Error message */}
      {error && (
        <div className="flex items-start gap-3 p-4 rounded-xl border border-red-200 bg-red-50 text-red-700">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <p className="text-sm">{error}</p>
        </div>
      )}

      {/* Success message */}
      {success && (
        <div className="flex items-start gap-3 p-4 rounded-xl border border-green-200 bg-green-50 text-green-700">
          <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
          <p className="text-sm">{success}</p>
        </div>
      )}

      {/* Facebook connection card */}
      <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden">
        <div className="p-6 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-[#1877F2] flex items-center justify-center text-white">
              <FacebookLogo className="w-7 h-7" />
            </div>

            <div>
              <h2 className="font-bold text-gray-900">
                Facebook Messenger
              </h2>

              <p className="text-sm text-gray-500">
                Official Meta integration
              </p>
            </div>
          </div>
        </div>

        <div className="p-6 space-y-5">
          {connectedPage ? (
            <div className="rounded-xl border border-green-200 bg-green-50 p-5">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-6 h-6 text-green-600 shrink-0" />

                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-green-800">
                    Facebook Page connected
                  </p>

                  <p className="text-sm text-green-700 mt-1">
                    {connectedPage.name}
                  </p>

                  <p className="text-xs text-green-600 mt-1">
                    Page ID: {connectedPage.id}
                  </p>

                  <span className="inline-flex mt-3 items-center gap-1.5 text-xs font-semibold text-green-700 bg-green-100 px-2.5 py-1 rounded-full">
                    <span className="w-1.5 h-1.5 bg-green-600 rounded-full" />
                    Connected
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <>
              <div>
                <h3 className="font-semibold text-gray-900 mb-2">
                  Connect your business Page
                </h3>

                <p className="text-sm text-gray-600 leading-relaxed">
                  Authorize MineYu to access the Facebook Page you
                  manage. You can choose which Page to connect to
                  this store.
                </p>
              </div>

              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <ShieldCheck className="w-5 h-5 text-green-600 shrink-0" />

                  <p className="text-sm text-gray-600">
                    Page access tokens are encrypted and stored
                    server-side.
                  </p>
                </div>

                <div className="flex items-start gap-3">
                  <Link2 className="w-5 h-5 text-blue-600 shrink-0" />

                  <p className="text-sm text-gray-600">
                    You choose the Facebook Page connected to your
                    MineYu store.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleConnectFacebook}
                disabled={connecting || !canManageMessenger}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#1877F2] text-white font-semibold hover:bg-[#166FE5] disabled:opacity-50 disabled:cursor-not-allowed transition"
              >
                {connecting ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Connecting...
                  </>
                ) : (
                  <>
                    <FacebookLogo className="w-5 h-5" />
                    Connect Facebook Page
                  </>
                )}
              </button>

              {!canManageMessenger && (
                <p className="text-xs text-amber-700">
                  Only the store owner or an admin can manage this
                  connection.
                </p>
              )}
            </>
          )}
        </div>
      </div>

            {/* Messenger Inbox */}
      {connectedPage && (
        <MessengerInbox />
      )}

      {/* Loading Pages */}
      {loading && (
        <div className="bg-white border border-gray-200 rounded-2xl p-8 flex flex-col items-center justify-center">
          <Loader2 className="w-8 h-8 text-blue-600 animate-spin mb-3" />

          <p className="font-medium text-gray-800">
            Loading your Facebook Pages...
          </p>

          <p className="text-sm text-gray-500 mt-1">
            Please wait while MineYu retrieves your available Pages.
          </p>
        </div>
      )}

      {/* Facebook Page selection */}
      {pages.length > 0 && !loading && (
        <div className="bg-white border border-gray-200 rounded-2xl p-6 space-y-5">
          <div>
            <h2 className="text-lg font-bold text-gray-900">
              Select a Facebook Page
            </h2>

            <p className="text-sm text-gray-500 mt-1">
              Choose the Page you want to connect to {selectedStore.name}.
            </p>
          </div>

          <div className="space-y-3">
            {pages.map((page) => {
              const isSelected = selectedPage?.id === page.id;

              return (
                <button
                  type="button"
                  key={page.id}
                  onClick={() => setSelectedPage(page)}
                  className={`w-full text-left p-4 rounded-xl border-2 transition ${
                    isSelected
                      ? "border-blue-600 bg-blue-50"
                      : "border-gray-200 hover:border-gray-300"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-blue-100 flex items-center justify-center text-blue-600">
                      <FacebookLogo className="w-6 h-6" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-gray-900 truncate">
                        {page.name}
                      </p>

                      <p className="text-xs text-gray-500">
                        Page ID: {page.id}
                      </p>
                    </div>

                    <div
                      className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                        isSelected
                          ? "border-blue-600 bg-blue-600"
                          : "border-gray-300"
                      }`}
                    >
                      {isSelected && (
                        <CheckCircle2 className="w-4 h-4 text-white" />
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={handleSelectPage}
              disabled={!selectedPage || saving || !canManageMessenger}
              className="flex-1 inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-gray-900 text-white font-semibold hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition"
            >
              {saving ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Saving connection...
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-5 h-5" />
                  Connect selected Page
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleCancelSelection}
              disabled={saving}
              className="px-6 py-3 rounded-xl border border-gray-200 text-gray-700 font-medium hover:bg-gray-50 transition disabled:opacity-50"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Connection information */}
      <div className="rounded-xl bg-blue-50 border border-blue-100 p-5">
        <h3 className="font-semibold text-blue-900 mb-2">
          What happens after connecting?
        </h3>

        <p className="text-sm text-blue-800 leading-relaxed">
          The Facebook Page connection is the first step. We'll
          implement Messenger webhooks and the ordering conversation
          engine next. Once those are ready, customers will be able
          to browse your products, submit orders through Messenger,
          and have confirmed orders saved directly to your MineYu
          dashboard.
        </p>
      </div>

      {/* Disconnect */}
      {connectedPage && canManageMessenger && (
        <div className="flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={handleDisconnect}
            disabled={disconnecting}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-red-200 text-red-600 font-medium hover:bg-red-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
          >
            {disconnecting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Disconnecting...
              </>
            ) : (
              <>
                <Unplug className="w-4 h-4" />
                Disconnect Facebook Page
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
