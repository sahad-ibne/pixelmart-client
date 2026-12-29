import HeroSection from "@/components/home/HeroSection"
import FeaturedShowcaseSection from "@/components/home/FeaturedShowcaseSection"
import FeaturedProductsSection from "@/components/home/FeaturedProductsSection"
import FeaturedCreatorsSection from "@/components/home/FeaturedCreatorsSection"
import CustomerReviewsSection from "@/components/home/CustomerReviewsSection"
import WhyChooseSection from "@/components/home/WhyChooseSection"
import HowItWorksSection from "@/components/home/HowItWorksSection"
import Link from "next/link"
import { ArrowRight, Sparkles } from "lucide-react"
import Footer from "@/components/shared/Footer"

export default function HomePage() {
  return (
    <main>
      <HeroSection />
      <section className="bg-[#f7f7f2] px-4 py-7 sm:px-6 sm:py-9 lg:px-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-5 rounded-2xl bg-[#0b3b42] px-5 py-5 text-[#f7f7f2] sm:flex-row sm:items-center sm:justify-between sm:px-7">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-amber-300">
              <Sparkles className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-bold text-amber-300">
                PixelMart AI Assistant
              </p>
              <h2 className="mt-0.5 text-lg font-extrabold sm:text-xl">
                Need help finding the right digital resource?
              </h2>
              <p className="mt-1 text-sm text-white/75">
                Chat about your project, tools, or budget and get product ideas.
              </p>
            </div>
          </div>
          <Link
            href="/assistant"
            className="inline-flex shrink-0 items-center justify-center gap-2 self-start rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-bold text-[#0b3b42] transition hover:bg-amber-300 sm:self-center"
          >
            Chat with AI
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
      <FeaturedShowcaseSection />
      <FeaturedProductsSection />
      <FeaturedCreatorsSection />
      <CustomerReviewsSection />
      <WhyChooseSection />
      <HowItWorksSection />
      <Footer />
    </main>
  )
}
