"use client"

import { useState } from "react"
import { usePathname } from "next/navigation"
import { AnimatePresence, motion } from "framer-motion"
import { Sparkles, X } from "lucide-react"
import { AIChatWidget } from "@/components/home/AIProductRecommendations"

export default function FloatingAIChat() {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)

  // Hide on dashboard workspaces and the dedicated full-page /assistant route
  if (
    pathname.startsWith("/dashboard") ||
    pathname === "/assistant" ||
    pathname.startsWith("/assistant/")
  ) {
    return null
  }

  return (
    <div className="fixed right-5 bottom-5 z-50 flex flex-col items-end gap-3 sm:right-6 sm:bottom-6">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.95 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="origin-bottom-right"
          >
            <AIChatWidget onClose={() => setOpen(false)} />
          </motion.div>
        )}
      </AnimatePresence>

      <div className="group relative flex items-center">
        {!open && (
          <span className="pointer-events-none mr-3 hidden rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold whitespace-nowrap text-slate-800 opacity-0 shadow-md transition group-hover:opacity-100 sm:inline-block">
            Ask AI Assistant
          </span>
        )}

        <motion.button
          type="button"
          whileHover={{ scale: 1.06 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setOpen((prev) => !prev)}
          aria-label={open ? "Close AI Assistant" : "Open AI Assistant"}
          className="relative flex h-14 w-14 cursor-pointer items-center justify-center rounded-full bg-[#0b3b42] text-amber-300 shadow-[0_12px_32px_rgba(11,59,66,0.38)] ring-2 ring-white transition hover:bg-[#092f35]"
        >
          {open ? (
            <X className="h-6 w-6 text-white" />
          ) : (
            <>
              <Sparkles className="h-6 w-6" />
              <span className="absolute -top-0.5 -right-0.5 flex h-3.5 w-3.5 items-center justify-center">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-300 opacity-70" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-amber-400 ring-2 ring-[#0b3b42]" />
              </span>
            </>
          )}
        </motion.button>
      </div>
    </div>
  )
}
