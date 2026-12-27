import HeroSection from "@/components/home/HeroSection"
import FeaturedShowcaseSection from "@/components/home/FeaturedShowcaseSection"
import FeaturedProductsSection from "@/components/home/FeaturedProductsSection"
import FeaturedCreatorsSection from "@/components/home/FeaturedCreatorsSection"

export default function HomePage() {
  return (
    <main>
      <HeroSection />
      <FeaturedShowcaseSection />
      <FeaturedProductsSection />
      <FeaturedCreatorsSection />
    </main>
  )
}
