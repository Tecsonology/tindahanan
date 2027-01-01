
import {
  createContext,
  useContext,
  useEffect,
  useCallback,
  useMemo,
  useState,
  useRef,
  type ReactNode,
} from "react";

import { supabase } from "../../lib/supabase";
import type { StoreIndustry, StorePlan, StorefrontTemplate } from "../../types";

// ============================================
// TYPES
// ============================================

export interface DashboardStore {
  id: string;
  owner_id: string;
  name: string;
  slug: string;
  industry: StoreIndustry;
  storefront_template?: StorefrontTemplate | null;
  logo: string | null;
  tagline: string | null;
  status: string;
  plan: StorePlan;
  role: "owner" | "admin" | "member";
}

export interface AccountSubscription {
  id: string;
  owner_id: string;
  plan: StorePlan;
  status: "active" | "cancelled" | "expired";
  price: number;
  billing_cycle: "monthly" | "yearly" | null;
  started_at: string | null;
  expires_at: string | null;
  created_at: string | null;
  updated_at: string | null;
}

interface DashboardStoreContextType {
  // Stores
  stores: DashboardStore[];

  selectedStore: DashboardStore | null;
  setSelectedStore: (store: DashboardStore) => void;

  overviewStoreId: string;
  setOverviewStoreId: (storeId: string) => void;

  // Account subscription
  accountSubscription: AccountSubscription | null;
  accountPlan: StorePlan;
  subscriptionStatus: AccountSubscription["status"] | null;

  // Store limits
  storeLimit: number;
  ownedStoreCount: number;
  remainingStoreSlots: number;
  canCreateStore: boolean;

  // Loading and actions
  loading: boolean;
  subscriptionLoading: boolean;
  error: string | null;

  refreshStores: () => Promise<void>;
  refreshSubscription: () => Promise<void>;
}

// ============================================
// CONTEXT
// ============================================

const DashboardStoreContext =
  createContext<DashboardStoreContextType | undefined>(
    undefined
  );

const STORAGE_KEY = "mineyu_selected_store";
const OVERVIEW_STORAGE_KEY = "mineyu_overview_store";

// ============================================
// PLAN LIMITS
// ============================================

const STORE_LIMITS: Record<StorePlan, number> = {
  free: 1,
  starter: 3,
  pro: 10,
};

// ============================================
// PROVIDER
// ============================================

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

  const [accountSubscription, setAccountSubscription] =
    useState<AccountSubscription | null>(null);

  const [loading, setLoading] = useState(true);

  const [subscriptionLoading, setSubscriptionLoading] =
    useState(true);

  const [error, setError] = useState<string | null>(null);

  // Prevent state updates after provider unmount.
  const mountedRef = useRef(true);

  // Prevent overlapping store refreshes.
  const refreshInProgressRef = useRef(false);

  // ============================================
  // CLEAR USER DATA
  // ============================================

  const clearUserData = useCallback(() => {
    setStores([]);
    setSelectedStoreState(null);
    setOverviewStoreIdState("all");
    setAccountSubscription(null);
    setError(null);

    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(OVERVIEW_STORAGE_KEY);
  }, []);

  // ============================================
  // LOAD ACCOUNT SUBSCRIPTION
  // ============================================

  const loadAccountSubscription = useCallback(
    async (userId: string) => {
      setSubscriptionLoading(true);

      try {
        const { data, error: subscriptionError } =
          await supabase
            .from("account_subscriptions")
            .select(
              "id, owner_id, plan, status, price, billing_cycle, started_at, expires_at, created_at, updated_at"
            )
            .eq("owner_id", userId)
            .maybeSingle();

        if (subscriptionError) {
          throw subscriptionError;
        }

        if (mountedRef.current) {
          setAccountSubscription(
            data as AccountSubscription | null
          );
        }

        return data as AccountSubscription | null;
      } catch (err) {
        console.error(
          "Failed to load account subscription:",
          err
        );

        if (mountedRef.current) {
          setAccountSubscription(null);
        }

        throw err;
      } finally {
        if (mountedRef.current) {
          setSubscriptionLoading(false);
        }
      }
    },
    []
  );

  // ============================================
  // REFRESH SUBSCRIPTION
  // ============================================

  const refreshSubscription = useCallback(async () => {
    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;

      if (!user) {
        if (mountedRef.current) {
          setAccountSubscription(null);
          setSubscriptionLoading(false);
        }

        return;
      }

      await loadAccountSubscription(user.id);
    } catch (err) {
      console.error(
        "Failed to refresh subscription:",
        err
      );
    }
  }, [loadAccountSubscription]);

  // ============================================
  // STORE SELECTION
  // ============================================

  const setSelectedStore = useCallback(
    (store: DashboardStore) => {
      const availableStore = stores.find(
        (item) => item.id === store.id
      );

      if (!availableStore) return;

      setSelectedStoreState(availableStore);

      localStorage.setItem(
        STORAGE_KEY,
        availableStore.id
      );
    },
    [stores]
  );

  const setOverviewStoreId = useCallback(
    (storeId: string) => {
      if (storeId !== "all") {
        const availableStore = stores.some(
          (store) => store.id === storeId
        );

        if (!availableStore) return;
      }

      setOverviewStoreIdState(storeId);

      localStorage.setItem(
        OVERVIEW_STORAGE_KEY,
        storeId
      );
    },
    [stores]
  );

  // ============================================
  // REFRESH STORES
  // ============================================

  const refreshStores = useCallback(async () => {
    if (refreshInProgressRef.current) return;

    refreshInProgressRef.current = true;

    if (mountedRef.current) {
      setLoading(true);
      setError(null);
    }

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;

      if (!user) {
        if (mountedRef.current) {
          clearUserData();
          setSubscriptionLoading(false);
        }

        return;
      }

      // ==========================================
      // LOAD ACCOUNT SUBSCRIPTION
      // ==========================================

      try {
        await loadAccountSubscription(user.id);
      } catch (subscriptionError) {
        console.error(
          "Subscription loading failed:",
          subscriptionError
        );
      }

      // ==========================================
      // LOAD OWNED STORES
      // ==========================================

      const {
        data: ownedStores,
        error: ownerError,
      } = await supabase
        .from("stores")
        .select(
          "id, owner_id, name, slug, industry, logo, tagline, status, plan, storefront_template"
        )
        .eq("owner_id", user.id);

      if (ownerError) throw ownerError;

      // ==========================================
      // LOAD MEMBERSHIPS
      // ==========================================

      const {
        data: memberships,
        error: memberError,
      } = await supabase
        .from("store_members")
        .select("store_id, role")
        .eq("user_id", user.id);

      if (memberError) throw memberError;

      const ownedStoreIds = new Set(
        (ownedStores ?? []).map((store) => store.id)
      );

      const memberStoreIds = [
        ...new Set(
          (memberships ?? [])
            .map((membership) => membership.store_id)
            .filter((id) => !ownedStoreIds.has(id))
        ),
      ];

      // ==========================================
      // LOAD MEMBER STORES
      // ==========================================

      let memberStores: Omit<
        DashboardStore,
        "role"
      >[] = [];

      if (memberStoreIds.length > 0) {
        const {
          data,
          error: storesError,
        } = await supabase
          .from("stores")
          .select(
            "id, owner_id, name, slug, industry, logo, tagline, status, plan, storefront_template"
          )
          .in("id", memberStoreIds);

        if (storesError) throw storesError;

        memberStores = (data ?? []) as Omit<
          DashboardStore,
          "role"
        >[];
      }

      // ==========================================
      // FORMAT STORES
      // ==========================================

      const owned: DashboardStore[] = (
        ownedStores ?? []
      ).map((store) => ({
        ...store,
        role: "owner" as const,
      })) as DashboardStore[];

      const members: DashboardStore[] =
        memberStores.map((store) => {
          const membership = memberships?.find(
            (item) => item.store_id === store.id
          );

          return {
            ...store,
            role: (membership?.role ||
              "member") as DashboardStore["role"],
          };
        });

      const availableStores = [...owned, ...members];

      if (!mountedRef.current) return;

      setStores(availableStores);

      // ==========================================
      // RESTORE SELECTED STORE
      // ==========================================

      const savedStoreId =
        localStorage.getItem(STORAGE_KEY);

      const previousSelection = availableStores.find(
        (store) => store.id === savedStoreId
      );

      const nextStore =
        previousSelection ||
        availableStores[0] ||
        null;

      setSelectedStoreState(nextStore);

      if (nextStore) {
        localStorage.setItem(
          STORAGE_KEY,
          nextStore.id
        );
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }

      // ==========================================
      // RESTORE OVERVIEW SELECTION
      // ==========================================

      const savedOverviewId =
        localStorage.getItem(OVERVIEW_STORAGE_KEY);

      const validOverviewSelection =
        savedOverviewId === "all" ||
        availableStores.some(
          (store) => store.id === savedOverviewId
        );

      const nextOverviewId =
        validOverviewSelection
          ? savedOverviewId || "all"
          : "all";

      setOverviewStoreIdState(nextOverviewId);

      localStorage.setItem(
        OVERVIEW_STORAGE_KEY,
        nextOverviewId
      );
    } catch (err) {
      console.error(
        "Failed to load dashboard data:",
        err
      );

      if (mountedRef.current) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load dashboard data."
        );
      }
    } finally {
      refreshInProgressRef.current = false;

      if (mountedRef.current) {
        setLoading(false);
      }
    }
  }, [
    clearUserData,
    loadAccountSubscription,
  ]);

  // ============================================
  // AUTH STATE
  // ============================================

  useEffect(() => {
    mountedRef.current = true;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (event) => {
        if (event === "SIGNED_OUT") {
          clearUserData();
          setLoading(false);
          setSubscriptionLoading(false);
          return;
        }

        if (
          event === "SIGNED_IN" ||
          event === "TOKEN_REFRESHED" ||
          event === "USER_UPDATED"
        ) {
          setTimeout(() => {
            if (mountedRef.current) {
              void refreshStores();
            }
          }, 0);
        }
      }
    );

    // Initial load.
    void refreshStores();

    return () => {
      mountedRef.current = false;
      subscription.unsubscribe();
    };
  }, [refreshStores, clearUserData]);

  // ============================================
  // DERIVED SUBSCRIPTION INFORMATION
  // ============================================

  const accountPlan: StorePlan =
    accountSubscription?.plan ?? "free";

  const subscriptionStatus =
    accountSubscription?.status ?? null;

  const storeLimit = STORE_LIMITS[accountPlan];

  // Only owned stores count toward the account limit.
  const ownedStoreCount = stores.filter(
    (store) => store.role === "owner"
  ).length;

  const remainingStoreSlots = Math.max(
    0,
    storeLimit - ownedStoreCount
  );

  const canCreateStore =
    !loading &&
    !subscriptionLoading &&
    accountSubscription?.status === "active" &&
    ownedStoreCount < storeLimit;

  // ============================================
  // CONTEXT VALUE
  // ============================================

  const contextValue = useMemo(
    () => ({
      stores,

      selectedStore,
      setSelectedStore,

      overviewStoreId,
      setOverviewStoreId,

      accountSubscription,
      accountPlan,
      subscriptionStatus,

      storeLimit,
      ownedStoreCount,
      remainingStoreSlots,
      canCreateStore,

      loading,
      subscriptionLoading,
      error,

      refreshStores,
      refreshSubscription,
    }),
    [
      stores,
      selectedStore,
      setSelectedStore,
      overviewStoreId,
      setOverviewStoreId,
      accountSubscription,
      accountPlan,
      subscriptionStatus,
      storeLimit,
      ownedStoreCount,
      remainingStoreSlots,
      canCreateStore,
      loading,
      subscriptionLoading,
      error,
      refreshStores,
      refreshSubscription,
    ]
  );

  return (
    <DashboardStoreContext.Provider
      value={contextValue}
    >
      {children}
    </DashboardStoreContext.Provider>
  );
}

// ============================================
// HOOK
// ============================================

export function useDashboardStore() {
  const context = useContext(DashboardStoreContext);

  if (!context) {
    throw new Error(
      "useDashboardStore must be used inside DashboardStoreProvider"
    );
  }

  return context;
}
