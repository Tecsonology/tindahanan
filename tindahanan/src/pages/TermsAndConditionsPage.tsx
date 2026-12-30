
import { Link } from "react-router";
import { ArrowLeft, FileText } from "lucide-react";

export default function TermsAndConditionsPage() {
  return (
    <div className="min-h-screen bg-[#080d0a] text-stone-300">
      <header className="border-b border-white/10">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-5">
          <Link to="/" className="text-xl font-bold text-white">
            MineYu
          </Link>

          <Link
            to="/"
            className="flex items-center gap-2 text-sm text-stone-400 hover:text-white"
          >
            <ArrowLeft size={16} />
            Back to Home
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-5 py-14">
        <div className="mb-10">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400">
            <FileText size={24} />
          </div>

          <h1 className="text-4xl font-bold text-white">
            Terms and Conditions
          </h1>

          <p className="mt-3 text-sm text-stone-500">
            Effective Date: December 30, 2026
          </p>
        </div>

        <div className="space-y-8 text-sm leading-7 text-stone-400">
          <section>
            <h2 className="mb-3 text-xl font-semibold text-white">
              1. Acceptance of Terms
            </h2>
            <p>
              Welcome to MineYu. These Terms and Conditions govern your
              access to and use of the MineYu platform, website, and
              related services.
            </p>
            <p className="mt-3">
              By creating an account or using MineYu, you agree to
              these Terms and Conditions and our Privacy Policy.
              If you do not agree, you must not use the platform.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-semibold text-white">
              2. About MineYu
            </h2>
            <p>
              MineYu is an online store management and ordering
              platform that allows merchants to create and manage
              digital stores, publish products, receive customer
              orders, monitor order activity, and use supported
              communication and payment integrations.
            </p>
            <p className="mt-3">
              MineYu provides technology and platform services.
              Individual merchants remain responsible for the
              products, services, prices, fulfillment, and customer
              transactions conducted through their stores.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-semibold text-white">
              3. Account Registration and Security
            </h2>
            <ul className="list-disc space-y-2 pl-6">
              <li>You must provide accurate and current registration information.</li>
              <li>You are responsible for maintaining the confidentiality of your account credentials.</li>
              <li>You are responsible for activities performed through your account.</li>
              <li>You must notify MineYu if you suspect unauthorized account access.</li>
              <li>You must not impersonate another person or provide misleading account information.</li>
            </ul>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-semibold text-white">
              4. Merchant Responsibilities
            </h2>
            <p>Merchants using MineYu agree to:</p>
            <ul className="list-disc space-y-2 pl-6">
              <li>Provide accurate store, product, pricing, and availability information.</li>
              <li>Honor legitimate orders and communicate clearly with customers.</li>
              <li>Maintain responsibility for order preparation, delivery, and fulfillment.</li>
              <li>Use customer information only for legitimate business and order-related purposes.</li>
              <li>Comply with applicable laws, permits, and business requirements.</li>
              <li>Ensure that their products and services are lawful.</li>
            </ul>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-semibold text-white">
              5. Customer Orders and Transactions
            </h2>
            <p>
              Orders placed through MineYu stores are transactions
              between customers and the respective merchants.
              Merchants are responsible for confirming, preparing,
              fulfilling, and updating their orders.
            </p>
            <p className="mt-3">
              Product availability, pricing, delivery fees, and
              fulfillment arrangements are determined by the
              respective merchants. Customers should review order
              details before submitting an order.
            </p>
            <p className="mt-3">
              MineYu provides order tracking functionality based
              on information supplied by merchants. Tracking
              information may change as an order progresses.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-semibold text-white">
              6. Payments and Third-Party Services
            </h2>
            <p>
              MineYu may provide integrations with third-party
              payment providers, including PayMongo, and
              communication platforms such as Meta and Messenger.
            </p>
            <p className="mt-3">
              These services are subject to their own terms,
              policies, availability, and technical requirements.
              MineYu is not responsible for independent service
              interruptions or actions taken by third-party
              providers.
            </p>
            <p className="mt-3">
              Merchants are responsible for configuring and
              maintaining their supported payment arrangements.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-semibold text-white">
              7. Subscription Plans and Fees
            </h2>
            <p>
              MineYu may offer different subscription plans with
              varying features, usage limits, and store allowances.
            </p>
            <p className="mt-3">
              Subscription availability, pricing, billing
              arrangements, and plan limitations will be presented
              through the platform where applicable.
            </p>
            <p className="mt-3">
              MineYu may update subscription features and plan
              conditions, subject to applicable legal requirements
              and any applicable notice obligations.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-semibold text-white">
              8. Acceptable Use
            </h2>
            <p>You agree not to:</p>
            <ul className="list-disc space-y-2 pl-6">
              <li>Use MineYu for unlawful, fraudulent, or deceptive activities.</li>
              <li>Upload malicious code or attempt to compromise platform security.</li>
              <li>Access accounts, stores, or information without authorization.</li>
              <li>Abuse, spam, or misuse Messenger and other integrations.</li>
              <li>Infringe the intellectual property or privacy rights of others.</li>
              <li>Interfere with the normal operation of MineYu.</li>
            </ul>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-semibold text-white">
              9. Intellectual Property
            </h2>
            <p>
              MineYu's platform, software, branding, interface,
              and original content are protected by applicable
              intellectual property laws.
            </p>
            <p className="mt-3">
              Merchants retain responsibility for the content,
              images, product information, and materials they
              upload. By uploading content, merchants confirm
              that they have the necessary rights and permissions
              to use it on the platform.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-semibold text-white">
              10. Account Suspension and Termination
            </h2>
            <p>
              MineYu may restrict, suspend, or terminate access
              when reasonably necessary to address violations
              of these Terms, suspected fraud, security threats,
              unlawful activity, or risks to the platform and
              its users.
            </p>
            <p className="mt-3">
              Users may request account closure through the
              available platform support channels, subject to
              applicable data retention and legal requirements.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-semibold text-white">
              11. Service Availability
            </h2>
            <p>
              MineYu aims to maintain reliable platform
              availability but does not guarantee uninterrupted
              or error-free operation.
            </p>
            <p className="mt-3">
              Maintenance, technical problems, third-party
              service interruptions, or circumstances beyond
              our reasonable control may temporarily affect
              platform availability.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-semibold text-white">
              12. Limitation of Responsibility
            </h2>
            <p>
              To the extent permitted by applicable law, MineYu
              is not responsible for disputes arising directly
              from transactions between merchants and customers,
              including product quality, merchant fulfillment,
              delivery arrangements, or merchant-provided
              information.
            </p>
            <p className="mt-3">
              Nothing in these Terms excludes liability that
              cannot lawfully be excluded under applicable law.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-semibold text-white">
              13. Privacy and Personal Information
            </h2>
            <p>
              Your use of MineYu is also governed by our Privacy
              Policy, which explains how personal information
              is collected, used, stored, and protected.
            </p>
            <p className="mt-3">
              Read our{" "}
              <Link
                to="/privacy-policy"
                className="font-semibold text-emerald-400 hover:underline"
              >
                Privacy Policy
              </Link>.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-semibold text-white">
              14. Changes to These Terms
            </h2>
            <p>
              MineYu may update these Terms and Conditions as
              its features, services, or legal requirements
              change. Updated terms will be published on this
              page with a revised effective date.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-semibold text-white">
              15. Governing Law
            </h2>
            <p>
              These Terms and Conditions are intended to be
              governed by the laws of the Republic of the
              Philippines, subject to applicable mandatory
              legal requirements.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-semibold text-white">
              16. Contact Us
            </h2>
            <p>
              For questions about these Terms and Conditions,
              please contact MineYu through its official
              support contact.
            </p>
            <p className="mt-3">
              Website:{" "}
              <a
                href="https://mineyu.vercel.app"
                className="text-emerald-400 hover:underline"
              >
                https://mineyu.vercel.app
              </a>
            </p>
            <p className="mt-2">
              Support Email: [Insert your official support email]
            </p>
            <p className="mt-2">
              Platform Operator: [Insert operator or business name]
            </p>
          </section>
        </div>

        <footer className="mt-14 border-t border-white/10 pt-6 text-center text-sm text-stone-500">
          © {new Date().getFullYear()} MineYu. All rights reserved.
        </footer>
      </main>
    </div>
  );
}
