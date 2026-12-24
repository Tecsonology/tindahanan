
import { useLocation, Link } from "react-router";
import {
  Store,
  Package,
  Tags,
  ShoppingCart,
  Users,
  ChartNoAxesCombined,
  Settings,
  ArrowLeft,
  ExternalLink,
} from "lucide-react";

import type { ElementType } from "react";

const sections: Record<
  string,
  {
    title: string;
    description: string;
    icon: ElementType;
    features: string[];
  }
> = {
  store: {
    title: "My Store",
    description: "Manage your store profile and online storefront.",
    icon: Store,
    features: [
      "Store name and description",
      "Store logo and cover image",
      "Store URL and branding",
      "Delivery and payment settings",
    ],
  },
  products: {
    title: "Products",
    description: "Manage the products available in your online store.",
    icon: Package,
    features: [
      "Add new products",
      "Edit product information",
      "Manage prices and sizes",
      "Update product availability",
    ],
  },
  categories: {
    title: "Categories",
    description: "Organize your products into categories.",
    icon: Tags,
    features: [
      "Create categories",
      "Edit category details",
      "Upload category images",
      "Organize your catalog",
    ],
  },
  orders: {
    title: "Orders",
    description: "Monitor and manage customer orders.",
    icon: ShoppingCart,
    features: [
      "View incoming orders",
      "Update order statuses",
      "Review order details",
      "Track transactions",
    ],
  },
  customers: {
    title: "Customers",
    description: "Manage your store's customer information.",
    icon: Users,
    features: [
      "View customer records",
      "Review customer orders",
      "Track purchase history",
      "View customer details",
    ],
  },
  analytics: {
    title: "Analytics",
    description: "Understand your store's business performance.",
    icon: ChartNoAxesCombined,
    features: [
      "Revenue reports",
      "Sales performance",
      "Best-selling products",
      "Order statistics",
    ],
  },
  settings: {
    title: "Settings",
    description: "Configure your MineYu account and store.",
    icon: Settings,
    features: [
      "Account information",
      "Store preferences",
      "Team and member settings",
      "Subscription information",
    ],
  },
};

function DashboardSectionPage() {
  const location = useLocation();

  const sectionKey = location.pathname.split("/").pop() || "";
  const section = sections[sectionKey];

  // Temporary fallback until the selected store is loaded from Supabase.
  const storeSlug =
    new URLSearchParams(location.search).get("slug") || "sasa";

  const publicStoreUrl = `/t/${encodeURIComponent(storeSlug)}`;

  if (!section) {
    return <div>Section not found.</div>;
  }

  const Icon = section.icon;

  return (
    <div className="space-y-7">
      {/* Page heading */}
      <div>
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-2 text-xs text-gray-400 hover:text-orange-500 mb-5 transition-colors"
        >
          <ArrowLeft size={15} />
          Back to overview
        </Link>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-orange-50 text-orange-500 rounded-2xl flex items-center justify-center shrink-0">
              <Icon size={27} />
            </div>

            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-gray-900">
                {section.title}
              </h1>

              <p className="text-sm text-gray-500 mt-1">
                {section.description}
              </p>
            </div>
          </div>

          {/* Visit Store button - only appears on My Store */}
          {sectionKey === "store" && (
            <Link
              to={publicStoreUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold rounded-xl transition-colors shadow-sm"
            >
              <ExternalLink size={16} />
              Visit My Store
            </Link>
          )}
        </div>
      </div>

      {/* Main content */}
      <div className="bg-white border border-gray-100 rounded-2xl p-6 md:p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-2 h-2 bg-orange-500 rounded-full" />

          <h2 className="font-bold text-gray-900">
            Available features
          </h2>
        </div>

        {/* Features */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {section.features.map((feature) => (
            <div
              key={feature}
              className="flex items-center gap-3 p-4 rounded-xl bg-gray-50"
            >
              <div className="w-7 h-7 bg-orange-100 text-orange-600 rounded-lg flex items-center justify-center text-xs shrink-0">
                ✓
              </div>

              <p className="text-sm text-gray-700">
                {feature}
              </p>
            </div>
          ))}
        </div>

        {/* Development placeholder */}
        <div className="mt-8 py-12 px-5 border border-dashed border-gray-200 rounded-xl text-center">
          <div className="w-12 h-12 rounded-full bg-orange-50 text-orange-500 flex items-center justify-center mx-auto mb-3">
            <Icon size={22} />
          </div>

          <h3 className="font-semibold text-gray-800">
            {section.title} management
          </h3>

          <p className="text-sm text-gray-400 mt-2 max-w-sm mx-auto">
            This section is ready for development. We'll connect it to your
            MineYu Supabase database next.
          </p>
        </div>
      </div>
    </div>
  );
}

export default DashboardSectionPage;
