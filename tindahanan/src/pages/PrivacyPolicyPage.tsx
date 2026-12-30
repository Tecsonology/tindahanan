
import { Link } from "react-router";
import {
  ArrowLeft,
  ShieldCheck,
  Lock,
  Database,
  MessageCircle,
  CreditCard,
  UserCheck,
} from "lucide-react";

const sections = [
  {
    id: "information",
    title: "1. Information We Collect",
    icon: Database,
    content: (
      <>
        <h3 className="font-semibold text-white">Merchant Account Information</h3>
        <ul>
          <li>Name and email address.</li>
          <li>Account authentication information.</li>
          <li>Store name, description, logo, and business details.</li>
          <li>Store contact information and operating hours.</li>
          <li>Subscription and account-related information.</li>
        </ul>

        <h3 className="font-semibold text-white">Customer and Order Information</h3>
        <p>When customers place orders through a MineYu store, we may collect:</p>
        <ul>
          <li>Customer name and contact number.</li>
          <li>Delivery address, when applicable.</li>
          <li>Products ordered, quantities, and order notes.</li>
          <li>Payment method and order status.</li>
          <li>Order tracking information.</li>
        </ul>

        <h3 className="font-semibold text-white">Technical Information</h3>
        <p>
          We may collect browser and device information, IP addresses,
          authentication logs, diagnostic information, and other technical
          information needed to operate and secure the platform.
        </p>
      </>
    ),
  },
  {
    id: "messenger",
    title: "2. Facebook and Messenger Integration",
    icon: MessageCircle,
    content: (
      <>
        <p>
          Merchants may voluntarily connect their Facebook Pages to MineYu.
          When authorized, MineYu processes information made available through
          the permissions granted by Facebook.
        </p>
        <p>This information may include:</p>
        <ul>
          <li>Facebook Page ID and Page name.</li>
          <li>Facebook authorization and Page access tokens.</li>
          <li>Messenger sender identifiers.</li>
          <li>Incoming and outgoing message content.</li>
          <li>Conversation information needed to provide the Messenger inbox.</li>
        </ul>
        <p>
          Page access tokens are stored in encrypted form. MineYu uses
          Facebook-related information to provide the Messenger integration,
          display conversations, and enable authorized merchants to reply to
          customers.
        </p>
        <p>
          Merchants can disconnect their Facebook Pages through MineYu's
          available settings. They can also manage or revoke permissions
          through their Facebook account settings.
        </p>
        <p>
          MineYu does not sell Facebook user data or use it for unrelated
          advertising.
        </p>
      </>
    ),
  },
  {
    id: "usage",
    title: "3. How We Use Information",
    icon: UserCheck,
    content: (
      <>
        <p>We use collected information to:</p>
        <ul>
          <li>Create and manage merchant accounts.</li>
          <li>Provide store management and online ordering features.</li>
          <li>Process and track customer orders.</li>
          <li>Display order information to authorized merchants.</li>
          <li>Enable Facebook Page connections and Messenger communication.</li>
          <li>Send order-related notifications.</li>
          <li>Facilitate supported payment methods.</li>
          <li>Maintain platform security and prevent unauthorized access.</li>
          <li>Troubleshoot issues and improve our services.</li>
        </ul>
      </>
    ),
  },
  {
    id: "payments",
    title: "4. Payments",
    icon: CreditCard,
    content: (
      <>
        <p>
          MineYu may integrate with third-party payment providers, including
          PayMongo, to facilitate supported payment methods.
        </p>
        <p>
          Payment transactions are handled through the applicable payment
          provider. MineYu may receive transaction references, payment
          statuses, and other information needed to associate payments with
          customer orders.
        </p>
        <p>
          Please review the privacy policies of the relevant payment providers
          for information about their independent data-processing practices.
        </p>
      </>
    ),
  },
  {
    id: "sharing",
    title: "5. Data Sharing and Third-Party Services",
    icon: Database,
    content: (
      <>
        <p>
          MineYu uses third-party services necessary to operate the platform.
          These may include:
        </p>
        <ul>
          <li><strong>Supabase:</strong> Database hosting, authentication, and backend services.</li>
          <li><strong>Vercel:</strong> Website hosting and deployment.</li>
          <li><strong>Meta:</strong> Facebook authorization and Messenger integration.</li>
          <li><strong>PayMongo:</strong> Payment processing, where enabled.</li>
        </ul>
        <p>
          These providers process information according to their respective
          services, agreements, and privacy policies.
        </p>
        <p>
          We may also disclose information when required by law or when
          reasonably necessary to protect the rights, security, and integrity
          of MineYu and its users.
        </p>
        <p>We do not sell personal information to third parties.</p>
      </>
    ),
  },
  {
    id: "security",
    title: "6. Data Storage and Security",
    icon: Lock,
    content: (
      <>
        <p>
          MineYu uses reasonable technical and organizational safeguards to
          protect information against unauthorized access, alteration,
          disclosure, or destruction.
        </p>
        <p>These safeguards may include:</p>
        <ul>
          <li>Authentication and access controls.</li>
          <li>Database security policies.</li>
          <li>Encryption of sensitive integration credentials.</li>
          <li>Secure communication over HTTPS.</li>
          <li>Monitoring and technical safeguards.</li>
        </ul>
        <p>
          However, no online platform or electronic storage method can
          guarantee absolute security.
        </p>
      </>
    ),
  },
  {
    id: "retention",
    title: "7. Data Retention and Deletion",
    icon: Database,
    content: (
      <>
        <p>
          MineYu retains information for as long as reasonably necessary to
          provide its services, maintain accounts, process orders, resolve
          disputes, comply with applicable obligations, and protect platform
          security.
        </p>
        <p>
          Merchants may request account or integration-related data deletion
          by contacting MineYu.
        </p>
        <p>
          Customers who wish to request access to or deletion of information
          associated with an order may contact the relevant merchant or
          MineYu.
        </p>
        <p>
          Certain information may need to be retained where required by law
          or for legitimate security and operational purposes.
        </p>
      </>
    ),
  },
  {
    id: "rights",
    title: "8. Your Privacy Rights",
    icon: UserCheck,
    content: (
      <>
        <p>Depending on applicable laws, you may have the right to:</p>
        <ul>
          <li>Request access to your personal information.</li>
          <li>Request correction of inaccurate information.</li>
          <li>Request deletion, subject to applicable retention requirements.</li>
          <li>Withdraw consent where processing is based on consent.</li>
          <li>Object to or restrict certain processing activities.</li>
          <li>Raise concerns about how your information is handled.</li>
        </ul>
        <p>
          You may contact us using the contact information provided below to
          exercise these rights.
        </p>
      </>
    ),
  },
  {
    id: "cookies",
    title: "9. Cookies and Authentication",
    icon: Lock,
    content: (
      <p>
        MineYu may use cookies, local storage, and similar technologies to
        maintain authentication sessions, remember application settings, and
        support essential platform functionality. Disabling certain browser
        storage technologies may affect the availability of some features.
      </p>
    ),
  },
  {
    id: "children",
    title: "10. Children's Privacy",
    icon: UserCheck,
    content: (
      <p>
        MineYu is intended for merchants and customers who can legally use
        the platform under applicable laws. We do not knowingly collect
        personal information from children in violation of applicable privacy
        requirements. If you believe a child has provided personal information
        improperly, please contact us.
      </p>
    ),
  },
  {
    id: "changes",
    title: "11. Changes to This Privacy Policy",
    icon: ShieldCheck,
    content: (
      <p>
        We may update this Privacy Policy when our services, integrations, or
        legal requirements change. Updated versions will be published on this
        page with a revised effective date.
      </p>
    ),
  },
];

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-[#080d0a] text-stone-300">
      <header className="border-b border-white/10 bg-[#080d0a]/95">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
          <Link to="/" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0d4d2e]">
              <ShieldCheck size={22} className="text-white" />
            </div>
            <span className="text-xl font-bold tracking-tight text-white">
              MineYu
            </span>
          </Link>

          <Link
            to="/"
            className="flex items-center gap-2 text-sm text-stone-400 transition hover:text-white"
          >
            <ArrowLeft size={16} />
            Back to Home
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-5 py-12 sm:py-16">
        <div className="mb-12">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-4 py-2 text-sm text-emerald-400">
            <ShieldCheck size={16} />
            Your privacy matters
          </div>

          <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl">
            Privacy Policy
          </h1>

          <p className="mt-4 max-w-2xl leading-7 text-stone-400">
            This Privacy Policy explains how MineYu collects, uses, stores,
            and protects personal information when merchants and customers
            use our platform.
          </p>

          <p className="mt-5 text-sm text-stone-500">
            Effective Date: December 30, 2026
          </p>
        </div>

        <div className="grid gap-10 lg:grid-cols-[220px_1fr]">
          <aside className="h-fit rounded-2xl border border-white/10 bg-white/[0.03] p-5 lg:sticky lg:top-8">
            <p className="mb-4 text-xs font-bold uppercase tracking-widest text-stone-500">
              On this page
            </p>
            <nav className="flex flex-col gap-3">
              {sections.map((section) => (
                <a
                  key={section.id}
                  href={`#${section.id}`}
                  className="text-sm text-stone-400 transition hover:text-emerald-400"
                >
                  {section.title}
                </a>
              ))}
              <a
                href="#contact"
                className="text-sm text-stone-400 transition hover:text-emerald-400"
              >
                12. Contact Us
              </a>
            </nav>
          </aside>

          <div className="space-y-5">
            <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 sm:p-8">
              <h2 className="mb-4 text-xl font-semibold text-white">
                Introduction
              </h2>
              <p className="leading-7 text-stone-400">
                MineYu ("we", "our", or "us") is a multi-store online ordering
                and management platform that helps merchants manage their
                stores, products, customers, orders, and communications.
              </p>
              <p className="mt-3 leading-7 text-stone-400">
                This Privacy Policy explains how we handle personal information
                when you use MineYu. By using the platform, you acknowledge
                that you have read this policy.
              </p>
            </section>

            {sections.map((section) => {
              const Icon = section.icon;

              return (
                <section
                  key={section.id}
                  id={section.id}
                  className="scroll-mt-8 rounded-2xl border border-white/10 bg-white/[0.03] p-6 sm:p-8"
                >
                  <div className="mb-5 flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400">
                      <Icon size={20} />
                    </div>
                    <h2 className="text-xl font-semibold text-white">
                      {section.title}
                    </h2>
                  </div>

                  <div className="space-y-4 text-sm leading-7 text-stone-400 [&_h3]:mt-5 [&_h3]:text-base [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-6 [&_strong]:text-stone-200">
                    {section.content}
                  </div>
                </section>
              );
            })}

            <section
              id="contact"
              className="scroll-mt-8 rounded-2xl border border-emerald-500/20 bg-emerald-500/[0.05] p-6 sm:p-8"
            >
              <div className="mb-4 flex items-center gap-3">
                <ShieldCheck size={22} className="text-emerald-400" />
                <h2 className="text-xl font-semibold text-white">
                  12. Contact Us
                </h2>
              </div>

              <p className="text-sm leading-7 text-stone-400">
                For privacy questions, data access requests, or deletion
                requests, please contact MineYu.
              </p>

              <div className="mt-5 space-y-2 text-sm">
                <p className="text-stone-300">
                  <strong className="text-white">Platform:</strong> MineYu
                </p>
                <p className="text-stone-300">
                  <strong className="text-white">Website:</strong>{" "}
                  <a
                    href="https://mineyu.vercel.app"
                    className="text-emerald-400 hover:underline"
                  >
                    mineyu.vercel.app
                  </a>
                </p>
                <p className="text-stone-300">
                  <strong className="text-white">Privacy Contact Email:</strong>{" "}
                  <span className="text-amber-400">
                    [Insert your official support email]
                  </span>
                </p>
                <p className="text-stone-300">
                  <strong className="text-white">Business/Operator Name:</strong>{" "}
                  <span className="text-amber-400">
                    [Insert your business or operator name]
                  </span>
                </p>
              </div>
            </section>
          </div>
        </div>

        <footer className="mt-12 border-t border-white/10 pt-7 text-center text-sm text-stone-500">
          © {new Date().getFullYear()} MineYu. All rights reserved.
          <div className="mt-3">
            <Link to="/" className="transition hover:text-emerald-400">
              Back to MineYu
            </Link>
          </div>
        </footer>
      </main>
    </div>
  );
}
