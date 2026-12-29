"use client"

import type { FormEvent } from "react"
import { useRouter } from "next/navigation"
import { Search } from "lucide-react"

interface ProductSearchProps {
  initialValue?: string
  placeholder?: string
  buttonText?: string
  className?: string
  onSearch?: (keyword: string) => void
}

export default function ProductSearch({
  initialValue = "",
  placeholder = "Search products...",
  buttonText = "Search",
  className = "",
  onSearch,
}: ProductSearchProps) {
  const router = useRouter()

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const keyword = String(formData.get("q") || "").trim()

    if (onSearch) {
      onSearch(keyword)
      return
    }

    const params = new URLSearchParams()
    if (keyword) params.set("q", keyword)
    const query = params.toString()
    router.push(query ? `/products?${query}` : "/products")
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={`flex w-full items-center rounded-xl border border-slate-200 bg-[#fafaf7] p-1.5 ${className}`}
    >
      <Search className="ml-2 h-4 w-4 shrink-0 text-slate-400" />
      <input
        key={initialValue}
        name="q"
        defaultValue={initialValue}
        placeholder={placeholder}
        aria-label="Search products"
        className="min-w-0 flex-1 px-2 py-2 text-sm text-slate-900 outline-none"
      />
      <button
        type="submit"
        className="rounded-lg bg-[#0b3b42] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#092f35]"
      >
        {buttonText}
      </button>
    </form>
  )
}
