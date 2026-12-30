import type { Metadata } from "next"
import InfoPage from "@/components/shared/InfoPage"

export const metadata: Metadata = {
  title: "Digital Product Licenses | PixelMart",
  description: "License guidance for digital products purchased on PixelMart.",
}

export default function LicensesPage() {
  return (
    <InfoPage
      eyebrow="Legal"
      title="Digital Product Licenses"
      intro="Digital products remain the intellectual property of their respective creators unless a product's license says otherwise."
    >
      <section>
        <h2 className="text-lg font-bold text-slate-900">
          Check product-specific terms
        </h2>
        <p className="mt-2">
          Review the listing and any license information provided by the seller
          before purchasing. A purchase grants only the rights stated for that
          product; it does not automatically transfer copyright or ownership.
        </p>
      </section>
      <section>
        <h2 className="text-lg font-bold text-slate-900">
          Do not assume redistribution rights
        </h2>
        <p className="mt-2">
          Unless the applicable license explicitly allows it, do not resell,
          redistribute, or share the original downloadable files. If a listing
          does not clearly explain permitted use, ask the seller or contact
          PixelMart support before relying on a particular use.
        </p>
      </section>
    </InfoPage>
  )
}
