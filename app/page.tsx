import HeroSection from "@/components/home/HeroSection"
import FeaturedShowcaseSection from "@/components/home/FeaturedShowcaseSection"
import FeaturedProductsSection from "@/components/home/FeaturedProductsSection"
import FeaturedCreatorsSection from "@/components/home/FeaturedCreatorsSection"
import CustomerReviewsSection from "@/components/home/CustomerReviewsSection"
import WhyChooseSection from "@/components/home/WhyChooseSection"
import HowItWorksSection from "@/components/home/HowItWorksSection"
import Footer from "@/components/shared/Footer"

export default function HomePage() {
  return (
    <main>
      <HeroSection />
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
