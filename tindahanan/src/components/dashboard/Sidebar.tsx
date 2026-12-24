import { NavLink, useNavigate } from "react-router";
import {
  LayoutDashboard,
  Store,
  Package,
  Tags,
  ShoppingCart,
  Users,
  ChartNoAxesCombined,
  Settings,
  Plus,
  X,
} from "lucide-react";

import StoreSelector from "./StoreSelector";

interface DashboardSidebarProps {
  open: boolean;
  onClose: () => void;
}

const navigation = [
  {
    title: "WORKSPACE",
    items: [
      { name: "Overview", path: "/dashboard", icon: LayoutDashboard },
      { name: "My Store", path: "/dashboard/store", icon: Store },
    ],
  },
  {
    title: "MANAGEMENT",
    items: [
      { name: "Products", path: "/dashboard/products", icon: Package },
      { name: "Categories", path: "/dashboard/categories", icon: Tags },
      { name: "Orders", path: "/dashboard/orders", icon: ShoppingCart },
      { name: "Customers", path: "/dashboard/customers", icon: Users },
    ],
  },
  {
    title: "BUSINESS",
    items: [
      { name: "Analytics", path: "/dashboard/analytics", icon: ChartNoAxesCombined },
      { name: "Settings", path: "/dashboard/settings", icon: Settings },
    ],
  },
];

function DashboardSidebar({ open, onClose }: DashboardSidebarProps) {
  const navigate = useNavigate();

  return (
    <>
      {/* MOBILE OVERLAY */}
      {open && (
        <div
          className="fixed inset-0 bg-black/40 z-40 md:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-[270px] bg-white border-r border-gray-100 flex flex-col transition-transform duration-300 ${
          open ? "translate-x-0" : "-translate-x-full"
        } md:translate-x-0`}
      >
        {/* BRAND */}
        <div className="h-[78px] px-6 flex items-center justify-between border-b border-gray-100">
          <NavLink to="/dashboard" className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-500 flex items-center justify-center text-white font-black text-xl">
              M
            </div>

            <span className="text-[23px] font-extrabold tracking-tight">
              Mine<span className="text-orange-500">Yu</span>
            </span>
          </NavLink>

          <button
            onClick={onClose}
            className="md:hidden text-gray-400 hover:text-gray-900"
            aria-label="Close sidebar"
          >
            <X size={21} />
          </button>
        </div>

        {/* STORE SELECTOR */}
        <div className="px-4 pt-5">
          <StoreSelector />
        </div>

        {/* NAVIGATION */}
        <nav className="flex-1 overflow-y-auto px-4 py-7 space-y-7">
          {navigation.map((group) => (
            <div key={group.title}>
              <p className="px-3 mb-3 text-[10px] font-bold tracking-[0.16em] text-gray-400">
                {group.title}
              </p>

              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;

                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      end={item.path === "/dashboard"}
                      onClick={onClose}
                      className={({ isActive }) =>
                        `flex items-center gap-3 px-3 py-3 rounded-xl text-[13px] transition-all ${
                          isActive
                            ? "bg-orange-50 text-orange-600 font-semibold"
                            : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"
                        }`
                      }
                    >
                      <Icon size={18} strokeWidth={1.8} />
                      {item.name}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* BOTTOM */}
        <div className="p-4 border-t border-gray-100">
          <div className="bg-orange-50 rounded-xl p-4 mb-4">
            <p className="text-sm font-bold text-gray-900">
              Grow your business
            </p>

            <p className="text-xs text-gray-500 mt-1 leading-relaxed">
              Explore MineYu features and grow your online store.
            </p>
          </div>

          <button
            onClick={() => navigate("/createStore")}
            className="w-full flex items-center justify-center gap-2 bg-orange-500 hover:bg-orange-600 text-white rounded-xl py-3 text-sm font-semibold transition"
          >
            <Plus size={17} />
            Create New Store
          </button>
        </div>
      </aside>
    </>
  );
}

export default DashboardSidebar;
