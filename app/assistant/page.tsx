import type { Metadata } from "next"
import AIProductRecommendations from "@/components/home/AIProductRecommendations"

export const metadata: Metadata = {
  title: "AI Shopping Assistant | PixelMart",
  description:
    "Chat with PixelMart's AI Shopping Assistant to find digital products for your project.",
}

export default function AssistantPage() {
  return (
    <main>
      <AIProductRecommendations />
    </main>
  )
}
