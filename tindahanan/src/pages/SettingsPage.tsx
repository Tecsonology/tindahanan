
import { Link } from "react-router";
import {
  ArrowRight,
  UserRound,
  ShieldCheck,
  Store,
  Crown,
  Settings2,
  MessageCircle
} from "lucide-react";

import { useDashboardStore } from "../components/dashboard/DashboardStoreContext";

export default function SettingsPage() {
  const {
    accountPlan,
    subscriptionStatus,
    ownedStoreCount,
    storeLimit,
    remainingStoreSlots,
    subscriptionLoading,
  } = useDashboardStore();

  const planName =
    accountPlan.charAt(0).toUpperCase() + accountPlan.slice(1);

  const settingsSections = [
    {
      title: "Subscription",
      description:
        "Manage your MineYu plan, subscription status, and store limits.",
      icon: Crown,
      href: "/dashboard/settings/subscription",
      color: "bg-amber-100 text-amber-700",
    },
    {
      title: "My Account",
      description:
        "Update your personal information, email address, and password.",
      icon: UserRound,
      href: "/dashboard/settings/account",
      color: "bg-blue-100 text-blue-700",
    },
    {
      title: "Messenger Integration",
      description:
        "Connect your Facebook Page and prepare to receive orders through Messenger.",
      icon: MessageCircle,
      href: "/dashboard/settings/messenger",
      color: "bg-blue-100 text-blue-700",
    },
  ];

  return (
    <div className="space-y-8 pb-10">
      <div>
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <Settings2 size={16} />
          <span>Workspace</span>
          <span>/</span>
          <span className="text-gray-900">Settings</span>
        </div>

        <h1 className="mt-3 text-2xl font-bold text-gray-900">
          Settings
        </h1>

        <p className="mt-1 text-sm text-gray-500">
          Manage your account, subscription, and workspace preferences.
        </p>
      </div>

      {/* Subscription summary */}
      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
        <div className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <div className="rounded-xl bg-amber-100 p-3 text-amber-700">
              <Crown size={24} />
            </div>

            <div>
              <p className="text-sm text-gray-500">
                Current subscription
              </p>

              <h2 className="mt-1 text-xl font-bold text-gray-900">
                {subscriptionLoading ? "Loading..." : `${planName} Plan`}
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                {subscriptionLoading
                  ? "Checking subscription details..."
                  : `${ownedStoreCount} of ${storeLimit} stores used`}
              </p>
            </div>
          </div>

          <Link
            to="/dashboard/settings/subscription"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gray-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-gray-700"
          >
            Manage subscription
            <ArrowRight size={16} />
          </Link>
        </div>

        <div className="border-t border-gray-100 bg-gray-50 px-6 py-4">
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
            <div className="flex items-center gap-2">
              <span className="text-gray-500">Subscription status:</span>
              <span
                className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                  subscriptionStatus === "active"
                    ? "bg-green-100 text-green-700"
                    : "bg-red-100 text-red-700"
                }`}
              >
                {subscriptionStatus}
              </span>
            </div>

            <span className="text-gray-500">
              {subscriptionLoading
                ? "Loading store allowance..."
                : `${remainingStoreSlots} store slots remaining`}
            </span>
          </div>
        </div>
      </div>

      {/* Settings sections */}
      <div>
        <h2 className="text-lg font-bold text-gray-900">
          Account and billing
        </h2>
        <p className="mt-1 text-sm text-gray-500">
          Choose what you want to manage.
        </p>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {settingsSections.map((section) => {
            const Icon = section.icon;

            return (
              <Link
                key={section.title}
                to={section.href}
                className="group rounded-2xl border border-gray-200 bg-white p-6 transition hover:border-gray-300 hover:shadow-sm"
              >
                <div className="flex items-start justify-between">
                  <div className={`rounded-xl p-3 ${section.color}`}>
                    <Icon size={23} />
                  </div>

                  <ArrowRight
                    size={19}
                    className="text-gray-400 transition group-hover:translate-x-1 group-hover:text-gray-900"
                  />
                </div>

                <h3 className="mt-5 font-bold text-gray-900">
                  {section.title}
                </h3>

                <p className="mt-2 text-sm leading-6 text-gray-500">
                  {section.description}
                </p>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Workspace information */}
      <div className="rounded-2xl border border-gray-200 bg-white p-6">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-gray-100 p-3 text-gray-600">
            <Store size={22} />
          </div>

          <div>
            <h2 className="font-bold text-gray-900">
              Workspace settings
            </h2>
            <p className="mt-1 text-sm leading-6 text-gray-500">
              Store-specific settings, products, orders, and business
              information can be managed from their respective dashboard
              sections.
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-start gap-3 rounded-xl bg-blue-50 p-4 text-sm text-blue-800">
        <ShieldCheck size={19} className="mt-0.5 shrink-0" />
        <p>
          Keep your account information secure. Never share your password
          or account verification codes with anyone.
        </p>
      </div>
    </div>
  );
}
