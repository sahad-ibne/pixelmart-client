"use client"

import { useEffect, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import {
  ArrowRight,
  BadgeCheck,
  PackageCheck,
  Sparkles,
  Store,
} from "lucide-react"

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1"
const SERVER_ORIGIN = API_URL.replace(/\/api\/v1\/?$/, "")

interface FeaturedCreator {
  _id: string
  name: string
  image: string
  publishedProductCount: number
  isVerifiedSeller: boolean
}

function resolveAssetUrl(path: string) {
  if (/^https?:\/\//i.test(path)) return path
  return `${SERVER_ORIGIN}${path.startsWith("/") ? path : `/${path}`}`
}

function CreatorCard({ creator }: { creator: FeaturedCreator }) {
  const [imageError, setImageError] = useState(false)

  return (
    <article className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_12px_35px_rgba(15,23,42,0.06)] transition duration-300 hover:-translate-y-1 hover:border-[#0b3b42]/25 hover:shadow-[0_20px_45px_rgba(15,23,42,0.12)]">
      <div className="relative h-24 overflow-hidden bg-gradient-to-br from-[#0b3b42] via-[#10515a] to-[#0a3036]">
        <div className="absolute -top-10 right-4 h-32 w-32 rounded-full border border-white/10 bg-white/5" />
        <div className="absolute -right-8 -bottom-16 h-36 w-36 rounded-full bg-amber-300/15 blur-2xl" />
        <Store
          aria-hidden="true"
          className="absolute right-5 bottom-4 h-7 w-7 text-amber-200/80"
        />
      </div>

      <div className="px-5 pb-5">
        <div className="-mt-10 flex items-end justify-between gap-3">
          <div className="relative flex h-[76px] w-[76px] shrink-0 items-center justify-center overflow-hidden rounded-2xl border-4 border-white bg-amber-100 text-2xl font-black text-[#0b3b42] shadow-md">
            {creator.image && !imageError ? (
              <Image
                src={resolveAssetUrl(creator.image)}
                alt={`${creator.name} profile`}
                fill
                sizes="76px"
                onError={() => setImageError(true)}
                className="object-cover"
              />
            ) : (
              creator.name.charAt(0).toUpperCase()
            )}
          </div>
          <span className="mb-1 inline-flex items-center gap-1 rounded-full border border-[#0b3b42]/10 bg-[#0b3b42]/5 px-2.5 py-1 text-[10px] font-bold tracking-wide text-[#0b3b42] uppercase">
            <Sparkles className="h-3 w-3 text-amber-500" />
            Creator
          </span>
        </div>

        <div className="mt-3 min-h-[52px]">
          <h3 className="flex items-center gap-1.5 truncate text-base font-black text-slate-900">
            <span className="truncate">{creator.name}</span>
            {creator.isVerifiedSeller && (
              <BadgeCheck
                aria-label="Verified seller"
                className="h-4 w-4 shrink-0 fill-[#0b3b42] text-white"
              />
            )}
          </h3>
          <p className="mt-1 text-xs text-slate-500">PixelMart seller</p>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
              <PackageCheck className="h-4 w-4" />
            </span>
            <div>
              <p className="text-sm font-black text-slate-900">
                {creator.publishedProductCount.toLocaleString()}
              </p>
              <p className="text-[10px] font-medium text-slate-500">
                Published products
              </p>
            </div>
          </div>
          <Link
            href={`/sellers/${encodeURIComponent(creator._id)}`}
            aria-label={`View ${creator.name}'s profile`}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 text-[#0b3b42] transition group-hover:border-[#0b3b42] group-hover:bg-[#0b3b42] group-hover:text-white"
          >
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </article>
  )
}

export default function FeaturedCreatorsSection() {
  const [creators, setCreators] = useState<FeaturedCreator[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()

    const fetchCreators = async () => {
      setLoading(true)
      setError(null)
      try {
        const response = await fetch(`${API_URL}/seller/featured?limit=6`, {
          signal: controller.signal,
        })
        const json = await response.json()
        if (!response.ok) {
          throw new Error(json?.message || "Could not load featured creators.")
        }
        if (!Array.isArray(json?.data?.creators)) {
          throw new Error("The featured creators response was incomplete.")
        }
        setCreators(json.data.creators)
      } catch (err) {
        if (controller.signal.aborted) return
        setError(
          err instanceof Error
            ? err.message
            : "Could not load featured creators."
        )
        setCreators([])
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    void fetchCreators()
    return () => controller.abort()
  }, [])

  return (
    <section className="relative overflow-hidden bg-[#f4f7f6] py-16 sm:py-20">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-36 -left-28 h-80 w-80 rounded-full bg-[#0b3b42]/[0.06] blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -bottom-36 h-96 w-96 rounded-full bg-amber-200/30 blur-3xl"
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#0b3b42]/10 bg-white px-3 py-1.5 text-[11px] font-bold tracking-wider text-[#0b3b42] uppercase shadow-sm">
              <Sparkles className="h-3.5 w-3.5 text-amber-500" />
              Made by independent creators
            </span>
            <h2 className="mt-3 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">
              Meet the <span className="text-amber-500">creators</span>
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Discover the people publishing standout digital resources on
              PixelMart.
            </p>
          </div>
          <Link
            href="/become-seller"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0b3b42] hover:underline"
          >
            <span>Become a creator</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8">
          {loading ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((item) => (
                <div
                  key={item}
                  className="h-56 animate-pulse rounded-2xl border border-slate-200 bg-white"
                />
              ))}
            </div>
          ) : error ? (
            <div
              role="alert"
              className="rounded-2xl border border-rose-200 bg-rose-50 px-6 py-10 text-center text-sm text-rose-800"
            >
              {error}
            </div>
          ) : creators.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white/70 px-6 py-12 text-center">
              <Store className="mx-auto h-8 w-8 text-slate-300" />
              <h3 className="mt-3 text-base font-bold text-slate-900">
                Creator spotlights are coming soon
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                Sellers with published products will be featured here.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {creators.map((creator) => (
                <CreatorCard key={creator._id} creator={creator} />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
