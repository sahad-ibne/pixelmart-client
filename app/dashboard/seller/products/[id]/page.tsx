"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { ArrowLeft, Clock, Eye, Loader2, Pencil, Star } from "lucide-react"
import DashboardShell from "@/components/dashboard/DashboardShell"
import { authenticatedFetch } from "@/lib/authenticated-fetch"
import { authClient } from "@/lib/auth-client"

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1"

interface ProductDetails {
  _id: string
  title: string
  category: string
  shortDescription: string
  fullDescription: string
  regularPrice: number
  discountPrice?: number
  tags: string[]
  fileType: string
  fileSize: number
  salesCount: number
  averageRating: number
  status: "Pending" | "Approved" | "Rejected"
  rejectionReason?: string
  isArchived?: boolean
  createdAt?: string
}

export default function SellerProductDetailsPage() {
  const { id } = useParams<{ id: string }>()
  const { data: session } = authClient.useSession()
  const [product, setProduct] = useState<ProductDetails | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  const user = {
    name: session?.user?.name || "Seller Account",
    email: session?.user?.email || "",
    role: "seller" as const,
    image: session?.user?.image || undefined,
  }

  useEffect(() => {
    if (!id) return
    let cancelled = false

    const loadProduct = async () => {
      setLoading(true)
      setError("")
      try {
        const response = await authenticatedFetch(
          `${API_URL}/products/mine/${encodeURIComponent(id)}`,
          { credentials: "include" }
        )
        const json = await response.json().catch(() => ({}))
        if (!response.ok) {
          throw new Error(json?.message || "Could not load this product.")
        }
        if (!cancelled) setProduct(json?.data || null)
      } catch (loadError) {
        if (!cancelled) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Could not load this product."
          )
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void loadProduct()
    return () => {
      cancelled = true
    }
  }, [id])

  return (
    <DashboardShell
      user={user}
      title="Product Details"
      subtitle="Review your listing, sales, and approval status"
      headerAction={
        <Link
          href="/dashboard/seller/products"
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          My Products
        </Link>
      }
    >
      {loading ? (
        <div className="flex justify-center rounded-xl border border-slate-200 bg-white py-16">
          <Loader2 className="h-6 w-6 animate-spin text-[#0b3b42]" />
        </div>
      ) : error || !product ? (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {error || "Product not found."}
        </div>
      ) : (
        <article className="space-y-5 rounded-xl border border-slate-200 bg-white p-5 sm:p-7">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-xs font-semibold tracking-wide text-[#0b3b42] uppercase">
                {product.category}
              </p>
              <h2 className="mt-1 text-2xl font-bold text-slate-900">
                {product.title}
              </h2>
              <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
                {product.shortDescription}
              </p>
            </div>
            {!product.isArchived && (
              <Link
                href={`/dashboard/seller/products/${product._id}/edit`}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-[#0b3b42] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#092f35]"
              >
                <Pencil className="h-4 w-4" />
                Update Product
              </Link>
            )}
          </div>

          {product.isArchived ? (
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
              This product is archived and hidden from the marketplace.
            </div>
          ) : product.status === "Rejected" ? (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
              <p className="font-semibold">Admin rejection reason</p>
              <p className="mt-1">
                {product.rejectionReason || "No reason was provided."}
              </p>
            </div>
          ) : (
            <div className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700">
              <Clock className="h-3.5 w-3.5" />
              {product.status}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg bg-[#f7f7f2] p-4">
              <p className="text-xs text-slate-500">Price</p>
              <p className="mt-1 font-semibold text-slate-900">
                {product.discountPrice !== undefined
                  ? `$${product.discountPrice.toFixed(2)}`
                  : `$${product.regularPrice.toFixed(2)}`}
                {product.discountPrice !== undefined && (
                  <span className="ml-2 text-xs text-slate-500 line-through">
                    ${product.regularPrice.toFixed(2)}
                  </span>
                )}
              </p>
            </div>
            <div className="rounded-lg bg-[#f7f7f2] p-4">
              <p className="text-xs text-slate-500">Sales</p>
              <p className="mt-1 font-semibold text-slate-900">
                {product.salesCount || 0}
              </p>
            </div>
            <div className="rounded-lg bg-[#f7f7f2] p-4">
              <p className="text-xs text-slate-500">Rating</p>
              <p className="mt-1 inline-flex items-center gap-1 font-semibold text-slate-900">
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                {Number(product.averageRating || 0).toFixed(1)} / 5
              </p>
            </div>
            <div className="rounded-lg bg-[#f7f7f2] p-4">
              <p className="text-xs text-slate-500">Created</p>
              <p className="mt-1 font-semibold text-slate-900">
                {product.createdAt
                  ? new Date(product.createdAt).toLocaleDateString()
                  : "—"}
              </p>
            </div>
          </div>

          <section>
            <h3 className="text-sm font-bold text-slate-900">Description</h3>
            <p className="mt-2 text-sm leading-6 whitespace-pre-wrap text-slate-600">
              {product.fullDescription}
            </p>
          </section>

          <div className="grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
            <div>
              <p className="text-xs font-semibold text-slate-500">File type</p>
              <p className="mt-1 text-sm text-slate-800">
                {product.fileType.toUpperCase()}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500">Tags</p>
              <p className="mt-1 text-sm text-slate-800">
                {product.tags?.length ? product.tags.join(", ") : "No tags"}
              </p>
            </div>
          </div>

          {product.status === "Approved" && !product.isArchived && (
            <Link
              href={`/products/${product._id}`}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#0b3b42] hover:underline"
            >
              <Eye className="h-4 w-4" />
              View public listing
            </Link>
          )}
        </article>
      )}
    </DashboardShell>
  )
}
