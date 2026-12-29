"use client"

import Image from "next/image"
import Link from "next/link"
import { useEffect, useRef, useState } from "react"
import type { FormEvent } from "react"
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  Maximize2,
  PackageSearch,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  UserRound,
  X,
} from "lucide-react"

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1"
const SERVER_ORIGIN = API_URL.replace(/\/api\/v1\/?$/, "")
const MAX_MESSAGE_LENGTH = 1000
const MAX_HISTORY_ITEMS = 12

export interface ProductRecommendation {
  _id: string
  title: string
  category: string
  shortDescription: string
  regularPrice: number
  discountPrice?: number
  thumbnail: string
  averageRating: number
  totalReviews: number
  salesCount: number
  reason: string
}

interface ChatMessage {
  id: string
  role: "user" | "assistant"
  content: string
  timestamp: string
  products?: ProductRecommendation[]
  retryMessageId?: string
}

const STARTER_PROMPTS = [
  {
    label: "SaaS Dashboard",
    prompt: "I am building a SaaS dashboard. What should I buy?",
  },
  {
    label: "Under $30",
    prompt: "Suggest great digital products under $30.",
  },
  {
    label: "3D & Visuals",
    prompt: "I need 3D assets or icons for a product launch.",
  },
  {
    label: "Next.js Starter",
    prompt: "Recommend a Next.js template or code starter kit.",
  },
]

function formatNow() {
  return new Date().toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  })
}

function createWelcomeMessage(): ChatMessage {
  return {
    id: "welcome",
    role: "assistant",
    content:
      "Hi! Tell me what you’re building, your preferred tools, or your budget — I’ll recommend the best matching digital assets from PixelMart.",
    timestamp: formatNow(),
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function isProductRecommendation(
  value: unknown
): value is ProductRecommendation {
  if (!isRecord(value)) return false
  return (
    typeof value._id === "string" &&
    typeof value.title === "string" &&
    typeof value.category === "string" &&
    typeof value.shortDescription === "string" &&
    typeof value.regularPrice === "number" &&
    (value.discountPrice === undefined ||
      typeof value.discountPrice === "number") &&
    typeof value.thumbnail === "string" &&
    typeof value.averageRating === "number" &&
    typeof value.totalReviews === "number" &&
    typeof value.salesCount === "number" &&
    typeof value.reason === "string"
  )
}

function resolveAssetUrl(path: string) {
  if (/^https?:\/\//i.test(path)) return path
  return `${SERVER_ORIGIN}${path.startsWith("/") ? path : `/${path}`}`
}

function TypingIndicator() {
  return (
    <div className="flex items-start gap-2.5">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#0b3b42] text-amber-300 shadow-xs">
        <Bot className="h-4 w-4" />
      </span>
      <div
        className="flex items-center gap-2.5 rounded-2xl rounded-tl-md border border-slate-200/80 bg-white px-4 py-3 text-xs font-medium text-slate-500 shadow-xs"
        role="status"
      >
        <span className="flex items-center gap-1">
          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#0b3b42] [animation-delay:-0.3s]" />
          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#0b3b42] [animation-delay:-0.15s]" />
          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#0b3b42]" />
        </span>
        <span>Finding the best matches…</span>
      </div>
    </div>
  )
}

function RecommendationCard({
  product,
  compact = false,
  onNavigate,
}: {
  product: ProductRecommendation
  compact?: boolean
  onNavigate?: () => void
}) {
  const [imageError, setImageError] = useState(false)
  const hasDiscount =
    typeof product.discountPrice === "number" &&
    product.discountPrice >= 0 &&
    product.discountPrice < product.regularPrice
  const price = hasDiscount
    ? (product.discountPrice as number)
    : product.regularPrice
  const savingsPercent =
    hasDiscount && product.regularPrice > 0
      ? Math.round(((product.regularPrice - price) / product.regularPrice) * 100)
      : 0

  return (
    <article
      className={`group overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs transition hover:border-[#0b3b42]/30 hover:shadow-md ${
        compact ? "w-full" : "w-full max-w-[440px]"
      }`}
    >
      <div className="flex items-center gap-3 p-3">
        <div
          className={`relative shrink-0 overflow-hidden rounded-xl bg-slate-100 ${
            compact ? "h-14 w-16" : "h-18 w-24"
          }`}
        >
          {product.thumbnail && !imageError ? (
            <Image
              src={resolveAssetUrl(product.thumbnail)}
              alt={product.title}
              fill
              unoptimized
              sizes={compact ? "64px" : "96px"}
              onError={() => setImageError(true)}
              className="object-cover transition duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full items-center justify-center bg-[#0b3b42]/5 text-[#0b3b42]">
              <PackageSearch className="h-5 w-5" />
            </div>
          )}
          {hasDiscount && (
            <span className="absolute top-1.5 left-1.5 rounded-full bg-amber-400 px-1.5 py-0.5 text-[9px] font-bold text-slate-950">
              -{savingsPercent}%
            </span>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-bold tracking-wide text-[#0b5a63] uppercase">
            {product.category}
          </p>
          <p className="mt-0.5 truncate text-xs font-extrabold text-slate-900 group-hover:text-[#0b3b42]">
            {product.title}
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
            <span className="text-xs font-black text-[#0b3b42]">
              ${Number(price).toFixed(2)}
            </span>
            {hasDiscount && (
              <span className="text-[10px] text-slate-400 line-through">
                ${Number(product.regularPrice).toFixed(2)}
              </span>
            )}
            <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-slate-600">
              <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
              {product.averageRating > 0
                ? product.averageRating.toFixed(1)
                : "New"}
              {product.totalReviews > 0 && (
                <span className="text-slate-400">({product.totalReviews})</span>
              )}
            </span>
          </div>
        </div>

        <Link
          href={`/products/${product._id}`}
          onClick={onNavigate}
          aria-label={`View ${product.title}`}
          className="inline-flex h-8 shrink-0 items-center gap-1 rounded-xl bg-[#0b3b42] px-2.5 text-[11px] font-bold text-white transition hover:bg-[#092f35]"
        >
          {!compact && <span>View</span>}
          <ArrowRight className="h-3.5 w-3.5 text-amber-300" />
        </Link>
      </div>
      <p className="border-t border-slate-100 bg-slate-50/60 px-3 py-2 text-[11px] leading-relaxed text-slate-600">
        {product.reason}
      </p>
    </article>
  )
}

function useShoppingChat() {
  const [draft, setDraft] = useState("")
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    createWelcomeMessage(),
  ])
  const [loading, setLoading] = useState(false)
  const [activeRetryId, setActiveRetryId] = useState<string | null>(null)
  const controllerRef = useRef<AbortController | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => () => controllerRef.current?.abort(), [])

  const resetChat = () => {
    controllerRef.current?.abort()
    setLoading(false)
    setActiveRetryId(null)
    setDraft("")
    setMessages([createWelcomeMessage()])
    inputRef.current?.focus()
  }

  const sendMessage = async (rawMessage: string, retryMessageId?: string) => {
    const message = rawMessage.trim()
    if (!message || message.length > MAX_MESSAGE_LENGTH || loading) {
      return
    }

    const history = messages
      .filter((item) => !item.retryMessageId)
      .filter((item) => item.id !== retryMessageId)
      .slice(-MAX_HISTORY_ITEMS)
      .map(({ role, content, products }) => ({
        role,
        content:
          role === "assistant" && products?.length
            ? `${content}\nRecommended products: ${products
                .map((product) => `${product.title} (${product._id})`)
                .join("; ")}`.slice(0, 2000)
            : content,
      }))

    const userMessageId = retryMessageId || crypto.randomUUID()
    if (!retryMessageId) {
      setMessages((current) => [
        ...current,
        {
          id: userMessageId,
          role: "user",
          content: message,
          timestamp: formatNow(),
        },
      ])
    } else {
      setMessages((current) =>
        current.filter((item) => item.retryMessageId !== retryMessageId)
      )
    }

    controllerRef.current?.abort()
    const controller = new AbortController()
    controllerRef.current = controller
    setActiveRetryId(null)
    setDraft("")
    setLoading(true)

    try {
      const response = await fetch(`${API_URL}/ai/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, history }),
        signal: controller.signal,
      })
      const payload: unknown = await response.json().catch(() => null)

      if (!response.ok) {
        const errorMessage =
          isRecord(payload) && typeof payload.message === "string"
            ? payload.message
            : "The shopping assistant couldn't respond just now. Please try again."
        throw new Error(errorMessage)
      }

      if (!isRecord(payload) || !isRecord(payload.data)) {
        throw new Error(
          "The shopping assistant returned an incomplete response."
        )
      }

      const data = payload.data
      const reply = data.reply
      const rawRecommendations = data.recommendedProducts
      if (typeof reply !== "string" || !Array.isArray(rawRecommendations)) {
        throw new Error(
          "The shopping assistant returned an incomplete response."
        )
      }
      const recommendedProducts = rawRecommendations.filter(
        isProductRecommendation
      )
      if (recommendedProducts.length !== rawRecommendations.length) {
        throw new Error("The shopping assistant returned invalid products.")
      }

      setMessages((current) => [
        ...current,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: reply,
          timestamp: formatNow(),
          products: recommendedProducts,
        },
      ])
    } catch (requestError) {
      if (controller.signal.aborted) return
      const errorMessage =
        requestError instanceof Error
          ? requestError.message
          : "The shopping assistant couldn't respond just now. Please try again."
      setMessages((current) => [
        ...current,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: errorMessage,
          timestamp: formatNow(),
          retryMessageId: userMessageId,
        },
      ])
      setActiveRetryId(userMessageId)
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false)
        inputRef.current?.focus()
      }
    }
  }

  return {
    draft,
    setDraft,
    messages,
    loading,
    activeRetryId,
    inputRef,
    resetChat,
    sendMessage,
  }
}

export function AIChatWidget({ onClose }: { onClose: () => void }) {
  const {
    draft,
    setDraft,
    messages,
    loading,
    activeRetryId,
    inputRef,
    resetChat,
    sendMessage,
  } = useShoppingChat()
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [messages, loading])

  useEffect(() => {
    inputRef.current?.focus()
  }, [inputRef])

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    void sendMessage(draft)
  }

  return (
    <div className="flex h-[540px] max-h-[calc(100vh-7rem)] w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-[0_24px_70px_rgba(11,59,66,0.22)] sm:w-[400px]">
      {/* Header */}
      <div className="flex items-center gap-3 bg-[#0b3b42] px-4 py-3.5 text-white">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15 text-amber-300">
          <Sparkles className="h-4.5 w-4.5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold">PixelMart AI</p>
          <p className="flex items-center gap-1.5 text-[11px] text-emerald-200">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Catalog Assistant
          </p>
        </div>
        <button
          type="button"
          onClick={resetChat}
          title="New chat"
          aria-label="Start new chat"
          className="cursor-pointer rounded-lg p-1.5 text-white/75 transition hover:bg-white/10 hover:text-white"
        >
          <RotateCcw className="h-4 w-4" />
        </button>
        <Link
          href="/assistant"
          onClick={onClose}
          title="Open full page"
          aria-label="Open full assistant page"
          className="rounded-lg p-1.5 text-white/75 transition hover:bg-white/10 hover:text-white"
        >
          <Maximize2 className="h-4 w-4" />
        </Link>
        <button
          type="button"
          onClick={onClose}
          title="Close chat"
          aria-label="Close AI assistant"
          className="cursor-pointer rounded-lg p-1.5 text-white/75 transition hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Messages */}
      <div
        ref={scrollRef}
        className="flex-1 space-y-3.5 overflow-y-auto bg-[#fafaf7] px-3.5 py-4"
        aria-live="polite"
      >
        {messages.map((item) => (
          <div
            key={item.id}
            className={`flex gap-2 ${
              item.role === "user" ? "justify-end" : "justify-start"
            }`}
          >
            {item.role === "assistant" && (
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#0b3b42] text-amber-300">
                <Bot className="h-3.5 w-3.5" />
              </span>
            )}
            <div
              className={`flex max-w-[85%] flex-col gap-2 ${
                item.role === "user" ? "items-end" : "items-start"
              }`}
            >
              <div
                className={`rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                  item.role === "user"
                    ? "rounded-tr-sm bg-[#0b3b42] text-white"
                    : item.retryMessageId
                      ? "rounded-tl-sm border border-rose-200 bg-rose-50 text-rose-800"
                      : "rounded-tl-sm border border-slate-200/80 bg-white text-slate-700 shadow-xs"
                }`}
              >
                <p className="whitespace-pre-wrap">{item.content}</p>
                {item.retryMessageId === activeRetryId && (
                  <button
                    type="button"
                    onClick={() =>
                      void sendMessage(
                        messages.find((m) => m.id === item.retryMessageId)
                          ?.content || "",
                        item.retryMessageId
                      )
                    }
                    className="mt-2 inline-flex cursor-pointer items-center gap-1 rounded-lg border border-rose-300 bg-white px-2.5 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-50"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Try again
                  </button>
                )}
              </div>
              {item.products?.map((product) => (
                <RecommendationCard
                  key={product._id}
                  product={product}
                  compact
                  onNavigate={onClose}
                />
              ))}
            </div>
          </div>
        ))}

        {loading && <TypingIndicator />}

        {messages.length === 1 && !loading && (
          <div className="space-y-1.5 pt-1 pl-9">
            <p className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
              Try asking
            </p>
            <div className="flex flex-wrap gap-1.5">
              {STARTER_PROMPTS.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => void sendMessage(item.prompt)}
                  className="cursor-pointer rounded-full border border-[#0b3b42]/15 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#0b3b42] transition hover:border-[#0b3b42]/40 hover:bg-[#0b3b42]/5"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Composer */}
      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 border-t border-slate-100 bg-white p-3"
      >
        <input
          ref={inputRef}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          maxLength={MAX_MESSAGE_LENGTH}
          placeholder="Ask about assets or budgets…"
          aria-label="Message PixelMart AI"
          className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 outline-none transition focus:border-[#0b3b42] focus:bg-white"
          disabled={loading}
        />
        <button
          type="submit"
          disabled={loading || !draft.trim()}
          aria-label="Send message"
          className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-[#0b3b42] text-white transition hover:bg-[#092f35] disabled:cursor-not-allowed disabled:opacity-45"
        >
          <Send className="h-3.5 w-3.5 text-amber-300" />
        </button>
      </form>
    </div>
  )
}

export default function AIProductRecommendations() {
  const {
    draft,
    setDraft,
    messages,
    loading,
    activeRetryId,
    inputRef,
    resetChat,
    sendMessage,
  } = useShoppingChat()
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [messages, loading])

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    void sendMessage(draft)
  }

  return (
    <section className="relative min-h-[calc(100vh-4rem)] overflow-hidden bg-[#f7f7f2] py-6 sm:py-8">
      <div className="pointer-events-none absolute -top-24 right-0 h-80 w-80 rounded-full bg-amber-200/35 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 left-0 h-80 w-80 rounded-full bg-[#0b3b42]/10 blur-3xl" />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Workspace Sidebar */}
          <aside className="flex flex-col justify-between gap-5 lg:col-span-4">
            <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-[0_12px_35px_rgba(15,23,42,0.05)]">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-[11px] font-bold tracking-wide text-[#0b3b42] uppercase">
                <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                PixelMart AI
              </span>

              <h1 className="mt-4 text-2xl leading-tight font-black tracking-tight text-slate-950 sm:text-3xl">
                Your personal shopping assistant
              </h1>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                Describe what you&apos;re building, your stack, or your budget.
                Get instant recommendations grounded in approved PixelMart
                products.
              </p>

              <div className="mt-6 space-y-2.5">
                <p className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                  Quick Prompts
                </p>
                <div className="grid gap-2">
                  {STARTER_PROMPTS.map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      disabled={loading}
                      onClick={() => void sendMessage(item.prompt)}
                      className="group flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-slate-200/90 bg-[#fafaf7] px-3.5 py-2.5 text-left text-xs font-semibold text-slate-700 transition hover:border-[#0b3b42]/35 hover:bg-white hover:text-[#0b3b42] disabled:opacity-50"
                    >
                      <span className="line-clamp-1">{item.prompt}</span>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-[#0b3b42]" />
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={resetChat}
                className="mt-5 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Start New Chat</span>
              </button>
            </div>

            <div className="hidden rounded-2xl border border-slate-200/80 bg-white/80 p-5 lg:block">
              <p className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                How it helps
              </p>
              <ul className="mt-3 space-y-2.5 text-xs text-slate-600">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  <span>Grounded in real prices &amp; discounts</span>
                </li>
                <li className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-[#0b3b42]" />
                  <span>Only approved marketplace assets</span>
                </li>
                <li className="flex items-center gap-2">
                  <Star className="h-4 w-4 shrink-0 text-amber-500" />
                  <span>Honest ratings &amp; verified review counts</span>
                </li>
              </ul>
            </div>
          </aside>

          {/* Right Main Chat Window */}
          <div className="lg:col-span-8">
            <div className="flex h-[calc(100vh-8.5rem)] min-h-[520px] max-h-[700px] flex-col overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-[0_20px_55px_rgba(15,23,42,0.08)]">
              {/* Chat Header */}
              <div className="flex items-center justify-between gap-3 bg-[#0b3b42] px-5 py-4 text-white">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 text-amber-300 ring-1 ring-white/10">
                    <Bot className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-extrabold">
                      PixelMart Shopping Assistant
                    </p>
                    <p className="mt-0.5 text-xs text-slate-200/80">
                      Real-time recommendations from approved products
                    </p>
                  </div>
                </div>

                <span className="hidden items-center gap-1.5 rounded-full bg-emerald-500/20 px-3 py-1 text-[11px] font-semibold text-emerald-200 ring-1 ring-emerald-400/25 sm:inline-flex">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  Online
                </span>
              </div>

              {/* Scrollable Messages */}
              <div
                ref={scrollRef}
                className="flex-1 space-y-5 overflow-y-auto bg-[#fafaf7] px-4 py-5 sm:px-6"
                aria-live="polite"
                aria-label="Shopping assistant conversation"
              >
                {messages.map((item) => (
                  <div
                    key={item.id}
                    className={`flex gap-3 ${
                      item.role === "user" ? "justify-end" : "justify-start"
                    }`}
                  >
                    {item.role === "assistant" && (
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#0b3b42] text-amber-300 shadow-xs">
                        <Sparkles className="h-4 w-4" />
                      </span>
                    )}

                    <div
                      className={`flex max-w-[86%] flex-col gap-2.5 sm:max-w-[78%] ${
                        item.role === "user" ? "items-end" : "items-start"
                      }`}
                    >
                      <div
                        className={`rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-xs ${
                          item.role === "user"
                            ? "rounded-tr-sm bg-[#0b3b42] text-white"
                            : item.retryMessageId
                              ? "rounded-tl-sm border border-rose-200 bg-rose-50 text-rose-800"
                              : "rounded-tl-sm border border-slate-200/80 bg-white text-slate-700"
                        }`}
                      >
                        <p className="whitespace-pre-wrap">{item.content}</p>
                        {item.retryMessageId === activeRetryId && (
                          <button
                            type="button"
                            onClick={() =>
                              void sendMessage(
                                messages.find(
                                  (message) =>
                                    message.id === item.retryMessageId
                                )?.content || "",
                                item.retryMessageId
                              )
                            }
                            className="mt-2.5 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-bold text-rose-700 transition hover:bg-rose-50"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            <span>Try again</span>
                          </button>
                        )}
                      </div>

                      {item.products && item.products.length > 0 && (
                        <div className="flex w-full flex-col gap-2.5">
                          {item.products.map((product) => (
                            <RecommendationCard
                              key={product._id}
                              product={product}
                            />
                          ))}
                        </div>
                      )}

                      <span className="px-1 text-[10px] font-medium text-slate-400">
                        {item.role === "user" ? "You" : "PixelMart AI"} •{" "}
                        {item.timestamp}
                      </span>
                    </div>

                    {item.role === "user" && (
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-[#0b3b42]">
                        <UserRound className="h-4 w-4" />
                      </span>
                    )}
                  </div>
                ))}

                {loading && <TypingIndicator />}
              </div>

              {/* Composer */}
              <form
                onSubmit={handleSubmit}
                className="border-t border-slate-200/80 bg-white p-3.5 sm:p-4"
              >
                <div className="flex items-center gap-2.5 rounded-2xl border border-slate-200 bg-[#fafaf7] p-1.5 pl-4 transition focus-within:border-[#0b3b42] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#0b3b42]/10">
                  <input
                    ref={inputRef}
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    maxLength={MAX_MESSAGE_LENGTH}
                    placeholder="Ask about products, tools, or your budget…"
                    aria-label="Message the shopping assistant"
                    className="min-w-0 flex-1 bg-transparent py-2 text-sm text-slate-900 outline-none placeholder:text-slate-400"
                    disabled={loading}
                  />
                  <span className="hidden text-[10px] font-medium text-slate-400 sm:inline">
                    {draft.length}/{MAX_MESSAGE_LENGTH}
                  </span>
                  <button
                    type="submit"
                    disabled={loading || !draft.trim()}
                    aria-label="Send message"
                    className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-[#0b3b42] px-4 text-xs font-bold text-white transition hover:bg-[#092f35] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <span>Send</span>
                    <Send className="h-3.5 w-3.5 text-amber-300" />
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
