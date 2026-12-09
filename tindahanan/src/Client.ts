import type { Store } from "./types"

export const stores: Record<string, Store> = {
  tealuxe: {
    id: "1",
    slug: "tealuxe",
    name: "TeaLuxe Milk Tea House",
    color: "#0d4d2e",
    status: "active",
    plan: "starter",
    createdAt: "2026-12-10T00:00:00Z",
    updatedAt: "2026-12-10T00:00:00Z",
    contacts: [
      { channel: "messenger", url: "https://m.me/tealuxe.pasay", isPrimary: true }
    ],
    messengerUrl: "https://m.me/tealuxe.pasay",
    payments: [
      { method: "gcash", accountName: "TeaLuxe", accountNumber: "0917-XXX-XXXX" }
    ],
    deliveryMethods: ["pickup", "grab"],
    categories: [
      { id: "c1", name: "Milk Tea", slug: "milk-tea", sortOrder: 0 },
      { id: "c2", name: "Snacks", slug: "snacks", sortOrder: 1 },
    ],
    products: [
      {
        id: "p1",
        name: "Classic Milk Tea",
        price: 99,
        category: "Milk Tea",
        status: "available",
        isBestSeller: true,
        sortOrder: 0,
      },
      {
        id: "p2",
        name: "Fries",
        price: 89,
        category: "Snacks",
        status: "available",
        sortOrder: 0,
      },
    ],
  },


  desarapen: {
    id: "2",
    slug: "tealuxe",
    name: "Desarapen",
    color: "#d8b60b",
    status: "active",
    plan: "starter",
    createdAt: "2026-12-10T00:00:00Z",
    updatedAt: "2026-12-10T00:00:00Z",
    contacts: [
      { channel: "messenger", url: "https://m.me/killjhon.tecson", isPrimary: true }
    ],
    messengerUrl: "https://m.me/killjhon.tecson",
    payments: [
      { method: "gcash", accountName: "TeaLuxe", accountNumber: "0917-XXX-XXXX" }
    ],
    deliveryMethods: ["pickup", "grab"],
    categories: [
      { id: "c1", name: "Milk Tea", slug: "milk-tea", sortOrder: 0 },
      { id: "c2", name: "Snacks", slug: "snacks", sortOrder: 1 },
    ],
    products: [
      {
        id: "p1",
        name: "Classic Milk Tea",
        price: 99,
        category: "Milk Tea",
        status: "available",
        isBestSeller: true,
        sortOrder: 0,
      },
      {
        id: "p2",
        name: "Fries",
        price: 89,
        category: "Snacks",
        status: "available",
        sortOrder: 0,
      },
    ],
  }
}