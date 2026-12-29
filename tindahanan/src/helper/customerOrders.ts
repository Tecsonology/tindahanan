
export const CUSTOMER_ORDERS_STORAGE_KEY = "mineyu_customer_orders_v1";

export interface SavedCustomerOrder {
  trackingToken: string;
  orderNumber: string | number;
  storeName: string;
  storeSlug: string;
  savedAt: string;
}

/**
 * Get all customer orders saved in this browser.
 */
export function getSavedCustomerOrders(): SavedCustomerOrder[] {
  try {
    const stored = localStorage.getItem(CUSTOMER_ORDERS_STORAGE_KEY);

    if (!stored) return [];

    const parsed: unknown = JSON.parse(stored);

    if (!Array.isArray(parsed)) return [];

    return parsed.filter(
      (order): order is SavedCustomerOrder =>
        order !== null &&
        typeof order === "object" &&
        typeof order.trackingToken === "string" &&
        (typeof order.orderNumber === "string" ||
          typeof order.orderNumber === "number") &&
        typeof order.storeName === "string" &&
        typeof order.storeSlug === "string" &&
        typeof order.savedAt === "string"
    );
  } catch (error) {
    console.error("Failed to load saved customer orders:", error);
    return [];
  }
}

/**
 * Save an order after it has been successfully created in Supabase.
 * Existing tracking tokens are not duplicated.
 */
export function saveCustomerOrder(
  order: SavedCustomerOrder
): void {
  try {
    const existingOrders = getSavedCustomerOrders();

    const updatedOrders = [
      order,
      ...existingOrders.filter(
        (existing) =>
          existing.trackingToken !== order.trackingToken
      ),
    ];

    localStorage.setItem(
      CUSTOMER_ORDERS_STORAGE_KEY,
      JSON.stringify(updatedOrders)
    );
  } catch (error) {
    console.error("Failed to save customer order locally:", error);
  }
}

/**
 * Remove an order from the local My Orders list.
 * This does NOT delete the actual order from Supabase.
 */
export function removeSavedCustomerOrder(
  trackingToken: string
): void {
  try {
    const updatedOrders = getSavedCustomerOrders().filter(
      (order) => order.trackingToken !== trackingToken
    );

    localStorage.setItem(
      CUSTOMER_ORDERS_STORAGE_KEY,
      JSON.stringify(updatedOrders)
    );
  } catch (error) {
    console.error("Failed to remove saved customer order:", error);
  }
}
