
import { useState } from "react";
import { useNavigate } from "react-router";

import {
  Menu,
  Bell,
  Search,
  ChevronDown,
  LogOut,
  User,
  Store,
} from "lucide-react";

import { supabase } from "../../lib/supabase";
import { useDashboardStore } from "../../components/dashboard/DashboardStoreContext";

interface DashboardHeaderProps {
  onMenuClick: () => void;
}

function DashboardHeader({ onMenuClick }: DashboardHeaderProps) {
  const navigate = useNavigate();

  const {
    stores,
    selectedStore,
    setSelectedStore,
    loading: storesLoading,
  } = useDashboardStore();

  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  const handleLogout = async () => {
    try {
      setLoggingOut(true);
      setLogoutError("");

      const { error } = await supabase.auth.signOut();

      if (error) throw error;

      navigate("/login", { replace: true });
    } catch (error) {
      console.error("Logout failed:", error);

      setLogoutError(
        error instanceof Error
          ? error.message
          : "Unable to log out. Please try again."
      );
    } finally {
      setLoggingOut(false);
      setMenuOpen(false);
    }
  };

  const handleStoreChange = (storeId: string) => {
    const store = stores.find((item) => item.id === storeId);

    if (store) {
      setSelectedStore(store);
    }
  };

  return (
    <header className="min-h-[78px] bg-white border-b border-gray-100 sticky top-0 z-30 px-5 md:px-10 flex items-center justify-between gap-4">
      {/* Left side */}
      <div className="flex items-center gap-4 min-w-0">
        <button
          onClick={onMenuClick}
          className="md:hidden text-gray-500 hover:text-gray-900"
          type="button"
        >
          <Menu size={23} />
        </button>

        <div className="hidden sm:block shrink-0">
          <p className="text-[11px] text-gray-400">
            MineYu Workspace
          </p>

          <p className="text-sm font-semibold text-gray-800">
            Store Management
          </p>
        </div>
      </div>

      {/* Right side */}
      <div className="flex items-center gap-3 md:gap-5">
        {/* Search */}
        <button
          className="hidden lg:flex items-center gap-2 border border-gray-200 rounded-xl px-3 py-2 text-xs text-gray-400 hover:bg-gray-50"
          type="button"
        >
          <Search size={15} />
          Search

          <span className="text-[10px] bg-gray-100 px-1.5 py-1 rounded">
            Ctrl K
          </span>
        </button>

        {/* Store selector */}
        <div className="relative">
          <div className="flex items-center gap-2 border border-gray-200 rounded-xl px-3 py-2 hover:border-orange-300 transition-colors">
            {selectedStore?.logo ? (
              <img
                src={selectedStore.logo}
                alt={selectedStore.name}
                className="w-7 h-7 rounded-lg object-cover"
              />
            ) : (
              <div className="w-7 h-7 rounded-lg bg-orange-50 text-orange-500 flex items-center justify-center">
                <Store size={15} />
              </div>
            )}

            <select
              value={selectedStore?.id ?? ""}
              onChange={(event) =>
                handleStoreChange(event.target.value)
              }
              disabled={storesLoading || stores.length === 0}
              className="max-w-[125px] sm:max-w-[180px] bg-transparent text-xs font-semibold text-gray-700 outline-none cursor-pointer disabled:cursor-not-allowed"
              aria-label="Select store"
            >
              {storesLoading && (
                <option value="">Loading stores...</option>
              )}

              {!storesLoading && stores.length === 0 && (
                <option value="">No stores</option>
              )}

              {stores.map((store) => (
                <option key={store.id} value={store.id}>
                  {store.name}
                </option>
              ))}
            </select>

            <ChevronDown
              size={14}
              className="text-gray-400 pointer-events-none"
            />
          </div>
        </div>

        {/* Notifications */}
        <button
          type="button"
          className="relative w-10 h-10 flex items-center justify-center rounded-full hover:bg-gray-100 text-gray-500"
        >
          <Bell size={19} />

          <span className="absolute top-2 right-2 w-2 h-2 bg-orange-500 rounded-full border-2 border-white" />
        </button>

        <div className="h-8 w-px bg-gray-200" />

        {/* Account dropdown */}
        <div className="relative">
          <button
            onClick={() => setMenuOpen((prev) => !prev)}
            className="flex items-center gap-2"
            type="button"
            aria-expanded={menuOpen}
          >
            <div className="w-9 h-9 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center font-bold text-sm">
              M
            </div>

            <div className="hidden sm:block text-left">
              <p className="text-xs font-semibold text-gray-800">
                My Account
              </p>

              <p className="text-[10px] text-gray-400">
                {selectedStore?.role === "owner"
                  ? "Store Owner"
                  : selectedStore?.role === "admin"
                    ? "Store Admin"
                    : selectedStore?.role === "member"
                      ? "Store Member"
                      : "Account"}
              </p>
            </div>

            <ChevronDown
              size={15}
              className={`hidden sm:block text-gray-400 transition-transform ${
                menuOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {menuOpen && (
            <div className="absolute right-0 top-14 w-52 bg-white border border-gray-100 rounded-xl shadow-lg py-2 z-50">
              <div className="px-4 py-3 border-b border-gray-100">
                <p className="text-xs font-semibold text-gray-800">
                  My Account
                </p>

                <p className="text-[10px] text-gray-400 mt-1">
                  {selectedStore?.name || "MineYu"}
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  navigate("/dashboard/settings");
                }}
                className="w-full flex items-center gap-3 px-4 py-3 text-sm text-gray-600 hover:bg-gray-50"
              >
                <User size={16} />
                Account Settings
              </button>

              <div className="border-t border-gray-100 my-1" />

              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="w-full flex items-center gap-3 px-4 py-3 text-sm text-red-500 hover:bg-red-50 disabled:opacity-50"
              >
                <LogOut size={16} />
                {loggingOut ? "Logging out..." : "Logout"}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Logout error */}
      {logoutError && (
        <div className="fixed bottom-5 right-5 bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-xl shadow-lg text-sm z-[100]">
          {logoutError}
        </div>
      )}
    </header>
  );
}

export default DashboardHeader;
