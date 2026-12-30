import type { Metadata } from "next"
import InfoPage from "@/components/shared/InfoPage"

export const metadata: Metadata = {
  title: "About PixelMart",
  description: "Learn about PixelMart's digital marketplace for creators.",
}

export default function AboutPage() {
  return (
    <InfoPage
      eyebrow="About PixelMart"
      title="A marketplace built for digital creators"
      intro="PixelMart brings independent creators and people looking for useful digital assets together in one place."
    >
      <section>
        <h2 className="text-lg font-bold text-slate-900">
          Discover and create
        </h2>
        <p className="mt-2">
          Explore design resources, templates, code, graphics, and other digital
          products. Sellers can publish listings, follow their sales, and manage
          their creator profiles.
        </p>
      </section>
      <section>
        <h2 className="text-lg font-bold text-slate-900">A reviewed catalog</h2>
        <p className="mt-2">
          New product submissions are reviewed before appearing in the public
          marketplace. Product reviews are tied to completed purchases, helping
          shoppers make informed choices.
        </p>
      </section>
    </InfoPage>
  )
}
