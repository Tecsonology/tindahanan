
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import { supabase } from "../../lib/supabase";
import type { StoreIndustry } from "../../types";

export interface DashboardStore {
  id: string;
  owner_id: string;
  name: string;
  slug: string;
  industry: StoreIndustry;
  logo: string | null;
  tagline: string | null;
  status: string;
  plan: string;
  role: "owner" | "admin" | "member";
}

interface DashboardStoreContextType {
  stores: DashboardStore[];

  // Individual store selection for store management pages.
  selectedStore: DashboardStore | null;
  setSelectedStore: (store: DashboardStore) => void;

  // Separate selection for the Overview dashboard.
  overviewStoreId: string;
  setOverviewStoreId: (storeId: string) => void;

  loading: boolean;
  error: string | null;
  refreshStores: () => Promise<void>;
}

const DashboardStoreContext =
  createContext<DashboardStoreContextType | undefined>(undefined);

const STORAGE_KEY = "mineyu_selected_store";
const OVERVIEW_STORAGE_KEY = "mineyu_overview_store";

export function DashboardStoreProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [stores, setStores] = useState<DashboardStore[]>([]);

  const [selectedStore, setSelectedStoreState] =
    useState<DashboardStore | null>(null);

  const [overviewStoreId, setOverviewStoreIdState] =
    useState<string>("all");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Individual store selection.
  const setSelectedStore = (store: DashboardStore) => {
    const availableStore = stores.find(
      (item) => item.id === store.id
    );

    if (!availableStore) return;

    setSelectedStoreState(availableStore);
    localStorage.setItem(STORAGE_KEY, availableStore.id);
  };

  // Overview selection: "all" or a specific store ID.
  const setOverviewStoreId = (storeId: string) => {
    if (storeId !== "all") {
      const availableStore = stores.some(
        (store) => store.id === storeId
      );

      if (!availableStore) return;
    }

    setOverviewStoreIdState(storeId);
    localStorage.setItem(OVERVIEW_STORAGE_KEY, storeId);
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
        setOverviewStoreIdState("all");

        localStorage.removeItem(STORAGE_KEY);
        localStorage.removeItem(OVERVIEW_STORAGE_KEY);

        return;
      }

      // Get stores directly owned by the user.
      const { data: ownedStores, error: ownerError } = await supabase
        .from("stores")
        .select(
          "id, owner_id, name, slug, industry, logo, tagline, status, plan"
        )
        .eq("owner_id", user.id);

      if (ownerError) throw ownerError;

      // Get stores where the user is a member.
      const { data: memberships, error: memberError } = await supabase
        .from("store_members")
        .select("store_id, role")
        .eq("user_id", user.id);

      if (memberError) throw memberError;

      const memberStoreIds = (memberships ?? [])
        .map((membership) => membership.store_id)
        .filter(
          (id) => !(ownedStores ?? []).some((store) => store.id === id)
        );

      let memberStores: Omit<DashboardStore, "role">[] = [];

      if (memberStoreIds.length > 0) {
        const { data, error: storesError } = await supabase
          .from("stores")
          .select(
            "id, owner_id, name, slug, industry, logo, tagline, status, plan"
          )
          .in("id", memberStoreIds);

        if (storesError) throw storesError;

        memberStores = (data ?? []) as Omit<
          DashboardStore,
          "role"
        >[];
      }

      const owned: DashboardStore[] = (ownedStores ?? []).map(
        (store) => ({
          ...store,
          role: "owner",
        })
      );

      const members: DashboardStore[] = memberStores.map((store) => {
        const membership = memberships?.find(
          (item) => item.store_id === store.id
        );

        return {
          ...store,
          role: (membership?.role || "member") as DashboardStore["role"],
        };
      });

      const availableStores = [...owned, ...members];

      setStores(availableStores);

      // Restore the individual store selection.
      const savedStoreId = localStorage.getItem(STORAGE_KEY);

      const previousSelection = availableStores.find(
        (store) => store.id === savedStoreId
      );

      const nextStore =
        previousSelection || availableStores[0] || null;

      setSelectedStoreState(nextStore);

      if (nextStore) {
        localStorage.setItem(STORAGE_KEY, nextStore.id);
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }

      // Restore Overview selection.
      // Defaults to All Stores.
      const savedOverviewId =
        localStorage.getItem(OVERVIEW_STORAGE_KEY);

      const validOverviewSelection =
        savedOverviewId === "all" ||
        availableStores.some((store) => store.id === savedOverviewId);

      const nextOverviewId = validOverviewSelection
        ? savedOverviewId || "all"
        : "all";

      setOverviewStoreIdState(nextOverviewId);

      localStorage.setItem(
        OVERVIEW_STORAGE_KEY,
        nextOverviewId
      );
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

        overviewStoreId,
        setOverviewStoreId,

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
