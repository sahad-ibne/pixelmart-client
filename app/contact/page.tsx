import type { Metadata } from "next"
import Link from "next/link"
import { Mail, MapPin } from "lucide-react"
import InfoPage from "@/components/shared/InfoPage"

export const metadata: Metadata = {
  title: "Contact PixelMart",
  description: "Contact PixelMart support.",
}

export default function ContactPage() {
  return (
    <InfoPage
      eyebrow="Contact"
      title="How can we help?"
      intro="For help with your account, a purchase, or a seller listing, contact the PixelMart support team."
    >
      <section className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-[#f7f7f2] p-5">
          <Mail className="h-5 w-5 text-amber-600" />
          <h2 className="mt-3 font-bold text-slate-900">Email support</h2>
          <Link
            href="mailto:support@pixelmart.io"
            className="mt-1 inline-block font-semibold text-[#0b3b42] hover:underline"
          >
            support@pixelmart.io
          </Link>
        </div>
        <div className="rounded-xl border border-slate-200 bg-[#f7f7f2] p-5">
          <MapPin className="h-5 w-5 text-amber-600" />
          <h2 className="mt-3 font-bold text-slate-900">Location</h2>
          <p className="mt-1">Chattogram, Bangladesh</p>
        </div>
      </section>
      <p>
        When writing about an order, include the email address used for the
        purchase and the order details. Do not send passwords or payment-card
        information by email.
      </p>
    </InfoPage>
  )
}
