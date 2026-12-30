import { Geist, Geist_Mono } from "next/font/google"

import "./globals.css"
import "react-toastify/dist/ReactToastify.css"
import { ToastContainer } from "react-toastify"
import { ThemeProvider } from "@/components/theme-provider"
import { cn } from "@/lib/utils"
import SiteChrome from "@/components/shared/SiteChrome"
import FloatingAIChat from "@/components/shared/FloatingAIChat"
import { CartProvider } from "@/context/CartContext"

const geist = Geist({ subsets: ["latin"], variable: "--font-sans" })

const fontMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
})

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(
        "antialiased",
        fontMono.variable,
        "font-sans",
        geist.variable
      )}
    >
      <body>
        <ThemeProvider>
          <CartProvider>
            <SiteChrome>{children}</SiteChrome>
            <FloatingAIChat />
            <ToastContainer
              position="top-right"
              autoClose={3500}
              newestOnTop
              closeOnClick
              pauseOnHover
              theme="colored"
            />
          </CartProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
