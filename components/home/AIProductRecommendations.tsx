"use client"

import Image from "next/image"
import Link from "next/link"
import { useEffect, useRef, useState } from "react"
import type { FormEvent } from "react"
import {
  ArrowRight,
  Bot,
  LoaderCircle,
  MessageCircle,
  PackageSearch,
  Send,
  Sparkles,
  Star,
  UserRound,
} from "lucide-react"

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1"
const SERVER_ORIGIN = API_URL.replace(/\/api\/v1\/?$/, "")
const MAX_MESSAGE_LENGTH = 1000
const MAX_HISTORY_ITEMS = 12

interface ProductRecommendation {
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
  products?: ProductRecommendation[]
  retryMessageId?: string
}

const STARTER_PROMPTS = [
  "I am building a SaaS dashboard. What should I buy?",
  "Suggest something under $30 with good reviews.",
  "I need 3D assets for a product launch.",
]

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

function RecommendationCard({ product }: { product: ProductRecommendation }) {
  const [imageError, setImageError] = useState(false)
  const hasDiscount =
    typeof product.discountPrice === "number" &&
    product.discountPrice >= 0 &&
    product.discountPrice < product.regularPrice
  const price = hasDiscount ? product.discountPrice : product.regularPrice

  return (
    <article className="w-full max-w-[390px] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center gap-3 p-3">
        <div className="relative h-16 w-20 shrink-0 overflow-hidden rounded-lg bg-slate-100">
          {product.thumbnail && !imageError ? (
            <Image
              src={resolveAssetUrl(product.thumbnail)}
              alt={product.title}
              fill
              sizes="80px"
              onError={() => setImageError(true)}
              className="object-cover"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-[#0b3b42]">
              <PackageSearch className="h-5 w-5" />
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-extrabold text-slate-900">
            {product.title}
          </p>
          <p className="mt-0.5 truncate text-[11px] text-slate-500">
            {product.category}
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1">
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
              <span className="text-slate-400">({product.totalReviews})</span>
            </span>
          </div>
        </div>

        <Link
          href={`/products/${product._id}`}
          aria-label={`View ${product.title}`}
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0b3b42] text-white transition hover:bg-[#092f35]"
        >
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
      <p className="border-t border-slate-100 px-3 py-2 text-[11px] leading-4 text-slate-600">
        {product.reason}
      </p>
    </article>
  )
}

export default function AIProductRecommendations() {
  const [draft, setDraft] = useState("")
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      content:
        "Hi! Tell me what you’re making, your preferred tools, or your budget, and I’ll help you find a good fit from PixelMart’s approved products.",
    },
  ])
  const [loading, setLoading] = useState(false)
  const [activeRetryId, setActiveRetryId] = useState<string | null>(null)
  const controllerRef = useRef<AbortController | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages, loading])

  useEffect(() => () => controllerRef.current?.abort(), [])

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
        { id: userMessageId, role: "user", content: message },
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

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    void sendMessage(draft)
  }

  return (
    <section className="relative flex min-h-[calc(100vh-4rem)] items-center overflow-hidden border-y border-slate-200/70 bg-[#f7f7f2] py-10 sm:py-12">
      <div className="pointer-events-none absolute -top-20 right-0 h-72 w-72 rounded-full bg-amber-200/40 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 left-0 h-72 w-72 rounded-full bg-[#0b3b42]/10 blur-3xl" />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-[11px] font-black tracking-wider text-[#0b3b42] uppercase">
            <Sparkles className="h-3.5 w-3.5 text-amber-500" />
            PixelMart AI
          </span>
          <h2 className="mt-4 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">
            Your personal shopping assistant
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-600 sm:text-base">
            Chat naturally about your project, tools, or budget. Get helpful
            answers grounded in real marketplace products.
          </p>
        </div>

        <div className="mx-auto mt-7 max-w-3xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_18px_50px_rgba(15,23,42,0.09)]">
          <div className="flex items-center gap-3 border-b border-slate-100 bg-white px-4 py-3.5 sm:px-5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0b3b42] text-amber-300">
              <Bot className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-extrabold text-slate-900">
                PixelMart Shopping Assistant
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                Product picks from the approved marketplace
              </p>
            </div>
            <span className="hidden items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700 sm:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Ready to help
            </span>
          </div>

          <div
            className="h-[390px] space-y-4 overflow-y-auto bg-[#fafaf7] px-3 py-4 sm:h-[440px] sm:px-5"
            aria-live="polite"
            aria-label="Shopping assistant conversation"
          >
            {messages.map((item) => (
              <div
                key={item.id}
                className={`flex gap-2.5 ${
                  item.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                {item.role === "assistant" && (
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0b3b42] text-amber-300">
                    <Sparkles className="h-4 w-4" />
                  </span>
                )}
                <div
                  className={`max-w-[88%] space-y-2 sm:max-w-[80%] ${
                    item.role === "user" ? "items-end" : "items-start"
                  } flex flex-col`}
                >
                  <div
                    className={`rounded-2xl px-3.5 py-2.5 text-sm leading-6 ${
                      item.role === "user"
                        ? "rounded-tr-md bg-[#0b3b42] text-white"
                        : item.retryMessageId
                          ? "rounded-tl-md border border-rose-200 bg-rose-50 text-rose-800"
                          : "rounded-tl-md border border-slate-200 bg-white text-slate-700"
                    }`}
                  >
                    {item.role === "user" && (
                      <span className="mb-1 flex items-center gap-1 text-[10px] font-bold tracking-wider text-amber-300 uppercase">
                        <UserRound className="h-3 w-3" />
                        You
                      </span>
                    )}
                    {item.role === "assistant" && item.retryMessageId && (
                      <span className="mb-1 block text-[10px] font-black tracking-wider text-rose-700 uppercase">
                        Couldn’t reply
                      </span>
                    )}
                    <p className="whitespace-pre-wrap">{item.content}</p>
                    {item.retryMessageId === activeRetryId && (
                      <button
                        type="button"
                        onClick={() =>
                          void sendMessage(
                            messages.find(
                              (message) => message.id === item.retryMessageId
                            )?.content || "",
                            item.retryMessageId
                          )
                        }
                        className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-rose-300 px-2.5 py-1.5 text-xs font-bold text-rose-800 transition hover:bg-rose-100"
                      >
                        Try again
                      </button>
                    )}
                  </div>

                  {item.products?.map((product) => (
                    <RecommendationCard key={product._id} product={product} />
                  ))}
                </div>
                {item.role === "user" && (
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-[#0b3b42]">
                    <UserRound className="h-4 w-4" />
                  </span>
                )}
              </div>
            ))}

            {loading && (
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0b3b42] text-amber-300">
                  <Bot className="h-4 w-4" />
                </span>
                <div
                  className="flex items-center gap-2 rounded-2xl rounded-tl-md border border-slate-200 bg-white px-3.5 py-3 text-xs font-semibold text-slate-500"
                  role="status"
                >
                  <LoaderCircle className="h-4 w-4 animate-spin text-[#0b3b42]" />
                  Finding the right products…
                </div>
              </div>
            )}

            {messages.length === 1 && !loading && (
              <div className="flex flex-wrap gap-2 pl-10">
                {STARTER_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendMessage(prompt)}
                    className="rounded-full border border-[#0b3b42]/15 bg-white px-3 py-2 text-left text-xs font-semibold text-[#0b3b42] transition hover:border-[#0b3b42]/40 hover:bg-[#0b3b42]/5"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-slate-100 bg-white p-3 sm:p-4"
          >
            <MessageCircle className="ml-1 h-4 w-4 shrink-0 text-slate-400" />
            <input
              ref={inputRef}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              maxLength={MAX_MESSAGE_LENGTH}
              placeholder="Ask about products, budgets, or your project…"
              aria-label="Message the shopping assistant"
              className="min-w-0 flex-1 px-1 py-2 text-sm text-slate-900 outline-none placeholder:text-slate-400"
              disabled={loading}
            />
            <button
              type="submit"
              disabled={loading || !draft.trim()}
              aria-label="Send message"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0b3b42] text-white transition hover:bg-[#092f35] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>
    </section>
  )
}
