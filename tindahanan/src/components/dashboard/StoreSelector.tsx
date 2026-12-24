
import { useState } from "react";
import {
  Store,
  ChevronDown,
  Check,
  Plus,
  Loader2,
} from "lucide-react";
import { useNavigate } from "react-router";

import { useDashboardStore } from "./DashboardStoreContext";

function StoreSelector() {
  const {
    stores,
    selectedStore,
    setSelectedStore,
    loading,
    error,
  } = useDashboardStore();

  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  if (loading) {
    return (
      <div className="mx-4 mt-5 p-4 border border-gray-100 rounded-xl flex items-center gap-3">
        <Loader2 className="animate-spin text-orange-500" size={19} />
        <span className="text-sm text-gray-400">Loading stores...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-4 mt-5 p-3 rounded-xl bg-red-50 text-red-600 text-xs">
        Unable to load stores. Please refresh the page.
      </div>
    );
  }

  if (stores.length === 0) {
    return (
      <div className="mx-4 mt-5 p-4 border border-dashed border-gray-200 rounded-xl">
        <div className="flex items-center gap-2 mb-3">
          <Store size={18} className="text-orange-500" />
          <span className="text-sm font-semibold">No stores yet</span>
        </div>

        <p className="text-xs text-gray-400 mb-4">
          Create your first online store to get started.
        </p>

        <button
          onClick={() => navigate("/createStore")}
          className="w-full flex items-center justify-center gap-2 bg-orange-500 text-white py-2.5 rounded-lg text-xs font-semibold hover:bg-orange-600"
        >
          <Plus size={15} />
          Create Store
        </button>
      </div>
    );
  }

  return (
    <div className="relative px-4 pt-5">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-3 p-3 rounded-xl border border-gray-200 hover:bg-gray-50 transition"
        aria-expanded={open}
      >
        {selectedStore?.logo ? (
          <img
            src={selectedStore.logo}
            alt=""
            className="w-10 h-10 rounded-lg object-cover"
          />
        ) : (
          <div className="w-10 h-10 rounded-lg bg-orange-100 text-orange-600 flex items-center justify-center">
            <Store size={20} />
          </div>
        )}

        <div className="flex-1 min-w-0 text-left">
          <p className="text-[10px] text-gray-400 uppercase tracking-wider">
            Current store
          </p>

          <p className="text-sm font-semibold truncate text-gray-800">
            {selectedStore?.name}
          </p>
        </div>

        <ChevronDown
          size={16}
          className={`text-gray-400 transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <>
          <button
            className="fixed inset-0 z-40 cursor-default"
            onClick={() => setOpen(false)}
            aria-label="Close store selector"
          />

          <div className="absolute left-4 right-4 top-full mt-2 z-50 bg-white border border-gray-200 rounded-xl shadow-xl p-2">
            <p className="px-3 py-2 text-[10px] font-bold tracking-widest text-gray-400">
              YOUR STORES
            </p>

            <div className="max-h-64 overflow-y-auto">
              {stores.map((store) => {
                const active = selectedStore?.id === store.id;

                return (
                  <button
                    key={store.id}
                    onClick={() => {
                      setSelectedStore(store);
                      setOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 p-3 rounded-lg text-left transition ${
                      active
                        ? "bg-orange-50"
                        : "hover:bg-gray-50"
                    }`}
                  >
                    {store.logo ? (
                      <img
                        src={store.logo}
                        alt=""
                        className="w-9 h-9 rounded-lg object-cover"
                      />
                    ) : (
                      <div className="w-9 h-9 rounded-lg bg-orange-100 text-orange-600 flex items-center justify-center">
                        <Store size={17} />
                      </div>
                    )}

                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-gray-800 truncate">
                        {store.name}
                      </p>
                      <p className="text-[10px] text-gray-400 capitalize">
                        {store.role}
                      </p>
                    </div>

                    {active && (
                      <Check size={17} className="text-orange-500" />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="border-t border-gray-100 mt-2 pt-2">
              <button
                onClick={() => {
                  setOpen(false);
                  navigate("/createStore");
                }}
                className="w-full flex items-center gap-2 p-3 text-sm font-semibold text-orange-500 hover:bg-orange-50 rounded-lg"
              >
                <Plus size={17} />
                Create another store
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default StoreSelector;
