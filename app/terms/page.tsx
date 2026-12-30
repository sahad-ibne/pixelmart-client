import type { Metadata } from "next"
import InfoPage from "@/components/shared/InfoPage"

export const metadata: Metadata = {
  title: "Terms & Conditions | PixelMart",
  description: "Terms for buyers and sellers using PixelMart.",
}

export default function TermsPage() {
  return (
    <InfoPage
      eyebrow="Legal"
      title="Terms & Conditions"
      intro="These terms describe the basic responsibilities for using PixelMart as a buyer or seller."
    >
      <section>
        <h2 className="text-lg font-bold text-slate-900">Accounts</h2>
        <p className="mt-2">
          Keep your account information accurate and protect your sign-in
          credentials. You are responsible for activity performed through your
          account.
        </p>
      </section>
      <section>
        <h2 className="text-lg font-bold text-slate-900">Seller listings</h2>
        <p className="mt-2">
          Sellers must have the rights needed to offer their products and must
          provide accurate listing details. Listings are subject to review and
          may be declined or removed if they do not meet marketplace
          requirements.
        </p>
      </section>
      <section>
        <h2 className="text-lg font-bold text-slate-900">Purchases</h2>
        <p className="mt-2">
          A digital download becomes available after payment is confirmed.
          Purchase access is associated with the buyer account used at checkout.
          Buyers must follow the license terms applicable to each product and
          may not redistribute a product unless its license explicitly permits
          it.
        </p>
      </section>
      <section>
        <h2 className="text-lg font-bold text-slate-900">Support</h2>
        <p className="mt-2">
          For questions about these terms or a listing, contact
          support@pixelmart.io.
        </p>
      </section>
    </InfoPage>
  )
}
