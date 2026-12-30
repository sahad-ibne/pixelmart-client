import type { Metadata } from "next"
import InfoPage from "@/components/shared/InfoPage"

export const metadata: Metadata = {
  title: "Privacy Policy | PixelMart",
  description: "How PixelMart handles account and marketplace information.",
}

export default function PrivacyPage() {
  return (
    <InfoPage
      eyebrow="Legal"
      title="Privacy Policy"
      intro="This policy summarizes the information used to provide PixelMart's marketplace features."
    >
      <section>
        <h2 className="text-lg font-bold text-slate-900">
          Information used by PixelMart
        </h2>
        <p className="mt-2">
          PixelMart uses account details and profile information to operate your
          account. Product listings, purchase records, download activity, and
          reviews are used to provide marketplace, seller, and buyer features.
        </p>
      </section>
      <section>
        <h2 className="text-lg font-bold text-slate-900">Payments</h2>
        <p className="mt-2">
          Checkout is provided by Stripe. PixelMart receives payment and order
          status needed to confirm purchases; payment-card details are handled
          by Stripe rather than stored in PixelMart product records.
        </p>
      </section>
      <section>
        <h2 className="text-lg font-bold text-slate-900">
          Public marketplace information
        </h2>
        <p className="mt-2">
          Approved listings and public seller profile details may be visible to
          other visitors. Reviews may be displayed with the reviewer name
          associated with the account.
        </p>
      </section>
      <section>
        <h2 className="text-lg font-bold text-slate-900">
          Questions or requests
        </h2>
        <p className="mt-2">
          For questions about your account information, contact{" "}
          <a
            href="mailto:support@pixelmart.io"
            className="font-semibold text-[#0b3b42] underline"
          >
            support@pixelmart.io
          </a>
          .
        </p>
      </section>
    </InfoPage>
  )
}
