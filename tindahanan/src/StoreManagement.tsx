import { useState } from "react";
import ProductForm from "./components/forms/ProductForm";
import StoreForm from "./components/forms/StoreForm";

import type {
  Store,
  Product,
  NewStore,
  NewProduct,
} from "./types";

function StoreManagement() {
  const [stores, setStores] = useState<Store[]>([]);
  const [selectedStore, setSelectedStore] = useState<Store | null>(
    null
  );

  const handleCreateStore = (data: NewStore) => {
    const newStore: Store = {
      ...data,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      products: data.products ?? [],
      categories: data.categories ?? [],
    };

    setStores((previous) => [...previous, newStore]);
  };

  const handleCreateProduct = (data: NewProduct) => {
    if (!selectedStore) return;

    const newProduct: Product = {
      ...data,
      id: crypto.randomUUID(),
      sortOrder: selectedStore.products.length,
    };

    setStores((previous) =>
      previous.map((store) =>
        store.id === selectedStore.id
          ? {
              ...store,
              products: [...store.products, newProduct],
              updatedAt: new Date().toISOString(),
            }
          : store
      )
    );

    setSelectedStore((previous) =>
      previous
        ? {
            ...previous,
            products: [...previous.products, newProduct],
          }
        : null
    );
  };

  return (
    <div className="max-w-3xl mx-auto p-6 space-y-10">
      <StoreForm onSubmit={handleCreateStore} />

      <hr />

      <div>
        <h2 className="font-bold text-xl mb-4">
          Add Product
        </h2>

        <select
          value={selectedStore?.id ?? ""}
          onChange={(e) =>
            setSelectedStore(
              stores.find((store) => store.id === e.target.value) ??
                null
            )
          }
          className="w-full border rounded-xl p-3 mb-5"
        >
          <option value="">Select a store</option>

          {stores.map((store) => (
            <option key={store.id} value={store.id}>
              {store.name}
            </option>
          ))}
        </select>

        {selectedStore && (
          <ProductForm
            categories={selectedStore.categories.map(
              (category) => category.name
            )}
            onSubmit={handleCreateProduct}
          />
        )}
      </div>
    </div>
  );
}

export default StoreManagement;