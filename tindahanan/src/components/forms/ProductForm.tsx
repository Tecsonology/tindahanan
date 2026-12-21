
import { useState, type FormEvent } from "react";
import type { NewProduct, Sizes, ProductCategory } from "../../types";

interface ProductFormProps {
  categories: ProductCategory[];
  onSubmit: (product: NewProduct) => void;
  onCancel?: () => void;
}

function ProductForm({
  categories,
  onSubmit,
  onCancel,
}: ProductFormProps) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState(categories[0] ?? "");
  const [price, setPrice] = useState("");
  const [originalPrice, setOriginalPrice] = useState("");
  const [image, setImage] = useState("");
  const [stock, setStock] = useState("");
  const [status, setStatus] =
    useState<NewProduct["status"]>("available");

  const [sizes, setSizes] = useState<Sizes[]>([]);
  const [sizeName, setSizeName] = useState("");
  const [sizePrice, setSizePrice] = useState("");

  const [isBestSeller, setIsBestSeller] = useState(false);
  const [isPromo, setIsPromo] = useState(false);
  const [tags, setTags] = useState("");

  const addSize = () => {
    if (!sizeName.trim() || !sizePrice || Number(sizePrice) < 0) {
      return;
    }

    setSizes((previous) => [
      ...previous,
      {
        sizeName: sizeName.trim(),
        price: Number(sizePrice),
      },
    ]);

    setSizeName("");
    setSizePrice("");
  };

  const removeSize = (index: number) => {
    setSizes((previous) =>
      previous.filter((_, i) => i !== index)
    );
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!name.trim() || !category || price === "") return;

    const product: NewProduct = {
      name: name.trim(),
      description: description.trim() || undefined,
      category,
      price: Number(price),
      originalPrice:
        originalPrice !== "" ? Number(originalPrice) : undefined,
      image: image.trim() || undefined,
      status,
      stock: stock === "" ? null : Number(stock),
      isBestSeller,
      isPromo,
      tags: tags
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean),
    };

    onSubmit(product);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <h2 className="text-xl font-bold">Create Product</h2>
        <p className="text-sm text-stone-500 mt-1">
          Add a new product to your store catalog.
        </p>
      </div>

      {/* BASIC INFORMATION */}
      <section className="space-y-4">
        <h3 className="font-semibold text-sm">Basic Information</h3>

        <div>
          <label className="form-label">Product Name *</label>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Strawberry Fruit Soda"
            className="form-input"
          />
        </div>

        <div>
          <label className="form-label">Description</label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe your product..."
            className="form-input"
          />
        </div>

        <div>
          <label className="form-label">Category *</label>
          <select
            required
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="form-input"
          >
            <option value="" disabled>
              Select category
            </option>
            {categories.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="form-label">Product Image URL</label>
          <input
            type="url"
            value={image}
            onChange={(e) => setImage(e.target.value)}
            placeholder="https://example.com/product.jpg"
            className="form-input"
          />

          {image && (
            <img
              src={image}
              alt="Product preview"
              className="mt-3 w-28 h-28 rounded-xl object-cover border"
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
            />
          )}
        </div>
      </section>

      {/* PRICING */}
      <section className="space-y-4">
        <h3 className="font-semibold text-sm">Pricing</h3>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="form-label">Base Price (₱) *</label>
            <input
              required
              type="number"
              min="0"
              step="0.01"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="0.00"
              className="form-input"
            />
          </div>

          <div>
            <label className="form-label">Original Price (₱)</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={originalPrice}
              onChange={(e) => setOriginalPrice(e.target.value)}
              placeholder="Optional"
              className="form-input"
            />
          </div>
        </div>

        {/* SIZES */}
        <div className="border border-stone-200 rounded-xl p-4 space-y-3">
          <div>
            <h4 className="font-semibold text-sm">Product Sizes</h4>
            <p className="text-xs text-stone-500">
              Optional. Add different sizes and their prices.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <input
              value={sizeName}
              onChange={(e) => setSizeName(e.target.value)}
              placeholder="e.g. 12oz"
              className="form-input"
            />

            <input
              type="number"
              min="0"
              step="0.01"
              value={sizePrice}
              onChange={(e) => setSizePrice(e.target.value)}
              placeholder="Price"
              className="form-input"
            />
          </div>

          <button
            type="button"
            onClick={addSize}
            className="w-full rounded-lg bg-stone-900 text-white py-2 text-sm font-semibold"
          >
            + Add Size
          </button>

          {sizes.length > 0 && (
            <div className="space-y-2">
              {sizes.map((size, index) => (
                <div
                  key={`${size.sizeName}-${index}`}
                  className="flex items-center justify-between rounded-lg bg-stone-50 p-3"
                >
                  <div>
                    <p className="text-sm font-semibold">
                      {size.sizeName}
                    </p>
                    <p className="text-xs text-stone-500">
                      ₱{size.price}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeSize(index)}
                    className="text-rose-600 text-xs font-semibold"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* INVENTORY */}
      <section className="space-y-4">
        <h3 className="font-semibold text-sm">Inventory</h3>

        <div>
          <label className="form-label">Stock Quantity</label>
          <input
            type="number"
            min="0"
            value={stock}
            onChange={(e) => setStock(e.target.value)}
            placeholder="Leave blank for unlimited stock"
            className="form-input"
          />
          <p className="text-xs text-stone-400 mt-1">
            Leave blank if the product has unlimited stock.
          </p>
        </div>

        <div>
          <label className="form-label">Product Status</label>
          <select
            value={status}
            onChange={(e) =>
              setStatus(e.target.value as NewProduct["status"])
            }
            className="form-input"
          >
            <option value="available">Available</option>
            <option value="soldout">Sold Out</option>
            <option value="hidden">Hidden</option>
          </select>
        </div>
      </section>

      {/* PRODUCT LABELS */}
      <section className="space-y-3">
        <h3 className="font-semibold text-sm">Product Labels</h3>

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={isBestSeller}
            onChange={(e) => setIsBestSeller(e.target.checked)}
          />
          Mark as Best Seller
        </label>

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={isPromo}
            onChange={(e) => setIsPromo(e.target.checked)}
          />
          Mark as Promo
        </label>

        <div>
          <label className="form-label">Tags</label>
          <input
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            placeholder="e.g. refreshing, bestseller, drinks"
            className="form-input"
          />
          <p className="text-xs text-stone-400 mt-1">
            Separate tags using commas.
          </p>
        </div>
      </section>

      {/* ACTIONS */}
      <div className="flex gap-2 pt-3 border-t">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 rounded-xl border border-stone-200 py-3 text-sm font-semibold"
          >
            Cancel
          </button>
        )}

        <button
          type="submit"
          className="flex-1 rounded-xl bg-stone-900 text-white py-3 text-sm font-semibold"
        >
          Create Product
        </button>
      </div>
    </form>
  );
}

export default ProductForm;
