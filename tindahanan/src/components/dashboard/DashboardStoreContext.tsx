
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import { supabase } from "../../lib/supabase";

export interface DashboardStore {
  id: string;
  owner_id: string;
  name: string;
  slug: string;
  logo: string | null;
  tagline: string | null;
  status: string;
  role: "owner" | "admin" | "member";
}

interface DashboardStoreContextType {
  stores: DashboardStore[];
  selectedStore: DashboardStore | null;
  setSelectedStore: (store: DashboardStore) => void;
  loading: boolean;
  error: string | null;
  refreshStores: () => Promise<void>;
}

const DashboardStoreContext =
  createContext<DashboardStoreContextType | undefined>(undefined);

const STORAGE_KEY = "mineyu_selected_store";

export function DashboardStoreProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [stores, setStores] = useState<DashboardStore[]>([]);
  const [selectedStore, setSelectedStoreState] =
    useState<DashboardStore | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const setSelectedStore = (store: DashboardStore) => {
    setSelectedStoreState(store);
    localStorage.setItem(STORAGE_KEY, store.id);
  };

  const refreshStores = async () => {
    setLoading(true);
    setError(null);

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;

      if (!user) {
        setStores([]);
        setSelectedStoreState(null);
        localStorage.removeItem(STORAGE_KEY);
        return;
      }

      const { data, error: storeError } = await supabase
        .from("store_members")
        .select(`
          role,
          stores (
            id,
            owner_id,
            name,
            slug,
            logo,
            tagline,
            status
          )
        `)
        .eq("user_id", user.id);

      if (storeError) throw storeError;

      const availableStores: DashboardStore[] = (data ?? [])
        .filter((membership) => membership.stores !== null)
        .map((membership) => {
          const store = membership.stores as unknown as Omit<
            DashboardStore,
            "role"
          >;

          return {
            ...store,
            role: membership.role as DashboardStore["role"],
          };
        });

      setStores(availableStores);

      const savedStoreId = localStorage.getItem(STORAGE_KEY);

      const previousSelection = availableStores.find(
        (store) => store.id === savedStoreId
      );

      const nextStore = previousSelection || availableStores[0] || null;

      setSelectedStoreState(nextStore);

      if (nextStore) {
        localStorage.setItem(STORAGE_KEY, nextStore.id);
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch (err) {
      console.error("Failed to load stores:", err);
      setError(
        err instanceof Error ? err.message : "Unable to load stores."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void refreshStores();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN" || event === "SIGNED_OUT") {
        setTimeout(() => {
          void refreshStores();
        }, 0);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  return (
    <DashboardStoreContext.Provider
      value={{
        stores,
        selectedStore,
        setSelectedStore,
        loading,
        error,
        refreshStores,
      }}
    >
      {children}
    </DashboardStoreContext.Provider>
  );
}

export function useDashboardStore() {
  const context = useContext(DashboardStoreContext);

  if (!context) {
    throw new Error(
      "useDashboardStore must be used inside DashboardStoreProvider"
    );
  }

  return context;
}
