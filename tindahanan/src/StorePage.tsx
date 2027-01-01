import React, {
  useState,
  useMemo,
  useEffect,
  useCallback,
  useDeferredValue,
} from "react";
import { useParams } from "react-router";
import { getStoreBySlug } from "./helper/GetStoreBySlug";
import { supabase } from "./lib/supabase";
import StoreHero from "./StoreHero";
import ReportModal from "./components/reports/ReportModal";
import { InfoIcon } from "lucide-react";

import type {
  Store,
  Product,
  CartItem,
  DeliveryMethod,
  StorePayment,
  Sizes,
  StoreIndustry,
} from "./types";

type ThemeTokens = {
  root: string;
  bgWash: string;
  bgVignette: string;
  coverOpacity: string;
  header: string;
  subBar: string;
  infoModal: string;
  title: string;
  muted: string;
  subtle: string;
  pillIdle: string;
  glassBtn: string;
  input: string;
  card: string;
  cardMedia: string;
  divider: string;
  modal: string;
  modalFooter: string;
  optionIdle: string;
  surfaceSoft: string;
  reportStoreBtn: string;
  reportProductBtn: string;
};

type CategoryBarItem = {
  name: string;
  icon?: string;
  image?: string;
  count: number;
};

type IndustryOptionLabels = {
  singular: string;
  plural: string;
};

const LIGHT_TEMPLATES = new Set([
  "boutique",
  "beauty",
  "market",
  "living",
]);

const INDUSTRY_OPTION_LABELS: Record<StoreIndustry, IndustryOptionLabels> = {
  food_beverage: { singular: "Variant", plural: "Variants" },
  fashion_apparel: { singular: "Size", plural: "Sizes" },
  beauty_personal_care: { singular: "Variant", plural: "Variants" },
  health_wellness: { singular: "Pack option", plural: "Pack options" },
  electronics_gadgets: { singular: "Option", plural: "Options" },
  home_living: { singular: "Option", plural: "Options" },
  grocery_convenience: { singular: "Pack size", plural: "Pack sizes" },
  retail_general: { singular: "Option", plural: "Options" },
  arts_crafts_gifts: { singular: "Option", plural: "Options" },
  services: { singular: "Package", plural: "Packages" },
  other: { singular: "Option", plural: "Options" },
};

const getIndustryOptionLabels = (industry?: StoreIndustry) =>
  INDUSTRY_OPTION_LABELS[industry ?? "other"] ?? INDUSTRY_OPTION_LABELS.other;

type ProductCardProps = {
  product: Product;
  qty: number;
  isStoreClosed: boolean;
  brandColor: string;
  secondaryColor: string;
  theme: ThemeTokens;
  optionLabel: string;
  optionLabelPlural: string;
  onOpenProduct: (product: Product) => void;
  onReportProduct: (product: Product) => void;
};

const ProductCard = React.memo(function ProductCard({
  product,
  qty,
  isStoreClosed,
  brandColor,
  secondaryColor,
  theme: t,
  optionLabelPlural,
  onOpenProduct,
  onReportProduct,
}: ProductCardProps) {
  const isSoldOut = product.status === "soldout" || product.stock === 0;
  const hasSizes = Boolean(product.size?.length);
  const isDisabled = isSoldOut || isStoreClosed;

  const priceLabel = useMemo(() => {
    if (!hasSizes || !product.size) return null;
    const prices = product.size.map((s) => s.price);
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    return min === max ? `₱${min}` : `₱${min} – ₱${max}`;
  }, [hasSizes, product.size]);

  return (
    <div
      onClick={() => onOpenProduct(product)}
      className={`store-template-product-card group flex h-full flex-col overflow-hidden rounded-2xl border p-2.5 shadow-lg backdrop-blur-xl transition duration-200 sm:p-3.5 ${t.card} ${
        isDisabled
          ? "opacity-60"
          : "cursor-pointer hover:-translate-y-0.5 hover:shadow-2xl active:scale-[0.99]"
      }`}
    >
      <div
        className={`relative aspect-square w-full shrink-0 overflow-hidden rounded-xl border sm:aspect-[4/3] ${t.cardMedia}`}
      >
        {product.image ? (
          <img
            src={product.image}
            alt={product.name}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <div
            className={`flex h-full w-full items-center justify-center text-2xl sm:text-3xl ${t.subtle}`}
          >
            🛍️
          </div>
        )}

        <div className="absolute left-1.5 top-1.5 flex flex-col gap-1">
          {product.isBestSeller && !isSoldOut && (
            <span
              style={{ backgroundColor: secondaryColor }}
              className="rounded px-1.5 py-0.5 text-[8px] font-extrabold text-white shadow-sm sm:text-[9px]"
            >
              BEST SELLER
            </span>
          )}

          {product.isPromo && !isSoldOut && (
            <span className="rounded bg-rose-600 px-1.5 py-0.5 text-[8px] font-extrabold text-white shadow-sm sm:text-[9px]">
              PROMO
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onReportProduct(product);
          }}
          aria-label={`Report ${product.name}`}
          title={`Report ${product.name}`}
          className="absolute right-2 top-2 z-10 flex h-7 w-7 items-center justify-center rounded-full border border-white/25 bg-stone-950/65 text-white shadow-lg backdrop-blur-md transition hover:border-rose-400/60 hover:bg-rose-600 hover:text-white active:scale-90"
        >
          <span className="text-sm" aria-hidden="true">
            ⚑
          </span>
        </button>

        {isSoldOut && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/70 backdrop-blur-[2px]">
            <span className="rounded border border-white/20 bg-black/80 px-2 py-0.5 text-[10px] font-bold uppercase text-white sm:text-[11px]">
              Sold Out
            </span>
          </div>
        )}
      </div>

      <div className="mt-2.5 flex min-w-0 flex-1 flex-col justify-between sm:mt-3">
        <div>
          <h3
            className={`font-display line-clamp-2 text-xs font-bold leading-snug tracking-tight sm:line-clamp-1 sm:text-sm md:text-base ${t.title}`}
          >
            {product.name}
          </h3>

          {product.description && (
            <p
              className={`mt-1 line-clamp-2 text-[10px] leading-relaxed sm:text-xs ${t.muted}`}
            >
              {product.description}
            </p>
          )}

          {hasSizes && (
            <p
              className={`mt-1 text-[9px] font-medium sm:text-[10px] ${t.subtle}`}
            >
              {product.size?.length} {optionLabelPlural.toLowerCase()} available
            </p>
          )}
        </div>

        <div className="mt-2.5 flex flex-col gap-2 sm:mt-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0">
              {hasSizes ? (
                <span
                  className={`font-display tabular-nums block truncate text-xs font-extrabold tracking-tight sm:text-sm md:text-base ${t.title}`}
                >
                  {priceLabel}
                </span>
              ) : (
                <div className="flex flex-wrap items-baseline gap-x-1.5">
                  <span
                    className={`font-display tabular-nums text-sm font-extrabold tracking-tight sm:text-base ${t.title}`}
                  >
                    ₱{product.price}
                  </span>

                  {product.originalPrice &&
                    product.originalPrice > product.price && (
                      <span
                        className={`tabular-nums text-[10px] line-through sm:text-xs ${t.subtle}`}
                      >
                        ₱{product.originalPrice}
                      </span>
                    )}
                </div>
              )}

              {qty > 0 && (
                <p className="text-[10px] font-bold" style={{ color: brandColor }}>
                  {qty} in cart
                </p>
              )}
            </div>

            {!isDisabled && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenProduct(product);
                }}
                style={{ backgroundColor: brandColor }}
                className="w-full shrink-0 rounded-xl border border-white/20 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-white shadow-md transition hover:brightness-110 active:scale-95 sm:w-auto sm:px-3.5 sm:py-2"
              >
                {hasSizes ? "Choose" : "+ Add"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
});

function StorePage() {
  const [hasEnteredMenu, setHasEnteredMenu] = useState(false);
  const [isDarkTheme, setIsDarkTheme] = useState(true);
  const { slug } = useParams<{ slug: string }>();
  const [store, setStore] = useState<Store | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [activeCategory, setActiveCategory] = useState("All");
  const [isCategoriesExpanded, setIsCategoriesExpanded] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [cart, setCart] = useState<CartItem[]>([]);

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isInfoOpen, setIsInfoOpen] = useState(false);

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedSize, setSelectedSize] = useState<Sizes | null>(null);
  const [selectedQuantity, setSelectedQuantity] = useState(1);

  const [checkoutStep, setCheckoutStep] = useState(1);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [deliveryMethod, setDeliveryMethod] =
    useState<DeliveryMethod>("pickup");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [paymentMethod, setPaymentMethod] =
    useState<StorePayment["method"]>("gcash");
  const [orderNote, setOrderNote] = useState("");
  const [sendError, setSendError] = useState("");
  const [orderConfirmation, setOrderConfirmation] = useState<{
    orderNumber: number | string;
    trackingUrl: string;
    trackingToken?: string;
    paymentError?: string;
  } | null>(null);
  const [copiedTrackingLink, setCopiedTrackingLink] = useState(false);

  const [isReportOpen, setIsReportOpen] = useState(false);
  const [reportTarget, setReportTarget] = useState<{
    type: "store" | "product";
    productId?: string;
    name: string;
  } | null>(null);

  const openStoreReport = useCallback(() => {
    setIsInfoOpen(false);
    setReportTarget({
      type: "store",
      name: store?.name || "this store",
    });
    setIsReportOpen(true);
  }, [store?.name]);

  const openProductReport = useCallback((product: Product) => {
    setReportTarget({
      type: "product",
      productId: product.id,
      name: product.name,
    });
    setIsReportOpen(true);
  }, []);

  useEffect(() => {
    if (!isInfoOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsInfoOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isInfoOpen]);

  useEffect(() => {
    let isMounted = true;

    const loadStore = async () => {
      if (!slug) {
        setStore(null);
        setLoading(false);
        return;
      }

      setLoading(true);
      setHasEnteredMenu(false);
      setIsCategoriesExpanded(false);
      setLoadError("");

      try {
        const result = await getStoreBySlug(slug);

        if (isMounted) {
          setStore(result ?? null);
          if (result) {
            const tpl = result.storefrontTemplate ?? "bistro";
            setIsDarkTheme(!LIGHT_TEMPLATES.has(tpl));
          }
        }
      } catch (error) {
        console.error("Failed to load store:", error);

        if (isMounted) {
          setStore(null);
          setLoadError("Unable to load this store. Please try again.");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    void loadStore();

    return () => {
      isMounted = false;
    };
  }, [slug]);

  useEffect(() => {
    if (!store) return;

    setDeliveryMethod(store.deliveryMethods[0] ?? "pickup");
    setPaymentMethod(store.payments[0]?.method ?? "gcash");
  }, [store?.id, store?.deliveryMethods, store?.payments]);

  const optionLabels = getIndustryOptionLabels(store?.industry);
  const template = store?.storefrontTemplate ?? "bistro";
  const brandColor = store?.color || "#0d4d2e";
  const secondaryColor = store?.secondaryColor || "#d97706";
  const isStoreClosed = store?.status !== "active";

  const getProductPrice = useCallback(
    (product: Product, size?: Sizes | null) => size?.price ?? product.price,
    []
  );

  const getCartKey = useCallback(
    (productId: string, size?: Sizes | null) =>
      `${productId}::${size?.sizeName ?? "default"}`,
    []
  );

  const cartQtyByProductId = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of cart) {
      map.set(
        item.product.id,
        (map.get(item.product.id) ?? 0) + item.quantity
      );
    }
    return map;
  }, [cart]);

  const getProductQuantity = useCallback(
    (productId: string) => cartQtyByProductId.get(productId) ?? 0,
    [cartQtyByProductId]
  );

  const getAvailableStock = useCallback(
    (product: Product) => {
      if (product.stock === undefined || product.stock === null) {
        return Infinity;
      }

      return Math.max(0, product.stock - getProductQuantity(product.id));
    },
    [getProductQuantity]
  );

  const categories = useMemo<CategoryBarItem[]>(() => {
    if (!store) return [];

    const visibleProducts = store.products.filter(
      (product) => product.status !== "hidden"
    );

    const countByCategory = new Map<string, number>();
    for (const product of visibleProducts) {
      countByCategory.set(
        product.category,
        (countByCategory.get(product.category) ?? 0) + 1
      );
    }

    if (store.categories?.length) {
      return store.categories
        .filter((category) => category.isActive !== false)
        .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99))
        .map((category) => {
          const catRecord = category as typeof category & {
            image?: string;
            imageUrl?: string;
          };

          return {
            name: category.name,
            icon: category.icon,
            image: catRecord.image ?? catRecord.imageUrl,
            count: countByCategory.get(category.name) ?? 0,
          };
        });
    }

    const uniqueNames = Array.from(
      new Set(visibleProducts.map((product) => product.category))
    );

    return uniqueNames.map((name) => ({
      name,
      icon: undefined,
      image: undefined,
      count: countByCategory.get(name) ?? 0,
    }));
  }, [store]);

  const filteredProducts = useMemo(() => {
    if (!store) return [];

    const query = deferredSearchQuery.trim().toLowerCase();

    return store.products
      .filter((product) => product.status !== "hidden")
      .filter((product) =>
        activeCategory === "All" ? true : product.category === activeCategory
      )
      .filter((product) => {
        if (!query) return true;

        return (
          product.name.toLowerCase().includes(query) ||
          product.description?.toLowerCase().includes(query)
        );
      })
      .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));
  }, [store, activeCategory, deferredSearchQuery]);

  const activePromos = useMemo(
    () => store?.promos?.filter((promo) => promo.isActive) ?? [],
    [store]
  );

  const addToCart = useCallback(
    (product: Product, quantity = 1, size?: Sizes | null) => {
      if (
        !store ||
        store.status !== "active" ||
        product.status !== "available" ||
        quantity < 1
      ) {
        return;
      }

      const availableStock = getAvailableStock(product);

      if (quantity > availableStock) {
        setSendError(`Only ${availableStock} more ${product.name} available.`);
        return;
      }

      const key = getCartKey(product.id, size);

      setCart((previous) => {
        const existing = previous.find(
          (item) => getCartKey(item.product.id, item.size) === key
        );

        if (existing) {
          return previous.map((item) =>
            getCartKey(item.product.id, item.size) === key
              ? { ...item, quantity: item.quantity + quantity }
              : item
          );
        }

        return [
          ...previous,
          {
            product,
            quantity,
            ...(size ? { size } : {}),
          },
        ];
      });

      setSendError("");
    },
    [store, getAvailableStock, getCartKey]
  );

  const updateQuantity = useCallback(
    (productId: string, size: Sizes | null | undefined, delta: number) => {
      const key = getCartKey(productId, size);

      setCart((previous) =>
        previous
          .map((item) => {
            if (getCartKey(item.product.id, item.size) !== key) {
              return item;
            }

            const nextQuantity = item.quantity + delta;
            if (nextQuantity <= 0) return null;

            return {
              ...item,
              quantity: nextQuantity,
            };
          })
          .filter((item): item is CartItem => item !== null)
      );
    },
    [getCartKey]
  );

  const updateItemNote = useCallback(
    (productId: string, size: Sizes | null | undefined, note: string) => {
      const key = getCartKey(productId, size);

      setCart((previous) =>
        previous.map((item) =>
          getCartKey(item.product.id, item.size) === key
            ? { ...item, note }
            : item
        )
      );
    },
    [getCartKey]
  );

  const totalItems = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const subtotal = useMemo(
    () =>
      cart.reduce(
        (sum, item) =>
          sum + getProductPrice(item.product, item.size) * item.quantity,
        0
      ),
    [cart, getProductPrice]
  );

  const deliveryFee =
    deliveryMethod === "pickup" ? 0 : store?.deliveryFee ?? 0;

  const grandTotal = subtotal + deliveryFee;

  const openProductModal = useCallback(
    (product: Product) => {
      if (
        product.status !== "available" ||
        isStoreClosed ||
        getAvailableStock(product) <= 0
      ) {
        return;
      }

      setSelectedProduct(product);
      setSelectedSize(product.size?.[0] ?? null);
      setSelectedQuantity(1);
    },
    [isStoreClosed, getAvailableStock]
  );

  const closeProductModal = () => {
    setSelectedProduct(null);
    setSelectedSize(null);
    setSelectedQuantity(1);
  };

  const handleAddSelectedProduct = () => {
    if (!selectedProduct) return;

    addToCart(selectedProduct, selectedQuantity, selectedSize);
    closeProductModal();
  };

  const openCheckout = () => {
    setCheckoutStep(1);
    setSendError("");
    setIsCartOpen(true);
  };

  const closeCheckout = () => {
    setIsCartOpen(false);
    setCheckoutStep(1);
    setSendError("");
  };

  const nextCheckoutStep = () => {
    setSendError("");

    if (checkoutStep === 1 && cart.length === 0) {
      setSendError("Please add at least one item.");
      return;
    }

    if (checkoutStep === 2 && !customerName.trim()) {
      setSendError("Please enter your name.");
      return;
    }

    if (
      checkoutStep === 3 &&
      deliveryMethod !== "pickup" &&
      !deliveryAddress.trim()
    ) {
      setSendError("Please enter your complete delivery address.");
      return;
    }

    setCheckoutStep((previous) => Math.min(previous + 1, 5));
  };

  const previousCheckoutStep = () => {
    setSendError("");
    setCheckoutStep((previous) => Math.max(previous - 1, 1));
  };

  const startPayMongoCheckout = async (trackingToken: string) => {
    const { data, error } = await supabase.functions.invoke(
      "create-paymongo-checkout",
      {
        body: {
          tracking_token: trackingToken,
        },
      }
    );

    if (error) {
      let errorMessage = error.message;

      try {
        const response = await error.context.json();
        console.error("PayMongo checkout response:", response);

        errorMessage = response.error || response.message || errorMessage;
      } catch {
        console.error("Could not read Edge Function error response.");
      }

      throw new Error(errorMessage);
    }

    if (!data?.checkout_url) {
      throw new Error(
        data?.error || "PayMongo did not return a checkout URL."
      );
    }

    window.location.assign(data.checkout_url);
  };

  const handleSendOrder = async () => {
    if (!store || cart.length === 0 || isSubmitting) return;

    if (!customerName.trim()) {
      setSendError("Please enter your name.");
      setCheckoutStep(2);
      return;
    }

    if (deliveryMethod !== "pickup" && !deliveryAddress.trim()) {
      setSendError("Please enter your complete delivery address.");
      setCheckoutStep(3);
      return;
    }

    if (!store.deliveryMethods.includes(deliveryMethod)) {
      setSendError("Please select a valid delivery method.");
      setCheckoutStep(3);
      return;
    }

    if (!store.payments.some((payment) => payment.method === paymentMethod)) {
      setSendError("Please select a valid payment method.");
      setCheckoutStep(4);
      return;
    }

    const hasInvalidStock = cart.some((item) => {
      if (item.product.stock === undefined || item.product.stock === null) {
        return false;
      }

      return getProductQuantity(item.product.id) > item.product.stock;
    });

    if (hasInvalidStock) {
      setSendError("Some items exceed the available stock.");
      setCheckoutStep(1);
      return;
    }

    setIsSubmitting(true);
    setSendError("");

    try {
      const { data, error } = await supabase.rpc(
        "create_store_order_with_tracking",
        {
          p_store_id: store.id,
          p_customer_name: customerName.trim(),
          p_customer_phone: customerPhone.trim() || null,
          p_delivery_method: deliveryMethod,
          p_delivery_address:
            deliveryMethod === "pickup" ? null : deliveryAddress.trim(),
          p_payment_method: paymentMethod,
          p_subtotal: subtotal,
          p_delivery_fee: deliveryFee,
          p_total: grandTotal,
          p_notes: orderNote.trim() || null,
          p_items: cart.map((item) => {
            const unitPrice = item.size?.price ?? item.product.price;

            return {
              product_id: item.product.id,
              product_name: item.product.name,
              size_name: item.size?.sizeName ?? null,
              quantity: item.quantity,
              unit_price: unitPrice,
              subtotal: unitPrice * item.quantity,
              item_note: item.note?.trim() || null,
            };
          }),
        }
      );

      if (error) {
        throw error;
      }

      const savedOrder = Array.isArray(data) ? data[0] : data;

      if (
        !savedOrder?.id ||
        savedOrder.order_number == null ||
        typeof savedOrder.tracking_token !== "string" ||
        !savedOrder.tracking_token
      ) {
        throw new Error(
          "The order was saved, but its tracking link could not be created. Please contact the store."
        );
      }

      const trackingUrl = `${window.location.origin}/track/${encodeURIComponent(
        savedOrder.tracking_token
      )}`;

      setCart([]);
      setIsCartOpen(false);
      setCheckoutStep(1);
      setSendError("");
      setCopiedTrackingLink(false);

      if (paymentMethod.toLowerCase() === "gcash") {
        try {
          await startPayMongoCheckout(savedOrder.tracking_token);
          return;
        } catch (paymentError) {
          console.error(
            "Failed to initialize PayMongo checkout:",
            paymentError
          );

          setOrderConfirmation({
            orderNumber: savedOrder.order_number,
            trackingUrl,
            trackingToken: savedOrder.tracking_token,
            paymentError:
              paymentError instanceof Error
                ? paymentError.message
                : "Unable to start GCash payment.",
          });

          return;
        }
      }

      setOrderConfirmation({
        orderNumber: savedOrder.order_number,
        trackingUrl,
      });
    } catch (error) {
      console.error("Order submission error:", error);

      setSendError(
        error instanceof Error
          ? error.message
          : "Something went wrong while saving your order. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRetryPayMongo = async () => {
    if (!orderConfirmation?.trackingToken || isSubmitting) return;

    setIsSubmitting(true);

    try {
      await startPayMongoCheckout(orderConfirmation.trackingToken);
    } catch (error) {
      console.error("PayMongo retry error:", error);

      setOrderConfirmation((previous) =>
        previous
          ? {
              ...previous,
              paymentError:
                error instanceof Error
                  ? error.message
                  : "Unable to restart GCash payment.",
            }
          : previous
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const t: ThemeTokens = useMemo(
    () =>
      isDarkTheme
        ? {
            root: "bg-stone-950 text-stone-50 selection:bg-white/20 selection:text-white",
            bgWash: "bg-stone-950/75",
            bgVignette:
              "bg-gradient-to-b from-stone-950/85 via-stone-950/55 to-stone-950",
            coverOpacity: "opacity-25",
            header: "border-white/15 bg-stone-950/85",
            subBar: "border-white/10 bg-stone-950/75",
            infoModal: "border-white/15 bg-stone-950/95 text-stone-100",
            title: "text-white",
            muted: "text-stone-300",
            subtle: "text-stone-400",
            pillIdle:
              "border-white/15 bg-white/[0.08] text-stone-100 hover:bg-white/15 hover:text-white",
            glassBtn:
              "border-white/20 bg-white/10 text-stone-100 hover:bg-white/20 hover:text-white",
            input:
              "border-white/20 bg-stone-900/90 text-white placeholder:text-stone-400 focus:border-white/40 focus:bg-stone-900 focus:ring-white/15",
            card: "border-white/15 bg-stone-900/70 hover:border-white/30 hover:bg-stone-900/85 hover:shadow-black/50",
            cardMedia: "border-white/15 bg-black/40",
            divider: "border-white/15",
            modal: "border-white/15 bg-stone-950/95 text-stone-50",
            modalFooter: "border-white/15 bg-stone-900/95",
            optionIdle:
              "border-white/15 bg-white/[0.06] text-stone-100 hover:bg-white/15",
            surfaceSoft: "border-white/15 bg-white/[0.06]",
            reportStoreBtn:
              "border-white/15 bg-white/[0.06] text-stone-200 hover:border-rose-400/50 hover:bg-rose-500/20 hover:text-rose-200",
            reportProductBtn:
              "text-stone-300 hover:bg-rose-500/20 hover:text-rose-200",
          }
        : {
            root: "bg-[#faf9f6] text-stone-900 selection:bg-stone-900 selection:text-white",
            bgWash: "bg-[#faf9f6]/80",
            bgVignette:
              "bg-gradient-to-b from-stone-950/15 via-transparent to-[#faf9f6]",
            coverOpacity: "opacity-15",
            header: "border-stone-200/80 bg-white/90",
            subBar: "border-stone-200/70 bg-stone-50/90",
            infoModal: "border-stone-200 bg-white/98 text-stone-800",
            title: "text-stone-900",
            muted: "text-stone-600",
            subtle: "text-stone-500",
            pillIdle:
              "border-stone-200 bg-white/90 text-stone-700 hover:bg-stone-100 hover:text-stone-950",
            glassBtn:
              "border-stone-200 bg-white/90 text-stone-800 hover:bg-stone-100 hover:text-stone-950",
            input:
              "border-stone-300 bg-white text-stone-900 placeholder:text-stone-400 focus:border-stone-500 focus:bg-white focus:ring-stone-900/10",
            card: "border-stone-200/90 bg-white/92 hover:border-stone-300 hover:bg-white hover:shadow-stone-900/10",
            cardMedia: "border-stone-200 bg-stone-100",
            divider: "border-stone-200",
            modal: "border-stone-200 bg-white/98 text-stone-900",
            modalFooter: "border-stone-200 bg-stone-50/95",
            optionIdle:
              "border-stone-200 bg-white text-stone-800 hover:bg-stone-100",
            surfaceSoft: "border-stone-200 bg-stone-50",
            reportStoreBtn:
              "border-stone-200 bg-stone-50 text-stone-700 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700",
            reportProductBtn:
              "text-stone-600 hover:bg-rose-50 hover:text-rose-700",
          },
    [isDarkTheme]
  );

  if (loading) {
    return (
      <div className="font-sans flex min-h-[100svh] items-center justify-center bg-stone-950 text-white">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-white/15 border-t-white" />
          <p className="mt-4 text-xs uppercase tracking-[0.25em] text-stone-300">
            Loading store...
          </p>
        </div>
      </div>
    );
  }

  if (store && store.status === "suspended") {
    return (
      <div className="font-sans flex min-h-screen items-center justify-center bg-stone-50 p-5">
        <div className="max-w-md text-center">
          <h1 className="font-display text-2xl font-bold text-stone-900">
            Store Temporarily Unavailable
          </h1>
          <p className="mt-2 text-stone-600">
            This store is currently unavailable. Please check again later.
          </p>
        </div>
      </div>
    );
  }

  if (!store) {
    return (
      <div className="font-sans flex min-h-[100svh] flex-col items-center justify-center bg-stone-950 p-6 text-center text-white">
        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-3xl backdrop-blur-md">
          🏪
        </div>

        <h1 className="font-display text-xl font-bold">
          {loadError ? "Something went wrong" : "Store not found"}
        </h1>

        <p className="mt-2 max-w-xs text-sm text-stone-300">
          {loadError ||
            "Check the link you entered. This MineYu store might have moved or doesn't exist yet."}
        </p>
      </div>
    );
  }

  if (!hasEnteredMenu) {
    return (
      <div className={`store-template-${template}`}>
        <StoreHero
          store={store}
          onViewMenu={() => {
            setHasEnteredMenu(true);
            window.scrollTo({ top: 0, behavior: "auto" });
          }}
        />
      </div>
    );
  }

  const visibleProductCount = store.products.filter(
    (p) => p.status !== "hidden"
  ).length;

  return (
    <div
      className={`store-template-${template} font-sans relative min-h-[100svh] overflow-x-clip pb-28 transition-colors duration-200 ${t.root}`}
    >
      <style>{`
        .store-template-bistro,.store-template-boutique,.store-template-beauty,
        .store-template-tech,.store-template-market,.store-template-living {
          --store-brand:${brandColor}; --store-accent:${secondaryColor};
          min-height:100svh;
        }
        .store-template-bistro { --template-radius:1.25rem; background:#11130f; color:#f8f7f2; }
        .store-template-boutique { background:#f7f3ed !important; color:#28231f !important; }
        .store-template-beauty { background:#fff7fa !important; color:#482f3d !important; }
        .store-template-tech { background:#080e19 !important; color:#f4f7ff !important; }
        .store-template-market { background:#f1f7ed !important; color:#183a25 !important; }
        .store-template-living { background:#f2ede5 !important; color:#3c332a !important; }

        /* Template-aligned modal & dialog surfaces */
        .store-template-bistro .store-modal-surface { background:#181b15!important; border-color:rgba(255,255,255,.16)!important; color:#f8f7f2!important; }
        .store-template-bistro .store-modal-footer { background:#121410!important; border-color:rgba(255,255,255,.14)!important; }
        .store-template-bistro .store-modal-soft { background:rgba(255,255,255,.06)!important; border-color:rgba(255,255,255,.14)!important; }

        .store-template-boutique .store-modal-surface { background:#fbf8f3!important; border-color:#dfd6c9!important; color:#28231f!important; }
        .store-template-boutique .store-modal-footer { background:#f2ece2!important; border-color:#dfd6c9!important; }
        .store-template-boutique .store-modal-soft { background:#f4eee5!important; border-color:#e2d9cc!important; }

        .store-template-beauty .store-modal-surface { background:#fffafd!important; border-color:#edd5e1!important; color:#3d2433!important; }
        .store-template-beauty .store-modal-footer { background:#fdf1f7!important; border-color:#edd5e1!important; }
        .store-template-beauty .store-modal-soft { background:#fdf2f8!important; border-color:#f0dbe6!important; }

        .store-template-tech .store-modal-surface { background:#0d1626!important; border-color:#2a3d59!important; color:#f4f7ff!important; }
        .store-template-tech .store-modal-footer { background:#09101c!important; border-color:#26364d!important; }
        .store-template-tech .store-modal-soft { background:#132036!important; border-color:#293c56!important; }

        .store-template-market .store-modal-surface { background:#fbfdf8!important; border-color:#d4e4ca!important; color:#183a25!important; }
        .store-template-market .store-modal-footer { background:#eff6ea!important; border-color:#d4e4ca!important; }
        .store-template-market .store-modal-soft { background:#f2f8ee!important; border-color:#d8e7cf!important; }

        .store-template-living .store-modal-surface { background:#f8f4ed!important; border-color:#ddd2c2!important; color:#3c332a!important; }
        .store-template-living .store-modal-footer { background:#efe8dc!important; border-color:#ddd2c2!important; }
        .store-template-living .store-modal-soft { background:#f2ebe0!important; border-color:#e0d5c6!important; }

        .store-template-boutique .store-modal-surface input,
        .store-template-boutique .store-modal-surface textarea,
        .store-template-beauty .store-modal-surface input,
        .store-template-beauty .store-modal-surface textarea,
        .store-template-market .store-modal-surface input,
        .store-template-market .store-modal-surface textarea,
        .store-template-living .store-modal-surface input,
        .store-template-living .store-modal-surface textarea {
          background:#ffffff!important; color:#1f1b17!important; border-color:#cfc4b6!important;
        }

        .store-template-bistro .store-modal-surface input,
        .store-template-bistro .store-modal-surface textarea,
        .store-template-tech .store-modal-surface input,
        .store-template-tech .store-modal-surface textarea {
          background:rgba(255,255,255,.08)!important; color:#ffffff!important; border-color:rgba(255,255,255,.2)!important;
        }

        /* Header / navigation */
        .store-template-bistro .store-template-header { background:rgba(17,19,15,.94)!important; border-color:rgba(255,255,255,.12)!important; }
        .store-template-boutique .store-template-header { background:#fbf8f3!important; border-color:#e5ddd2!important; }
        .store-template-beauty .store-template-header { background:rgba(255,249,252,.96)!important; border-color:#f0dce6!important; }
        .store-template-tech .store-template-header { background:#0b1423!important; border-color:#26364d!important; }
        .store-template-market .store-template-header { background:#fbfdf8!important; border-color:#dce8d5!important; }
        .store-template-living .store-template-header { background:#f8f4ed!important; border-color:#e2d8ca!important; }

        .store-template-boutique .store-template-header,
        .store-template-beauty .store-template-header,
        .store-template-market .store-template-header,
        .store-template-living .store-template-header { color:#29251f!important; }
        .store-template-boutique .store-template-header h1,
        .store-template-boutique .store-template-header p,
        .store-template-beauty .store-template-header h1,
        .store-template-beauty .store-template-header p,
        .store-template-market .store-template-header h1,
        .store-template-market .store-template-header p,
        .store-template-living .store-template-header h1,
        .store-template-living .store-template-header p { color:#29251f!important; }
        .store-template-boutique .store-template-header button,
        .store-template-beauty .store-template-header button,
        .store-template-market .store-template-header button,
        .store-template-living .store-template-header button { color:#3f372f; }
        .store-template-boutique .store-template-category-nav,
        .store-template-beauty .store-template-category-nav,
        .store-template-market .store-template-category-nav,
        .store-template-living .store-template-category-nav { color:#39332d!important; }
        .store-template-boutique .store-template-category-nav button:not([style]),
        .store-template-beauty .store-template-category-nav button:not([style]),
        .store-template-market .store-template-category-nav button:not([style]),
        .store-template-living .store-template-category-nav button:not([style]) { color:#4a4138!important; }
        .store-template-boutique .store-template-product-card,
        .store-template-beauty .store-template-product-card,
        .store-template-market .store-template-product-card,
        .store-template-living .store-template-product-card { color:#29251f!important; }
        .store-template-boutique .store-template-product-card h3,
        .store-template-boutique .store-template-product-card .font-display,
        .store-template-beauty .store-template-product-card h3,
        .store-template-beauty .store-template-product-card .font-display,
        .store-template-market .store-template-product-card h3,
        .store-template-market .store-template-product-card .font-display,
        .store-template-living .store-template-product-card h3,
        .store-template-living .store-template-product-card .font-display { color:#29251f!important; }
        .store-template-boutique .store-template-product-card p,
        .store-template-beauty .store-template-product-card p,
        .store-template-market .store-template-product-card p,
        .store-template-living .store-template-product-card p { color:#63594f!important; }
        .store-template-boutique .store-template-product-card .line-through,
        .store-template-beauty .store-template-product-card .line-through,
        .store-template-market .store-template-product-card .line-through,
        .store-template-living .store-template-product-card .line-through { color:#85796d!important; }
        .store-template-boutique .store-template-product-card button,
        .store-template-beauty .store-template-product-card button,
        .store-template-market .store-template-product-card button,
        .store-template-living .store-template-product-card button { color:#fff!important; }
        .store-template-boutique .store-template-catalog,
        .store-template-beauty .store-template-catalog,
        .store-template-market .store-template-catalog,
        .store-template-living .store-template-catalog { color:#29251f; }
        .store-template-boutique .store-template-catalog-heading h2,
        .store-template-beauty .store-template-catalog-heading h2,
        .store-template-market .store-template-catalog-heading h2,
        .store-template-living .store-template-catalog-heading h2 { color:#29251f!important; }
        .store-template-boutique .store-template-catalog-heading p,
        .store-template-beauty .store-template-catalog-heading p,
        .store-template-market .store-template-catalog-heading p,
        .store-template-living .store-template-catalog-heading p { color:#63594f!important; }
        .store-template-boutique .store-template-header h1,
        .store-template-living .store-template-header h1 { font-family:Georgia,serif; letter-spacing:-.035em; }
        .store-template-boutique .store-template-category-nav { background:#f7f3ed!important; border-color:#e5ddd2!important; }
        .store-template-boutique .store-template-category-nav button { border-radius:0!important; text-transform:uppercase; letter-spacing:.12em; font-size:9px!important; }
        .store-template-beauty .store-template-category-nav { background:#fff7fa!important; border-color:#f0dce6!important; }
        .store-template-beauty .store-template-category-nav button { border-radius:999px!important; }
        .store-template-tech .store-template-category-nav { background:#0b1423!important; border-color:#26364d!important; }
        .store-template-tech .store-template-category-nav button { border-radius:7px!important; text-transform:uppercase; letter-spacing:.08em; }
        .store-template-market .store-template-category-nav { background:#f8fcf5!important; border-color:#dce8d5!important; }
        .store-template-market .store-template-category-nav button { border-radius:10px!important; }
        .store-template-living .store-template-category-nav { background:#f2ede5!important; border-color:#e2d8ca!important; }
        .store-template-living .store-template-category-nav button { border-radius:2px!important; letter-spacing:.05em; }

        /* Hero compositions */
        .store-template-hero { position:relative; isolation:isolate; }
        .store-template-bistro .store-template-hero { min-height:350px; border-radius:30px; overflow:hidden; background:#26271f; box-shadow:0 25px 70px rgba(0,0,0,.25); }
        .store-template-bistro .store-template-hero:after { content:""; position:absolute; inset:0; z-index:0; pointer-events:none; background:linear-gradient(90deg,rgba(0,0,0,.78),rgba(0,0,0,.28) 65%,rgba(0,0,0,.05)); }
        .store-template-bistro .store-template-hero > * { z-index:1; }
        .store-template-boutique .store-template-hero { display:grid; grid-template-columns:1fr 1fr; min-height:440px; background:#e9e1d6; color:#28231e; border-radius:2px; overflow:hidden; }
        .store-template-boutique .store-template-hero-copy { padding:clamp(30px,6vw,82px); display:flex; flex-direction:column; justify-content:center; align-items:flex-start; }
        .store-template-boutique .store-template-hero-title { font-family:Georgia,serif; font-weight:500; letter-spacing:-.06em; line-height:.92; font-size:clamp(2.8rem,6vw,5.7rem); }
        .store-template-boutique .store-template-hero-media { min-height:380px; }
        .store-template-beauty .store-template-hero { text-align:center; border-radius:38px; background:linear-gradient(145deg,#f8e5ed,#fff8fb 58%,#f5e5eb); padding:clamp(42px,7vw,78px) 24px 52px; overflow:hidden; }
        .store-template-beauty .store-template-hero:before { content:""; position:absolute; width:380px;height:380px;border-radius:50%;background:#edcbdc;opacity:.35;filter:blur(2px);top:-240px;left:calc(50% - 190px); }
        .store-template-beauty .store-template-hero-title { font-family:Georgia,serif; font-weight:500; letter-spacing:-.05em; font-size:clamp(2.8rem,5.5vw,5.2rem); line-height:.98; }
        .store-template-beauty .store-template-hero-media { width:min(330px,68vw); aspect-ratio:1; margin:30px auto 0; border-radius:48% 48% 44% 44%; overflow:hidden; box-shadow:0 28px 65px rgba(128,65,96,.2); }
        .store-template-tech .store-template-hero { min-height:390px; display:grid; grid-template-columns:1.05fr .95fr; background:radial-gradient(circle at 85% 20%,#203b5a,#101b2c 45%,#0b1220 100%); border:1px solid #2a3b54; border-radius:20px; overflow:hidden; }
        .store-template-tech .store-template-hero-copy { padding:clamp(28px,5vw,68px); display:flex; flex-direction:column; justify-content:center; align-items:flex-start; }
        .store-template-tech .store-template-hero-title { font-weight:950; letter-spacing:-.07em; line-height:.9; font-size:clamp(3rem,6vw,6rem); text-transform:uppercase; }
        .store-template-tech .store-template-hero-media { min-height:330px; clip-path:polygon(12% 0,100% 0,100% 100%,0 100%); }
        .store-template-market .store-template-hero { border-radius:26px; background:linear-gradient(110deg,#dcebd4,#eaf3e3); padding:clamp(28px,4.5vw,54px); display:grid; grid-template-columns:1fr minmax(150px,34%); align-items:center; gap:24px; overflow:hidden; }
        .store-template-market .store-template-hero-title { font-weight:950; letter-spacing:-.065em; line-height:.9; font-size:clamp(2.8rem,5.5vw,5.2rem); }
        .store-template-market .store-template-hero-media { width:100%; aspect-ratio:1; border-radius:50%; overflow:hidden; border:10px solid rgba(255,255,255,.7); box-shadow:0 18px 45px rgba(35,85,40,.15); }
        .store-template-living .store-template-hero { display:grid; grid-template-columns:1.1fr .9fr; min-height:420px; background:#e7ddcf; border-radius:3px; overflow:hidden; }
        .store-template-living .store-template-hero-copy { padding:clamp(30px,5vw,72px); display:flex; flex-direction:column; justify-content:center; align-items:flex-start; }
        .store-template-living .store-template-hero-title { font-family:Georgia,serif; font-weight:500; letter-spacing:-.065em; line-height:.94; font-size:clamp(2.9rem,5.8vw,5.5rem); }
        .store-template-living .store-template-hero-media { min-height:360px; }

        .store-template-hero-media img { width:100%; height:100%; object-fit:cover; display:block; }
        .store-template-hero-cta { display:inline-flex; align-items:center; justify-content:center; gap:8px; margin-top:24px; padding:14px 23px; border-radius:999px; color:white; font-size:10px; font-weight:850; letter-spacing:.13em; text-transform:uppercase; transition:filter .2s,transform .2s; }
        .store-template-hero-cta:hover { filter:brightness(1.1); transform:translateY(-2px); }
        .store-template-eyebrow { font-size:10px; font-weight:850; letter-spacing:.24em; text-transform:uppercase; opacity:.8; }
        .store-template-catalog { max-width:76rem; }
        .store-template-catalog-heading { margin-bottom:24px; }
        .store-template-boutique .store-template-catalog-heading h2,
        .store-template-living .store-template-catalog-heading h2 { font-family:Georgia,serif; font-weight:500; letter-spacing:-.045em; }
        .store-template-beauty .store-template-catalog-heading { text-align:center; padding:24px 0 12px; }
        .store-template-tech .store-template-catalog-heading { border-bottom:1px solid #26364d; padding-bottom:18px; }
        .store-template-market .store-template-catalog-heading { border-bottom:2px solid #dce8d5; padding-bottom:18px; }
        .store-template-grid { align-items:stretch; }
        .store-template-bistro .store-template-product-card { border-radius:1.35rem!important; }
        .store-template-boutique .store-template-grid { grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px; }
        .store-template-boutique .store-template-product-card { border-radius:0!important; box-shadow:none!important; background:#fff!important; border-color:#e7e0d7!important; padding:0!important; }
        .store-template-boutique .store-template-product-card > div:first-child { border-radius:0!important; aspect-ratio:3/4!important; }
        .store-template-boutique .store-template-product-card h3 { text-transform:uppercase; letter-spacing:.08em; font-size:.72rem; }
        .store-template-boutique .store-template-product-card > div:nth-child(2) { padding:0 12px 14px; }
        .store-template-beauty .store-template-grid { gap:18px; }
        .store-template-beauty .store-template-product-card { border-radius:1.8rem!important; background:rgba(255,255,255,.96)!important; border-color:#f2dce7!important; box-shadow:0 14px 35px rgba(128,65,96,.1)!important; }
        .store-template-tech .store-template-grid { gap:14px; }
        .store-template-tech .store-template-product-card { border-radius:.7rem!important; background:#111c2d!important; border-color:#293c56!important; box-shadow:0 12px 30px rgba(0,0,0,.3)!important; }
        .store-template-tech .store-template-product-card > div:first-child { border-radius:.4rem!important; }
        .store-template-tech .store-template-product-card h3 { letter-spacing:.015em; }
        .store-template-market .store-template-grid { grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px; }
        .store-template-market .store-template-product-card { border-radius:1rem!important; background:#fff!important; border:1px solid #dcebd7!important; box-shadow:0 8px 22px rgba(30,80,40,.08)!important; }
        .store-template-living .store-template-grid { gap:18px; }
        .store-template-living .store-template-product-card { border-radius:.35rem!important; background:#fffdf9!important; border-color:#e5dacb!important; box-shadow:0 10px 26px rgba(67,48,29,.08)!important; }
        .store-template-living .store-template-product-card h3 { font-family:Georgia,serif; font-weight:600; }
        @media(min-width:640px) {
          .store-template-boutique .store-template-grid { grid-template-columns:repeat(3,minmax(0,1fr)); gap:20px; }
          .store-template-market .store-template-grid { grid-template-columns:repeat(3,minmax(0,1fr)); gap:16px; }
        }
        @media(min-width:1024px) {
          .store-template-bistro .store-template-grid { grid-template-columns:repeat(3,minmax(0,1fr)); }
          .store-template-boutique .store-template-grid { grid-template-columns:repeat(4,minmax(0,1fr)); }
          .store-template-beauty .store-template-grid { grid-template-columns:repeat(3,minmax(0,1fr)); }
          .store-template-tech .store-template-grid { grid-template-columns:repeat(4,minmax(0,1fr)); }
          .store-template-market .store-template-grid { grid-template-columns:repeat(4,minmax(0,1fr)); }
          .store-template-living .store-template-grid { grid-template-columns:repeat(3,minmax(0,1fr)); }
        }
        @media(max-width:640px) {
          .store-template-boutique .store-template-hero,.store-template-tech .store-template-hero,
          .store-template-living .store-template-hero { grid-template-columns:1fr; }
          .store-template-boutique .store-template-hero-media,.store-template-tech .store-template-hero-media,
          .store-template-living .store-template-hero-media { min-height:230px; max-height:300px; }
          .store-template-boutique .store-template-hero-copy,.store-template-tech .store-template-hero-copy,
          .store-template-living .store-template-hero-copy { padding:34px 25px; }
          .store-template-market .store-template-hero { grid-template-columns:1fr 110px; gap:12px; }
          .store-template-market .store-template-hero-media { border-width:6px; }
        }
      `}</style>

      {/* FULL-SCREEN COVER IMAGE BACKGROUND */}
      <div
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
        aria-hidden="true"
      >
        {store.coverImage ? (
          <img
            src={store.coverImage}
            alt=""
            className="h-full w-full scale-105 object-cover object-center transition-transform duration-1000 ease-out"
          />
        ) : (
          <div
            className="h-full w-full"
            style={{ backgroundColor: brandColor }}
          />
        )}

        <div
          className="absolute -top-24 left-1/2 h-[26rem] w-[44rem] -translate-x-1/2 rounded-full opacity-20 blur-[110px]"
          style={{ backgroundColor: brandColor }}
        />

        <div className={`absolute inset-0 ${t.bgWash}`} />
        <div className={`absolute inset-0 ${t.bgVignette}`} />
      </div>

      {/* FOREGROUND CONTENT */}
      <div className="relative z-10">
        <div className="sticky top-0 z-30">
          <header
            className={`store-template-header border-b backdrop-blur-xl transition-colors duration-200 ${t.header}`}
          >
            <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
              <button
                type="button"
                onClick={() => setHasEnteredMenu(false)}
                className="flex shrink-0 items-center gap-3 text-left transition hover:opacity-85"
              >
                {store.logo ? (
                  <img
                    src={store.logo}
                    alt={store.name}
                    decoding="async"
                    className={`h-10 w-10 shrink-0 rounded-xl border object-cover shadow-sm ${t.cardMedia}`}
                  />
                ) : (
                  <div
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xs font-bold text-white shadow-sm"
                    style={{ backgroundColor: brandColor }}
                  >
                    {store.name.slice(0, 2).toUpperCase()}
                  </div>
                )}

                <div className="min-w-0 max-w-[130px] sm:max-w-[190px]">
                  <h1
                    className={`font-display truncate text-sm font-bold tracking-tight sm:text-base ${t.title}`}
                  >
                    {store.name}
                  </h1>
                  <p className={`hidden truncate text-[11px] sm:block ${t.muted}`}>
                    {store.tagline || "Back to storefront"}
                  </p>
                </div>
              </button>

              <div className="relative hidden min-w-0 max-w-sm flex-1 md:block">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={`Search ${store.name}...`}
                  aria-label={`Search ${store.name}`}
                  className={`w-full rounded-full border py-2 pl-9 pr-12 text-xs shadow-inner backdrop-blur-md outline-none transition focus:ring-4 ${t.input}`}
                />

                <span
                  className={`pointer-events-none absolute left-3 top-2 text-sm ${t.subtle}`}
                >
                  ⌕
                </span>

                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className={`absolute right-3 top-2 text-[10px] font-semibold transition ${t.muted}`}
                  >
                    Clear
                  </button>
                )}
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <span
                  className={`hidden items-center gap-1.5 rounded-full border px-3 py-1 text-[10px] font-semibold backdrop-blur-md sm:inline-flex ${
                    store.status === "active"
                      ? isDarkTheme
                        ? "border-emerald-400/35 bg-emerald-500/20 text-emerald-200"
                        : "border-emerald-300 bg-emerald-50 text-emerald-800"
                      : store.status === "paused"
                        ? isDarkTheme
                          ? "border-amber-400/35 bg-amber-500/20 text-amber-200"
                          : "border-amber-300 bg-amber-50 text-amber-800"
                        : isDarkTheme
                          ? "border-rose-400/35 bg-rose-500/20 text-rose-200"
                          : "border-rose-300 bg-rose-50 text-rose-800"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      store.status === "active"
                        ? "animate-pulse bg-emerald-400"
                        : store.status === "paused"
                          ? "bg-amber-400"
                          : "bg-rose-500"
                    }`}
                  />
                  {store.status === "active"
                    ? "Open"
                    : store.status === "paused"
                      ? "Paused"
                      : "Closed"}
                </span>

                <button
                  type="button"
                  onClick={() => setIsDarkTheme((prev) => !prev)}
                  aria-label={
                    isDarkTheme
                      ? "Switch to light theme"
                      : "Switch to dark theme"
                  }
                  title={isDarkTheme ? "Light mode" : "Dark mode"}
                  className={`flex h-8 w-8 items-center justify-center rounded-full border text-sm backdrop-blur-md transition ${t.glassBtn}`}
                >
                  {isDarkTheme ? "☀️" : "🌙"}
                </button>

                <button
                  type="button"
                  onClick={() => setIsInfoOpen(true)}
                  aria-haspopup="dialog"
                  aria-expanded={isInfoOpen}
                  aria-label="Store information"
                  title="Store information"
                  className={`flex h-8 w-8 items-center justify-center rounded-full border backdrop-blur-md transition ${t.glassBtn}`}
                >
                  <InfoIcon size={15} />
                </button>
              </div>
            </div>

            <div className={`border-t px-4 py-2 md:hidden ${t.subBar}`}>
              <div className="relative mx-auto max-w-xl">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={`Search ${store.name}...`}
                  aria-label={`Search ${store.name}`}
                  className={`w-full rounded-full border py-2 pl-9 pr-12 text-xs shadow-inner backdrop-blur-md outline-none transition focus:ring-4 ${t.input}`}
                />

                <span
                  className={`pointer-events-none absolute left-3 top-2 text-sm ${t.subtle}`}
                >
                  ⌕
                </span>

                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className={`absolute right-3 top-2 text-[10px] font-semibold transition ${t.muted}`}
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            <div
              className={`border-t px-4 py-1.5 text-center sm:hidden ${t.subBar}`}
            >
              <span
                className={`inline-flex items-center gap-1.5 text-[10px] font-semibold ${
                  store.status === "active"
                    ? isDarkTheme
                      ? "text-emerald-300"
                      : "text-emerald-800"
                    : store.status === "paused"
                      ? isDarkTheme
                        ? "text-amber-300"
                        : "text-amber-800"
                      : isDarkTheme
                        ? "text-rose-300"
                        : "text-rose-800"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    store.status === "active"
                      ? "bg-emerald-400"
                      : store.status === "paused"
                        ? "bg-amber-400"
                        : "bg-rose-500"
                  }`}
                />
                {store.status === "active"
                  ? "Open for Orders"
                  : store.status === "paused"
                    ? "Temporarily Paused"
                    : "Closed"}
              </span>
            </div>
          </header>

          <div
            className={`store-template-category-nav border-b backdrop-blur-xl transition-colors duration-200 ${t.header}`}
          >
            <div className="mx-auto max-w-5xl px-4 py-2.5 sm:px-6 sm:py-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 flex-1 items-center justify-start gap-2 overflow-x-auto pb-0.5 sm:flex-wrap sm:justify-center">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveCategory("All");
                      setIsCategoriesExpanded(false);
                    }}
                    style={
                      activeCategory === "All"
                        ? { backgroundColor: brandColor, color: "#fff" }
                        : undefined
                    }
                    className={`shrink-0 rounded-full px-4 py-2 text-[11px] font-semibold transition ${
                      activeCategory === "All"
                        ? "border border-white/25 shadow-lg"
                        : `border backdrop-blur-md ${t.pillIdle}`
                    }`}
                  >
                    All ({visibleProductCount})
                  </button>

                  {categories.map((category) => (
                    <button
                      key={category.name}
                      type="button"
                      onClick={() => {
                        setActiveCategory(category.name);
                        setIsCategoriesExpanded(false);
                      }}
                      style={
                        activeCategory === category.name
                          ? { backgroundColor: brandColor, color: "#fff" }
                          : undefined
                      }
                      className={`flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-[11px] font-semibold transition ${
                        activeCategory === category.name
                          ? "border border-white/25 shadow-lg"
                          : `border backdrop-blur-md ${t.pillIdle}`
                      }`}
                    >
                      {category.icon && <span>{category.icon}</span>}
                      {category.name}
                    </button>
                  ))}
                </div>

                {categories.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setIsCategoriesExpanded((prev) => !prev)}
                    aria-expanded={isCategoriesExpanded}
                    aria-label={
                      isCategoriesExpanded
                        ? "Collapse category cards"
                        : "Expand categories into cards"
                    }
                    className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-[11px] font-semibold backdrop-blur-md transition ${t.glassBtn}`}
                  >
                    <span className="text-[10px]" aria-hidden="true">
                      {isCategoriesExpanded ? "▲" : "▼"}
                    </span>
                  </button>
                )}
              </div>

              {isCategoriesExpanded && (
                <div className={`mt-3 border-t pt-3.5 ${t.divider}`}>
                  <div className="grid max-h-[60vh] grid-cols-2 gap-2.5 overflow-y-auto pr-0.5 sm:grid-cols-3 sm:gap-3 md:grid-cols-4">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveCategory("All");
                        setIsCategoriesExpanded(false);
                      }}
                      style={
                        activeCategory === "All"
                          ? {
                              borderColor: brandColor,
                              boxShadow: `0 0 0 1px ${brandColor}`,
                            }
                          : undefined
                      }
                      className={`group relative aspect-[4/3] w-full overflow-hidden rounded-2xl border text-center transition ${
                        activeCategory === "All" ? t.card : t.optionIdle
                      }`}
                    >
                      {store.coverImage ? (
                        <img
                          src={store.coverImage}
                          alt="All items"
                          loading="lazy"
                          decoding="async"
                          className="absolute inset-0 h-full w-full object-cover transition duration-300 group-hover:scale-105"
                        />
                      ) : (
                        <div
                          className="absolute inset-0 flex h-full w-full items-center justify-center text-3xl text-white"
                          style={{ backgroundColor: brandColor }}
                        >
                          ✨
                        </div>
                      )}

                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/45 to-black/25 transition group-hover:from-black/85" />

                      <div className="absolute inset-0 z-10 flex flex-col items-center justify-center px-2 text-white">
                        <span className="font-display line-clamp-2 text-xs font-bold drop-shadow-sm sm:text-sm">
                          All Items
                        </span>
                        <span className="mt-1 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-semibold backdrop-blur-xs">
                          {visibleProductCount}
                        </span>
                      </div>
                    </button>

                    {categories.map((category) => {
                      const isActive = activeCategory === category.name;

                      return (
                        <button
                          key={category.name}
                          type="button"
                          onClick={() => {
                            setActiveCategory(category.name);
                            setIsCategoriesExpanded(false);
                          }}
                          style={
                            isActive
                              ? {
                                  borderColor: brandColor,
                                  boxShadow: `0 0 0 1px ${brandColor}`,
                                }
                              : undefined
                          }
                          className={`group relative aspect-[4/3] w-full overflow-hidden rounded-2xl border text-center transition ${
                            isActive ? t.card : t.optionIdle
                          }`}
                        >
                          {category.image ? (
                            <img
                              src={category.image}
                              alt={category.name}
                              loading="lazy"
                              decoding="async"
                              className="absolute inset-0 h-full w-full object-cover transition duration-300 group-hover:scale-105"
                            />
                          ) : (
                            <div
                              className={`absolute inset-0 flex h-full w-full items-center justify-center text-3xl ${t.subtle}`}
                            >
                              {category.icon || "🗂️"}
                            </div>
                          )}

                          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/45 to-black/25 transition group-hover:from-black/85" />

                          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center px-2 text-white">
                            <span className="font-display line-clamp-2 text-lg font-bold drop-shadow-sm sm:text-lg">
                              {category.name}
                            </span>
                            <span className="mt-1 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-semibold backdrop-blur-xs">
                              {category.count}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* TEMPLATE HERO */}
        <section
          className={`store-template-hero mx-auto mt-5 w-[calc(100%-2rem)] max-w-6xl sm:mt-7 sm:w-[calc(100%-3rem)] ${
            template === "bistro" ? "relative" : ""
          }`}
        >
          {template === "bistro" && (
            <>
              {store.coverImage && (
                <img
                  src={store.coverImage}
                  alt=""
                  className="absolute inset-0 h-full w-full object-cover"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/55 to-black/15" />
              <div className="relative z-10 flex min-h-[330px] max-w-2xl flex-col items-start justify-center p-7 text-white sm:p-12">
                <span className="store-template-eyebrow text-white/80">
                  Welcome to
                </span>
                <h2 className="font-display mt-3 text-4xl font-black leading-[.98] tracking-tight sm:text-6xl">
                  {store.name}
                </h2>
                <p className="mt-4 max-w-lg text-sm leading-relaxed text-white/80 sm:text-base">
                  {store.tagline ||
                    "Good food, good moments. Find your next favorite."}
                </p>
                <button
                  type="button"
                  onClick={() =>
                    document
                      .getElementById("store-catalog")
                      ?.scrollIntoView({ behavior: "smooth" })
                  }
                  className="store-template-hero-cta"
                  style={{ backgroundColor: brandColor }}
                >
                  Explore the menu <span aria-hidden="true">→</span>
                </button>
              </div>
              <div className="absolute bottom-5 right-6 z-10 hidden rounded-full border border-white/25 bg-black/55 px-4 py-2 text-[10px] font-bold uppercase tracking-widest text-white backdrop-blur-md sm:block">
                {visibleProductCount} items available
              </div>
            </>
          )}

          {template === "boutique" && (
            <>
              <div className="store-template-hero-copy">
                <span className="store-template-eyebrow">
                  A considered collection
                </span>
                <h2 className="store-template-hero-title mt-5">
                  Style that speaks for itself.
                </h2>
                <p className="mt-5 max-w-sm text-sm leading-relaxed text-stone-700">
                  {store.tagline ||
                    `Discover the latest pieces from ${store.name}.`}
                </p>
                <button
                  type="button"
                  onClick={() =>
                    document
                      .getElementById("store-catalog")
                      ?.scrollIntoView({ behavior: "smooth" })
                  }
                  className="store-template-hero-cta"
                  style={{ backgroundColor: brandColor }}
                >
                  Shop the collection <span aria-hidden="true">↗</span>
                </button>
              </div>
              <div className="store-template-hero-media">
                {store.coverImage ? (
                  <img
                    src={store.coverImage}
                    alt={`${store.name} collection`}
                  />
                ) : store.products.find((p) => p.status !== "hidden" && p.image)
                    ?.image ? (
                  <img
                    src={
                      store.products.find(
                        (p) => p.status !== "hidden" && p.image
                      )!.image!
                    }
                    alt="Featured collection"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center bg-stone-300 text-6xl">
                    ✦
                  </div>
                )}
              </div>
            </>
          )}

          {template === "beauty" && (
            <div className="mx-auto flex max-w-3xl flex-col items-center">
              <span
                className="store-template-eyebrow"
                style={{ color: brandColor }}
              >
                A little moment for you
              </span>
              <h2 className="store-template-hero-title mt-4">{store.name}</h2>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#654b5c]">
                {store.tagline ||
                  "Thoughtful essentials for your everyday ritual."}
              </p>
              <button
                type="button"
                onClick={() =>
                  document
                    .getElementById("store-catalog")
                    ?.scrollIntoView({ behavior: "smooth" })
                }
                className="store-template-hero-cta"
                style={{ backgroundColor: brandColor }}
              >
                Discover your favorites <span aria-hidden="true">→</span>
              </button>
              <div className="store-template-hero-media">
                {store.coverImage ? (
                  <img
                    src={store.coverImage}
                    alt={`${store.name} featured collection`}
                  />
                ) : store.products.find((p) => p.status !== "hidden" && p.image)
                    ?.image ? (
                  <img
                    src={
                      store.products.find(
                        (p) => p.status !== "hidden" && p.image
                      )!.image!
                    }
                    alt="Featured product"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center bg-[#f1dce6] text-6xl">
                    ✿
                  </div>
                )}
              </div>
            </div>
          )}

          {template === "tech" && (
            <>
              <div className="store-template-hero-copy text-white">
                <span className="store-template-eyebrow text-cyan-300">
                  Upgrade your everyday
                </span>
                <h2 className="store-template-hero-title mt-5">{store.name}</h2>
                <p className="mt-5 max-w-md text-sm leading-relaxed text-slate-200">
                  {store.tagline ||
                    "Explore powerful picks, smart essentials and the latest gear."}
                </p>
                <button
                  type="button"
                  onClick={() =>
                    document
                      .getElementById("store-catalog")
                      ?.scrollIntoView({ behavior: "smooth" })
                  }
                  className="store-template-hero-cta"
                  style={{ backgroundColor: brandColor }}
                >
                  Browse products <span aria-hidden="true">→</span>
                </button>
              </div>
              <div className="store-template-hero-media">
                {store.coverImage ? (
                  <img src={store.coverImage} alt={`${store.name} featured`} />
                ) : store.products.find((p) => p.status !== "hidden" && p.image)
                    ?.image ? (
                  <img
                    src={
                      store.products.find(
                        (p) => p.status !== "hidden" && p.image
                      )!.image!
                    }
                    alt="Featured gadget"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center bg-slate-800 text-7xl">
                    ⌘
                  </div>
                )}
              </div>
            </>
          )}

          {template === "market" && (
            <>
              <div>
                <span className="store-template-eyebrow text-emerald-900">
                  Fresh finds, everyday
                </span>
                <h2 className="store-template-hero-title mt-4">{store.name}</h2>
                <p className="mt-4 max-w-lg text-sm leading-relaxed text-emerald-950/80">
                  {store.tagline ||
                    "Good things for your home, pantry and daily routine."}
                </p>
                <button
                  type="button"
                  onClick={() =>
                    document
                      .getElementById("store-catalog")
                      ?.scrollIntoView({ behavior: "smooth" })
                  }
                  className="store-template-hero-cta"
                  style={{ backgroundColor: brandColor }}
                >
                  Start shopping <span aria-hidden="true">→</span>
                </button>
              </div>
              <div className="store-template-hero-media">
                {store.coverImage ? (
                  <img src={store.coverImage} alt={`${store.name} market`} />
                ) : store.products.find((p) => p.status !== "hidden" && p.image)
                    ?.image ? (
                  <img
                    src={
                      store.products.find(
                        (p) => p.status !== "hidden" && p.image
                      )!.image!
                    }
                    alt="Featured item"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center bg-emerald-200 text-7xl">
                    🌿
                  </div>
                )}
              </div>
            </>
          )}

          {template === "living" && (
            <>
              <div className="store-template-hero-copy">
                <span className="store-template-eyebrow">
                  The art of living well
                </span>
                <h2 className="store-template-hero-title mt-5">
                  Make room for better.
                </h2>
                <p className="mt-5 max-w-sm text-sm leading-relaxed text-stone-700">
                  {store.tagline ||
                    `A thoughtful selection from ${store.name}.`}
                </p>
                <button
                  type="button"
                  onClick={() =>
                    document
                      .getElementById("store-catalog")
                      ?.scrollIntoView({ behavior: "smooth" })
                  }
                  className="store-template-hero-cta"
                  style={{ backgroundColor: brandColor }}
                >
                  Explore the edit <span aria-hidden="true">↗</span>
                </button>
              </div>
              <div className="store-template-hero-media">
                {store.coverImage ? (
                  <img
                    src={store.coverImage}
                    alt={`${store.name} lifestyle`}
                  />
                ) : store.products.find((p) => p.status !== "hidden" && p.image)
                    ?.image ? (
                  <img
                    src={
                      store.products.find(
                        (p) => p.status !== "hidden" && p.image
                      )!.image!
                    }
                    alt="Featured home item"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center bg-stone-300 text-7xl">
                    ⌂
                  </div>
                )}
              </div>
            </>
          )}
        </section>

        {/* PROMOTIONS */}
        {activePromos.length > 0 && (
          <section className="mx-auto max-w-4xl space-y-2.5 px-4 pt-5 sm:px-6">
            {activePromos.map((promo) => (
              <div
                key={promo.id}
                className={`flex flex-col items-center justify-between gap-3 rounded-2xl border px-5 py-3.5 text-center shadow-lg backdrop-blur-xl sm:flex-row sm:text-left ${t.card}`}
              >
                <div className="min-w-0">
                  <span
                    style={{
                      backgroundColor: secondaryColor,
                    }}
                    className="inline-block rounded-full px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.2em] text-white"
                  >
                    Special Offer
                  </span>
                  <h3
                    className={`font-display mt-1.5 text-sm font-bold ${t.title}`}
                  >
                    {promo.title}
                  </h3>
                  <p className={`mt-0.5 text-xs ${t.muted}`}>
                    {promo.description}
                  </p>
                </div>

                {promo.code && (
                  <div
                    style={{
                      borderColor: secondaryColor,
                    }}
                    className={`shrink-0 rounded-xl border border-dashed px-3.5 py-2 text-center ${t.surfaceSoft}`}
                  >
                    <p
                      className={`text-[9px] font-semibold uppercase tracking-wider ${t.subtle}`}
                    >
                      Code
                    </p>
                    <p className={`font-mono text-xs font-bold ${t.title}`}>
                      {promo.code}
                    </p>
                  </div>
                )}
              </div>
            ))}
          </section>
        )}

        {/* CATALOG */}
        <main
          id="store-catalog"
          className="store-template-catalog mx-auto mt-8 max-w-5xl px-4 sm:px-6"
        >
          <div
            className="store-template-catalog-heading"
            style={
              template === "bistro"
                ? { borderLeft: `4px solid ${brandColor}`, paddingLeft: 16 }
                : undefined
            }
          >
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p
                  className="store-template-eyebrow"
                  style={{ color: brandColor }}
                >
                  {template === "bistro"
                    ? "Made with care"
                    : template === "boutique"
                      ? "Curated for you"
                      : template === "beauty"
                        ? "Your favorites"
                        : template === "tech"
                          ? "The lineup"
                          : template === "market"
                            ? "Browse the shelves"
                            : "Selected pieces"}
                </p>
                <h2 className="font-display mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">
                  {activeCategory === "All"
                    ? template === "bistro"
                      ? "Explore the menu"
                      : template === "boutique"
                        ? "The collection"
                        : template === "beauty"
                          ? "Find your ritual"
                          : template === "tech"
                            ? "Explore products"
                            : template === "market"
                              ? "Fresh picks"
                              : "The collection"
                    : activeCategory}
                </h2>
                <p className={`mt-1 text-xs ${t.muted}`}>
                  {searchQuery
                    ? `Showing results for “${searchQuery}”`
                    : `${filteredProducts.length} ${
                        filteredProducts.length === 1 ? "item" : "items"
                      } to discover`}
                </p>
              </div>
              {template === "tech" && (
                <span className="rounded-lg border border-cyan-400/30 bg-cyan-400/15 px-3 py-2 text-[10px] font-bold uppercase tracking-widest text-cyan-200">
                  Official Store Catalog
                </span>
              )}
              {template === "market" && (
                <span className="rounded-full border border-emerald-800/20 bg-white px-3 py-2 text-[10px] font-bold uppercase tracking-widest text-emerald-900">
                  Fresh • Local • Convenient
                </span>
              )}
            </div>
          </div>

          {filteredProducts.length === 0 ? (
            <div
              className={`mx-auto max-w-md rounded-3xl border py-14 text-center shadow-xl backdrop-blur-xl ${t.card}`}
            >
              <p className={`text-sm font-medium ${t.muted}`}>
                No items found matching your filter.
              </p>
              {(searchQuery || activeCategory !== "All") && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setActiveCategory("All");
                  }}
                  className={`mt-4 rounded-full border px-4 py-1.5 text-xs font-semibold transition ${t.glassBtn}`}
                >
                  Reset filters
                </button>
              )}
            </div>
          ) : (
            <div
              className={`store-template-grid grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:gap-5 ${
                template === "market" ? "xl:grid-cols-4" : ""
              } ${template === "tech" ? "lg:grid-cols-4" : ""}`}
            >
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  qty={getProductQuantity(product.id)}
                  isStoreClosed={isStoreClosed}
                  brandColor={brandColor}
                  secondaryColor={secondaryColor}
                  theme={t}
                  optionLabel={optionLabels.singular}
                  optionLabelPlural={optionLabels.plural}
                  onOpenProduct={openProductModal}
                  onReportProduct={openProductReport}
                />
              ))}
            </div>
          )}
        </main>
      </div>

      {/* STORE INFO MODAL */}
      {isInfoOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
          role="presentation"
          onClick={() => setIsInfoOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="store-info-title"
            onClick={(e) => e.stopPropagation()}
            className={`store-modal-surface flex max-h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border shadow-2xl backdrop-blur-xl ${t.infoModal}`}
          >
            <div
              className={`flex items-center justify-between gap-3 border-b px-5 py-4 ${t.divider}`}
            >
              <div className="min-w-0">
                <p
                  className={`text-[10px] font-bold uppercase tracking-widest ${t.subtle}`}
                >
                  Store Information
                </p>
                <h2
                  id="store-info-title"
                  className={`font-display truncate text-lg font-extrabold ${t.title}`}
                >
                  {store.name}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setIsInfoOpen(false)}
                aria-label="Close store information"
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition ${t.glassBtn}`}
              >
                ✕
              </button>
            </div>

            <div className="grid gap-5 overflow-y-auto px-5 py-5 text-left text-xs sm:grid-cols-2">
              <div>
                <p
                  className={`mb-2 text-[10px] font-bold uppercase tracking-wider ${t.subtle}`}
                >
                  Location & Delivery
                </p>

                {store.address && (
                  <p className={`font-medium ${t.title}`}>{store.address}</p>
                )}

                {(store.barangay || store.city) && (
                  <p className={`mt-1 ${t.muted}`}>
                    {[store.barangay, store.city].filter(Boolean).join(", ")}
                  </p>
                )}

                {store.hours && (
                  <p className={`mt-1 ${t.muted}`}>
                    Hours: {store.hours.open} – {store.hours.close}
                  </p>
                )}

                {store.googleMapsUrl && (
                  <a
                    href={store.googleMapsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-block font-bold underline underline-offset-4"
                    style={{ color: brandColor }}
                  >
                    View Location →
                  </a>
                )}

                {store.deliveryMethods.length > 0 && (
                  <p className={`mt-2 capitalize ${t.muted}`}>
                    Delivery: {store.deliveryMethods.join(" • ")}
                  </p>
                )}

                {store.deliveryNote && (
                  <p className={`mt-2 italic ${t.muted}`}>
                    {store.deliveryNote}
                  </p>
                )}
              </div>

              <div>
                <p
                  className={`mb-2 text-[10px] font-bold uppercase tracking-wider ${t.subtle}`}
                >
                  Accepted Payments
                </p>

                <div className="flex flex-wrap gap-2">
                  {store.payments.map((payment) => (
                    <span
                      key={payment.method}
                      className={`store-modal-soft rounded-full border px-3 py-1.5 text-[10px] font-semibold uppercase ${t.title}`}
                    >
                      {payment.method}
                    </span>
                  ))}
                </div>
              </div>

              <div
                className={`mt-1 flex flex-col items-center justify-between gap-2 border-t pt-3.5 sm:col-span-2 sm:flex-row ${t.divider}`}
              >
                <span className={`text-[11px] ${t.subtle}`}>
                  Notice an issue with this listing?
                </span>

                <button
                  type="button"
                  onClick={openStoreReport}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-medium transition ${t.reportStoreBtn}`}
                >
                  <span aria-hidden="true">⚑</span>
                  Report store
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* FLOATING CART */}
      {totalItems > 0 && (
        <div className="fixed inset-x-0 bottom-4 z-30 px-4">
          <div className="mx-auto max-w-2xl">
            <button
              type="button"
              onClick={openCheckout}
              style={{ backgroundColor: brandColor }}
              className="flex w-full items-center justify-between rounded-2xl border border-white/25 px-5 py-4 text-white shadow-2xl shadow-black/40 backdrop-blur-xl transition hover:brightness-110 active:scale-[0.99]"
            >
              <div className="flex items-center gap-3">
                <span className="rounded-lg bg-black/30 px-2.5 py-1 text-xs font-extrabold">
                  {totalItems} {totalItems === 1 ? "item" : "items"}
                </span>

                <span className="text-sm font-bold">View Your Order</span>
              </div>

              <span className="font-display tabular-nums text-base font-extrabold tracking-tight text-white">
                ₱{grandTotal} →
              </span>
            </button>
          </div>
        </div>
      )}

      {/* SELECTED PRODUCT MODAL */}
      {selectedProduct && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
          onClick={closeProductModal}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${selectedProduct.name} details`}
            onClick={(e) => e.stopPropagation()}
            className={`store-modal-surface w-full max-w-md overflow-hidden rounded-3xl border shadow-2xl backdrop-blur-xl ${t.modal}`}
          >
            <div className="relative h-60 bg-stone-900 sm:h-64">
              {selectedProduct.image ? (
                <img
                  src={selectedProduct.image}
                  alt={selectedProduct.name}
                  decoding="async"
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-6xl text-white/40">
                  🛍️
                </div>
              )}

              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/30" />

              <button
                type="button"
                onClick={closeProductModal}
                aria-label="Close product details"
                className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-black/65 text-white backdrop-blur-md transition hover:bg-black/85"
              >
                ✕
              </button>

              {selectedProduct.isBestSeller && (
                <span
                  style={{ backgroundColor: secondaryColor }}
                  className="absolute bottom-3 left-3 rounded-lg px-2.5 py-1 text-[10px] font-extrabold text-white shadow-sm"
                >
                  BEST SELLER
                </span>
              )}

              {selectedProduct.isPromo && (
                <span className="absolute bottom-3 right-3 rounded-lg bg-rose-600 px-2.5 py-1 text-[10px] font-extrabold text-white shadow-sm">
                  PROMO
                </span>
              )}
            </div>

            <div className="space-y-5 p-5">
              <div>
                <p
                  className="mb-1 text-xs font-bold uppercase tracking-wider"
                  style={{ color: brandColor }}
                >
                  {selectedProduct.category}
                </p>

                <h2
                  className={`font-display text-2xl font-extrabold ${t.title}`}
                >
                  {selectedProduct.name}
                </h2>

                {selectedProduct.description && (
                  <p className={`mt-2 text-sm leading-relaxed ${t.muted}`}>
                    {selectedProduct.description}
                  </p>
                )}
              </div>

              {selectedProduct.size && selectedProduct.size.length > 0 && (
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <p className={`text-sm font-bold ${t.title}`}>
                      Choose {optionLabels.singular}
                    </p>
                    <span className={`text-xs ${t.subtle}`}>Required</span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {selectedProduct.size.map((size) => {
                      const isSelected =
                        selectedSize?.sizeName === size.sizeName;

                      return (
                        <button
                          key={size.sizeName}
                          type="button"
                          onClick={() => setSelectedSize(size)}
                          style={
                            isSelected
                              ? {
                                  borderColor: brandColor,
                                  boxShadow: `0 0 0 1px ${brandColor}`,
                                }
                              : undefined
                          }
                          className={`flex items-center justify-between rounded-xl border p-3 text-left transition ${
                            isSelected
                              ? `store-modal-soft border-2 font-bold ${t.title}`
                              : t.optionIdle
                          }`}
                        >
                          <span className="text-sm font-semibold">
                            {size.sizeName}
                          </span>
                          <span className="font-display tabular-nums text-sm font-bold">
                            ₱{size.price}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex items-center gap-2">
                <span
                  className={`font-display tabular-nums text-2xl font-extrabold ${t.title}`}
                >
                  ₱{getProductPrice(selectedProduct, selectedSize)}
                </span>

                {!selectedProduct.size?.length &&
                  selectedProduct.originalPrice &&
                  selectedProduct.originalPrice > selectedProduct.price && (
                    <span
                      className={`tabular-nums text-sm line-through ${t.subtle}`}
                    >
                      ₱{selectedProduct.originalPrice}
                    </span>
                  )}
              </div>

              <div
                className={`flex items-center justify-between border-t pt-4 ${t.divider}`}
              >
                <div>
                  <p className={`text-sm font-bold ${t.title}`}>Quantity</p>
                  <p className={`text-xs ${t.subtle}`}>
                    {selectedProduct.stock == null
                      ? "Unlimited stock"
                      : `${getAvailableStock(selectedProduct)} remaining`}
                  </p>
                </div>

                <div
                  className={`store-modal-soft flex items-center gap-3 rounded-xl border p-1.5 ${t.surfaceSoft}`}
                >
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedQuantity((prev) => Math.max(1, prev - 1))
                    }
                    disabled={selectedQuantity <= 1}
                    className={`h-8 w-8 rounded-lg border font-bold transition disabled:opacity-40 ${t.glassBtn}`}
                  >
                    −
                  </button>

                  <span
                    className={`tabular-nums w-6 text-center text-sm font-bold ${t.title}`}
                  >
                    {selectedQuantity}
                  </span>

                  <button
                    type="button"
                    onClick={() =>
                      setSelectedQuantity((prev) =>
                        Math.min(getAvailableStock(selectedProduct), prev + 1)
                      )
                    }
                    disabled={
                      selectedQuantity >= getAvailableStock(selectedProduct)
                    }
                    style={{ backgroundColor: brandColor }}
                    className="h-8 w-8 rounded-lg font-bold text-white shadow-sm disabled:opacity-40"
                  >
                    +
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={handleAddSelectedProduct}
                disabled={
                  selectedProduct.stock !== undefined &&
                  selectedProduct.stock !== null &&
                  getAvailableStock(selectedProduct) < selectedQuantity
                }
                style={{ backgroundColor: brandColor }}
                className="flex w-full items-center justify-between rounded-2xl border border-white/20 px-5 py-3.5 text-sm font-bold text-white shadow-lg transition hover:brightness-110 disabled:opacity-45"
              >
                <span>🛒 Add to Cart</span>
                <span className="font-display tabular-nums">
                  ₱
                  {getProductPrice(selectedProduct, selectedSize) *
                    selectedQuantity}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MULTI-STEP CHECKOUT MODAL */}
      {isCartOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-md sm:items-center sm:p-4"
          onClick={closeCheckout}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Checkout"
            onClick={(e) => e.stopPropagation()}
            className={`store-modal-surface flex max-h-[95vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border shadow-2xl backdrop-blur-xl sm:rounded-3xl ${t.modal}`}
          >
            <div className={`border-b px-5 py-4 ${t.divider}`}>
              <div className="flex items-center justify-between">
                <div>
                  <p
                    className={`text-[10px] font-bold uppercase tracking-widest ${t.subtle}`}
                  >
                    {store.name}
                  </p>

                  <h2
                    className={`font-display text-xl font-extrabold ${t.title}`}
                  >
                    {checkoutStep === 1 && "Your Cart"}
                    {checkoutStep === 2 && "Customer Details"}
                    {checkoutStep === 3 && "Delivery Method"}
                    {checkoutStep === 4 && "Payment Method"}
                    {checkoutStep === 5 && "Review Your Order"}
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={closeCheckout}
                  aria-label="Close checkout"
                  className={`flex h-9 w-9 items-center justify-center rounded-full border transition ${t.glassBtn}`}
                >
                  ✕
                </button>
              </div>

              <div className="mt-5 flex gap-1.5">
                {[1, 2, 3, 4, 5].map((step) => (
                  <div
                    key={step}
                    style={
                      checkoutStep >= step
                        ? { backgroundColor: brandColor }
                        : undefined
                    }
                    className={`h-1.5 flex-1 rounded-full transition ${
                      checkoutStep >= step
                        ? ""
                        : isDarkTheme
                          ? "bg-white/15"
                          : "bg-stone-200"
                    }`}
                  />
                ))}
              </div>

              <div className="mt-2 flex justify-between">
                <span className={`text-[10px] ${t.subtle}`}>
                  Step {checkoutStep} of 5
                </span>

                <span className={`text-[10px] font-semibold ${t.muted}`}>
                  {Math.round((checkoutStep / 5) * 100)}% completed
                </span>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              {checkoutStep === 1 && (
                <div className="space-y-4">
                  <div>
                    <h3 className={`font-display text-sm font-bold ${t.title}`}>
                      Selected Products
                    </h3>
                    <p className={`mt-1 text-xs ${t.muted}`}>
                      Review your items and adjust quantities.
                    </p>
                  </div>

                  {cart.length === 0 ? (
                    <div className="py-10 text-center">
                      <p className="mb-3 text-4xl">🛒</p>
                      <p className={`font-display font-bold ${t.title}`}>
                        Your cart is empty
                      </p>
                      <p className={`mt-1 text-xs ${t.muted}`}>
                        Add products before proceeding.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {cart.map((item) => {
                        const price = getProductPrice(item.product, item.size);
                        const key = getCartKey(item.product.id, item.size);

                        return (
                          <div
                            key={key}
                            className={`store-modal-soft rounded-2xl border p-3 ${t.surfaceSoft}`}
                          >
                            <div className="flex gap-3">
                              <div
                                className={`h-16 w-16 shrink-0 overflow-hidden rounded-xl border ${t.cardMedia}`}
                              >
                                {item.product.image ? (
                                  <img
                                    src={item.product.image}
                                    alt={item.product.name}
                                    loading="lazy"
                                    decoding="async"
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  <div className="flex h-full w-full items-center justify-center">
                                    🛍️
                                  </div>
                                )}
                              </div>

                              <div className="min-w-0 flex-1">
                                <p
                                  className={`font-display text-sm font-bold ${t.title}`}
                                >
                                  {item.product.name}
                                </p>

                                {item.size && (
                                  <p className={`text-xs ${t.muted}`}>
                                    {item.size.sizeName}
                                  </p>
                                )}

                                <p
                                  className={`font-display tabular-nums mt-1 text-xs font-semibold ${t.title}`}
                                >
                                  ₱{price * item.quantity}
                                </p>

                                <p
                                  className={`tabular-nums text-[10px] ${t.subtle}`}
                                >
                                  ₱{price} each
                                </p>
                              </div>

                              <div className="flex items-center gap-2 self-center">
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateQuantity(
                                      item.product.id,
                                      item.size,
                                      -1
                                    )
                                  }
                                  className={`h-7 w-7 rounded-lg border font-bold ${t.glassBtn}`}
                                >
                                  −
                                </button>

                                <span
                                  className={`tabular-nums w-4 text-center text-xs font-bold ${t.title}`}
                                >
                                  {item.quantity}
                                </span>

                                <button
                                  type="button"
                                  onClick={() => {
                                    if (getAvailableStock(item.product) > 0) {
                                      updateQuantity(
                                        item.product.id,
                                        item.size,
                                        1
                                      );
                                    }
                                  }}
                                  disabled={getAvailableStock(item.product) <= 0}
                                  className={`h-7 w-7 rounded-lg border font-bold disabled:opacity-40 ${t.glassBtn}`}
                                >
                                  +
                                </button>
                              </div>
                            </div>

                            <input
                              type="text"
                              value={item.note ?? ""}
                              onChange={(e) =>
                                updateItemNote(
                                  item.product.id,
                                  item.size,
                                  e.target.value
                                )
                              }
                              placeholder="Item note (e.g. Less sugar)"
                              className={`mt-3 w-full rounded-lg border px-3 py-2 text-xs outline-none ${t.input}`}
                            />
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <div
                    className={`flex justify-between border-t pt-4 ${t.divider}`}
                  >
                    <span className={`text-sm ${t.muted}`}>
                      Subtotal ({totalItems} items)
                    </span>
                    <span
                      className={`font-display tabular-nums font-extrabold ${t.title}`}
                    >
                      ₱{subtotal}
                    </span>
                  </div>
                </div>
              )}

              {checkoutStep === 2 && (
                <div className="space-y-5">
                  <div>
                    <p className={`text-sm font-bold ${t.title}`}>
                      Who is placing this order?
                    </p>
                    <p className={`mt-1 text-xs ${t.muted}`}>
                      Please provide your contact information.
                    </p>
                  </div>

                  <div>
                    <label className={`text-xs font-semibold ${t.muted}`}>
                      Full Name *
                    </label>
                    <input
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Enter your full name"
                      className={`mt-1.5 w-full rounded-xl border px-3 py-3 text-sm outline-none focus:ring-2 ${t.input}`}
                    />
                  </div>

                  <div>
                    <label className={`text-xs font-semibold ${t.muted}`}>
                      Mobile Number
                    </label>
                    <input
                      type="tel"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="09XXXXXXXXX"
                      className={`mt-1.5 w-full rounded-xl border px-3 py-3 text-sm outline-none focus:ring-2 ${t.input}`}
                    />
                  </div>

                  <div
                    className={`store-modal-soft rounded-xl border p-3 text-xs ${t.surfaceSoft} ${t.muted}`}
                  >
                    Your information will be included in the order message sent
                    to the store.
                  </div>
                </div>
              )}

              {checkoutStep === 3 && (
                <div className="space-y-5">
                  <div>
                    <p className={`text-sm font-bold ${t.title}`}>
                      How would you like to receive your order?
                    </p>
                    <p className={`mt-1 text-xs ${t.muted}`}>
                      Select your preferred fulfillment method.
                    </p>
                  </div>

                  <div className="space-y-2">
                    {store.deliveryMethods.map((method) => {
                      const isSelected = deliveryMethod === method;

                      return (
                        <button
                          key={method}
                          type="button"
                          onClick={() => setDeliveryMethod(method)}
                          style={
                            isSelected ? { borderColor: brandColor } : undefined
                          }
                          className={`flex w-full items-center justify-between rounded-xl border-2 p-4 text-left transition ${
                            isSelected
                              ? `store-modal-soft ${t.title}`
                              : t.optionIdle
                          }`}
                        >
                          <div>
                            <p className="text-sm font-bold capitalize">
                              {method === "pickup"
                                ? "🏪 Store Pickup"
                                : `🛵 ${method}`}
                            </p>
                            <p className={`mt-1 text-xs ${t.muted}`}>
                              {method === "pickup"
                                ? "Pick up your order at the store."
                                : "Have your order delivered to your address."}
                            </p>
                          </div>

                          <span
                            style={
                              isSelected
                                ? { borderColor: brandColor }
                                : undefined
                            }
                            className={`flex h-5 w-5 items-center justify-center rounded-full border-2 ${
                              isSelected
                                ? ""
                                : isDarkTheme
                                  ? "border-white/35"
                                  : "border-stone-400"
                            }`}
                          >
                            {isSelected && (
                              <span
                                style={{ backgroundColor: brandColor }}
                                className="h-2.5 w-2.5 rounded-full"
                              />
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {deliveryMethod !== "pickup" && (
                    <div>
                      <label className={`text-xs font-semibold ${t.muted}`}>
                        Complete Delivery Address *
                      </label>
                      <textarea
                        rows={3}
                        value={deliveryAddress}
                        onChange={(e) => setDeliveryAddress(e.target.value)}
                        placeholder="House number, street, barangay, city, and landmark"
                        className={`mt-1.5 w-full rounded-xl border px-3 py-3 text-sm outline-none focus:ring-2 ${t.input}`}
                      />
                    </div>
                  )}

                  <div
                    className={`store-modal-soft flex justify-between rounded-xl border p-3 text-sm ${t.surfaceSoft}`}
                  >
                    <span className={t.muted}>Delivery Fee</span>
                    <span
                      className={`font-display tabular-nums font-bold ${t.title}`}
                    >
                      {deliveryMethod === "pickup"
                        ? "FREE"
                        : deliveryFee > 0
                          ? `₱${deliveryFee}`
                          : "To be confirmed"}
                    </span>
                  </div>
                </div>
              )}

              {checkoutStep === 4 && (
                <div className="space-y-5">
                  <div>
                    <p className={`text-sm font-bold ${t.title}`}>
                      Choose your payment method
                    </p>
                    <p className={`mt-1 text-xs ${t.muted}`}>
                      Select how you want to pay for your order.
                    </p>
                  </div>

                  <div className="space-y-2">
                    {store.payments.map((payment) => {
                      const isSelected = paymentMethod === payment.method;

                      return (
                        <button
                          key={payment.method}
                          type="button"
                          onClick={() => setPaymentMethod(payment.method)}
                          style={
                            isSelected ? { borderColor: brandColor } : undefined
                          }
                          className={`flex w-full items-center justify-between rounded-xl border-2 p-4 transition ${
                            isSelected
                              ? `store-modal-soft ${t.title}`
                              : t.optionIdle
                          }`}
                        >
                          <span className="text-sm font-bold uppercase">
                            💳 {payment.method}
                          </span>

                          <span
                            style={
                              isSelected
                                ? { borderColor: brandColor }
                                : undefined
                            }
                            className={`flex h-5 w-5 items-center justify-center rounded-full border-2 ${
                              isSelected
                                ? ""
                                : isDarkTheme
                                  ? "border-white/35"
                                  : "border-stone-400"
                            }`}
                          >
                            {isSelected && (
                              <span
                                style={{ backgroundColor: brandColor }}
                                className="h-2.5 w-2.5 rounded-full"
                              />
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {(() => {
                    const selectedPay = store.payments.find(
                      (payment) => payment.method === paymentMethod
                    );

                    if (
                      !selectedPay ||
                      (!selectedPay.accountNumber &&
                        !selectedPay.instructions &&
                        !selectedPay.accountName &&
                        !selectedPay.qrImage)
                    ) {
                      return null;
                    }

                    return (
                      <div
                        style={{ borderLeftColor: brandColor }}
                        className={`store-modal-soft space-y-3 rounded-2xl border border-l-4 p-4 backdrop-blur-md ${t.surfaceSoft}`}
                      >
                        <p
                          className="text-sm font-bold"
                          style={{ color: brandColor }}
                        >
                          Payment Instructions
                        </p>

                        {selectedPay.accountName && (
                          <p className={`text-sm font-semibold ${t.title}`}>
                            {selectedPay.accountName}
                          </p>
                        )}

                        {selectedPay.accountNumber && (
                          <p className={`font-mono text-sm ${t.title}`}>
                            {selectedPay.accountNumber}
                          </p>
                        )}

                        {selectedPay.qrImage && (
                          <img
                            src={selectedPay.qrImage}
                            alt={`${selectedPay.method} QR code`}
                            loading="lazy"
                            decoding="async"
                            className="mx-auto h-40 w-40 rounded-xl bg-white object-contain p-2"
                          />
                        )}

                        {selectedPay.instructions && (
                          <p className={`text-xs ${t.muted}`}>
                            {selectedPay.instructions}
                          </p>
                        )}
                      </div>
                    );
                  })()}

                  <div>
                    <label className={`text-xs font-semibold ${t.muted}`}>
                      Additional Order Note
                    </label>
                    <textarea
                      rows={2}
                      value={orderNote}
                      onChange={(e) => setOrderNote(e.target.value)}
                      placeholder="Optional message to the seller..."
                      className={`mt-1.5 w-full rounded-xl border px-3 py-3 text-sm outline-none ${t.input}`}
                    />
                  </div>
                </div>
              )}

              {checkoutStep === 5 && (
                <div className="space-y-5">
                  <div className="py-2 text-center">
                    <div
                      style={{
                        borderColor: brandColor,
                        color: brandColor,
                      }}
                      className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border-2 text-2xl font-bold"
                    >
                      ✓
                    </div>

                    <h3
                      className={`font-display mt-3 text-lg font-extrabold ${t.title}`}
                    >
                      Almost done!
                    </h3>
                    <p className={`mt-1 text-xs ${t.muted}`}>
                      Please check your order before sending.
                    </p>
                  </div>

                  <div className="space-y-3">
                    <h4 className={`font-display text-sm font-bold ${t.title}`}>
                      Order Items
                    </h4>

                    {cart.map((item) => {
                      const price = getProductPrice(item.product, item.size);

                      return (
                        <div
                          key={getCartKey(item.product.id, item.size)}
                          className="flex justify-between gap-3 text-sm"
                        >
                          <div>
                            <p className={`font-semibold ${t.title}`}>
                              {item.quantity}x {item.product.name}
                            </p>
                            {item.size && (
                              <p className={`text-xs ${t.muted}`}>
                                {item.size.sizeName}
                              </p>
                            )}
                            {item.note && (
                              <p className={`text-xs italic ${t.subtle}`}>
                                {item.note}
                              </p>
                            )}
                          </div>

                          <span
                            className={`font-display tabular-nums whitespace-nowrap font-bold ${t.title}`}
                          >
                            ₱{price * item.quantity}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  <div
                    className={`store-modal-soft space-y-2 rounded-xl border p-4 ${t.surfaceSoft}`}
                  >
                    <h4
                      className={`font-display mb-2 text-sm font-bold ${t.title}`}
                    >
                      Customer Details
                    </h4>

                    <div className="flex justify-between gap-3 text-xs">
                      <span className={t.muted}>Name</span>
                      <span className={`text-right font-semibold ${t.title}`}>
                        {customerName}
                      </span>
                    </div>

                    {customerPhone && (
                      <div className="flex justify-between gap-3 text-xs">
                        <span className={t.muted}>Contact</span>
                        <span className={`font-semibold ${t.title}`}>
                          {customerPhone}
                        </span>
                      </div>
                    )}

                    <div className="flex justify-between gap-3 text-xs">
                      <span className={t.muted}>Method</span>
                      <span className={`font-semibold capitalize ${t.title}`}>
                        {deliveryMethod}
                      </span>
                    </div>

                    {deliveryMethod !== "pickup" && (
                      <div className="text-xs">
                        <p className={t.muted}>Address</p>
                        <p className={`mt-1 font-semibold ${t.title}`}>
                          {deliveryAddress}
                        </p>
                      </div>
                    )}

                    <div className="flex justify-between gap-3 text-xs">
                      <span className={t.muted}>Payment</span>
                      <span className={`font-semibold uppercase ${t.title}`}>
                        {paymentMethod}
                      </span>
                    </div>

                    {orderNote && (
                      <div className={`border-t pt-2 ${t.divider}`}>
                        <p className={`text-xs ${t.muted}`}>Order Note</p>
                        <p className={`mt-1 text-xs ${t.title}`}>{orderNote}</p>
                      </div>
                    )}
                  </div>

                  <div className={`space-y-2 border-t pt-4 ${t.divider}`}>
                    <div className={`flex justify-between text-sm ${t.muted}`}>
                      <span>Subtotal</span>
                      <span className="tabular-nums">₱{subtotal}</span>
                    </div>

                    {deliveryMethod !== "pickup" && (
                      <div className={`flex justify-between text-sm ${t.muted}`}>
                        <span>Delivery Fee</span>
                        <span className="tabular-nums">
                          {deliveryFee > 0
                            ? `₱${deliveryFee}`
                            : "To be confirmed"}
                        </span>
                      </div>
                    )}

                    <div
                      className={`font-display tabular-nums flex justify-between text-lg font-extrabold ${t.title}`}
                    >
                      <span>Total</span>
                      <span>
                        ₱{grandTotal}
                        {deliveryMethod !== "pickup" &&
                          deliveryFee === 0 &&
                          " + delivery fee"}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {sendError && (
                <p
                  role="alert"
                  className={`mt-4 rounded-xl border p-3 text-xs font-medium ${
                    isDarkTheme
                      ? "border-rose-400/35 bg-rose-500/20 text-rose-100"
                      : "border-rose-300 bg-rose-50 text-rose-700"
                  }`}
                >
                  {sendError}
                </p>
              )}
            </div>

            <div
              className={`store-modal-footer border-t p-5 backdrop-blur-xl ${t.modalFooter}`}
            >
              <div className="mb-3 flex items-center justify-between">
                <span className={`text-xs ${t.muted}`}>
                  {totalItems} {totalItems === 1 ? "item" : "items"}
                </span>

                <span
                  className={`font-display tabular-nums text-lg font-extrabold ${t.title}`}
                >
                  ₱{grandTotal}
                </span>
              </div>

              <div className="flex gap-2">
                {checkoutStep > 1 && (
                  <button
                    type="button"
                    onClick={previousCheckoutStep}
                    className={`rounded-xl border px-5 py-3.5 text-sm font-bold transition ${t.glassBtn}`}
                  >
                    ← Back
                  </button>
                )}

                {checkoutStep < 5 ? (
                  <button
                    type="button"
                    onClick={nextCheckoutStep}
                    disabled={checkoutStep === 1 && cart.length === 0}
                    style={{ backgroundColor: brandColor }}
                    className="flex-1 rounded-xl border border-white/20 py-3.5 text-sm font-bold text-white transition hover:brightness-110 disabled:opacity-45"
                  >
                    {checkoutStep === 1
                      ? "Continue to Details →"
                      : checkoutStep === 2
                        ? "Continue to Delivery →"
                        : checkoutStep === 3
                          ? "Continue to Payment →"
                          : "Review Order →"}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleSendOrder}
                    disabled={isSubmitting}
                    style={{ backgroundColor: brandColor }}
                    className="flex-1 rounded-xl border border-white/20 py-3.5 text-sm font-bold text-white shadow-lg transition hover:brightness-110 disabled:opacity-50"
                  >
                    {isSubmitting ? "Saving Order..." : "Send Order"}
                  </button>
                )}
              </div>

              {checkoutStep === 5 && (
                <p className={`mt-3 text-center text-[10px] ${t.subtle}`}>
                  Your order will be saved securely and a tracking link will be
                  provided.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ORDER SUCCESS + TRACKING LINK */}
      {orderConfirmation && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
          role="presentation"
          onClick={() => setOrderConfirmation(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="order-success-title"
            onClick={(event) => event.stopPropagation()}
            className={`store-modal-surface w-full max-w-md rounded-3xl border p-6 text-center shadow-2xl ${t.modal}`}
          >
            <div
              className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full border text-3xl ${
                isDarkTheme
                  ? "border-emerald-400/35 bg-emerald-500/20 text-emerald-200"
                  : "border-emerald-300 bg-emerald-50 text-emerald-700"
              }`}
            >
              ✓
            </div>

            <h2
              id="order-success-title"
              className={`font-display mt-4 text-xl font-extrabold ${t.title}`}
            >
              {orderConfirmation.paymentError
                ? "Order saved — payment pending"
                : "Order placed successfully!"}
            </h2>

            <p className={`mt-2 text-sm ${t.muted}`}>
              {orderConfirmation.paymentError
                ? "Your order is saved, but GCash checkout could not be started. You can retry your payment below."
                : "Your order has been saved. Keep your tracking link so you can check its status and payment updates."}
            </p>

            <div
              className={`store-modal-soft mt-5 rounded-2xl border p-4 ${t.surfaceSoft}`}
            >
              <p
                className={`text-[10px] font-semibold uppercase tracking-widest ${t.subtle}`}
              >
                Order Number
              </p>
              <p
                className={`font-display tabular-nums mt-1 text-2xl font-extrabold ${t.title}`}
              >
                #{orderConfirmation.orderNumber}
              </p>
            </div>

            {orderConfirmation.paymentError && (
              <div
                className={`mt-4 rounded-xl border p-3 text-left ${
                  isDarkTheme
                    ? "border-amber-400/35 bg-amber-500/15"
                    : "border-amber-300 bg-amber-50"
                }`}
              >
                <p
                  className={`text-xs font-semibold ${
                    isDarkTheme ? "text-amber-200" : "text-amber-800"
                  }`}
                >
                  GCash Payment Not Started
                </p>

                <p
                  className={`mt-1 text-xs ${
                    isDarkTheme ? "text-amber-100/90" : "text-amber-900/80"
                  }`}
                >
                  {orderConfirmation.paymentError}
                </p>

                <button
                  type="button"
                  onClick={handleRetryPayMongo}
                  disabled={isSubmitting}
                  className="mt-3 w-full rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-bold text-stone-950 transition hover:bg-amber-400 disabled:opacity-50"
                >
                  {isSubmitting
                    ? "Starting Checkout..."
                    : "Retry GCash Payment"}
                </button>
              </div>
            )}

            <a
              href={orderConfirmation.trackingUrl}
              className="mt-5 flex w-full items-center justify-center rounded-xl px-5 py-3.5 text-sm font-bold text-white shadow-lg transition hover:brightness-110"
              style={{ backgroundColor: brandColor }}
            >
              Track My Order →
            </a>

            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(
                    orderConfirmation.trackingUrl
                  );
                  setCopiedTrackingLink(true);
                } catch {
                  setSendError(
                    "Unable to copy the tracking link. Please use the Track My Order button."
                  );
                }
              }}
              className={`mt-2 w-full rounded-xl border px-5 py-3 text-sm font-semibold transition ${t.glassBtn}`}
            >
              {copiedTrackingLink
                ? "✓ Tracking Link Copied"
                : "Copy Tracking Link"}
            </button>

            <button
              type="button"
              onClick={() => setOrderConfirmation(null)}
              className={`mt-4 text-xs font-semibold underline underline-offset-4 transition ${t.muted} hover:opacity-80`}
            >
              Continue browsing
            </button>
          </div>
        </div>
      )}

      {isReportOpen && reportTarget && store && (
        <ReportModal
          isOpen={isReportOpen}
          onClose={() => {
            setIsReportOpen(false);
            setReportTarget(null);
          }}
          targetType={reportTarget.type}
          storeId={store.id}
          productId={reportTarget.productId}
          targetName={reportTarget.name}
        />
      )}
    </div>
  );
}

export default StorePage;
