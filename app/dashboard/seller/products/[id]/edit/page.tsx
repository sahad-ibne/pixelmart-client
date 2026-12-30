"use client"

import { FormEvent, useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import { ArrowLeft, Loader2, Save } from "lucide-react"
import { toast } from "react-toastify"
import DashboardShell from "@/components/dashboard/DashboardShell"
import { authenticatedFetch } from "@/lib/authenticated-fetch"
import { authClient } from "@/lib/auth-client"

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1"

interface EditableProduct {
  _id: string
  title: string
  category: string
  shortDescription: string
  fullDescription: string
  regularPrice: number
  discountPrice?: number
  tags: string[]
  isArchived?: boolean
}

export default function EditSellerProductPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const { data: session } = authClient.useSession()
  const [product, setProduct] = useState<EditableProduct | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const [title, setTitle] = useState("")
  const [category, setCategory] = useState("")
  const [shortDescription, setShortDescription] = useState("")
  const [fullDescription, setFullDescription] = useState("")
  const [regularPrice, setRegularPrice] = useState("")
  const [discountPrice, setDiscountPrice] = useState("")
  const [tagsText, setTagsText] = useState("")

  const user = {
    name: session?.user?.name || "Seller Account",
    email: session?.user?.email || "",
    role: "seller" as const,
    image: session?.user?.image || undefined,
  }

  const tags = useMemo(
    () =>
      tagsText
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean),
    [tagsText]
  )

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
        const loadedProduct: EditableProduct | undefined = json?.data
        if (!loadedProduct) throw new Error("Product was not returned.")
        if (cancelled) return
        setProduct(loadedProduct)
        setTitle(loadedProduct.title)
        setCategory(loadedProduct.category)
        setShortDescription(loadedProduct.shortDescription)
        setFullDescription(loadedProduct.fullDescription)
        setRegularPrice(String(loadedProduct.regularPrice))
        setDiscountPrice(
          loadedProduct.discountPrice === undefined
            ? ""
            : String(loadedProduct.discountPrice)
        )
        setTagsText((loadedProduct.tags || []).join(", "))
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

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const price = Number(regularPrice)
    const discount = discountPrice.trim() ? Number(discountPrice) : undefined
    if (
      !title.trim() ||
      !category.trim() ||
      !shortDescription.trim() ||
      !fullDescription.trim()
    ) {
      toast.error("Complete all required product details.")
      return
    }
    if (!Number.isFinite(price) || price < 0) {
      toast.error("Enter a valid regular price.")
      return
    }
    if (
      discount !== undefined &&
      (!Number.isFinite(discount) || discount < 0 || discount >= price)
    ) {
      toast.error("Discount price must be lower than the regular price.")
      return
    }

    setSaving(true)
    try {
      const response = await authenticatedFetch(`${API_URL}/products/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          title: title.trim(),
          category: category.trim(),
          shortDescription: shortDescription.trim(),
          fullDescription: fullDescription.trim(),
          regularPrice: price,
          discountPrice: discount ?? null,
          tags,
        }),
      })
      const json = await response.json().catch(() => ({}))
      if (!response.ok) {
        throw new Error(json?.message || "Could not update this product.")
      }
      toast.success("Product updated and sent for re-approval.")
      router.push(`/dashboard/seller/products/${id}`)
    } catch (saveError) {
      toast.error(
        saveError instanceof Error
          ? saveError.message
          : "Could not update this product."
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <DashboardShell
      user={user}
      title="Update Product"
      subtitle="Changes to a listing are sent to the Admin for re-approval"
      headerAction={
        <Link
          href={`/dashboard/seller/products/${id}`}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Product Details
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
      ) : product.isArchived ? (
        <div
          role="alert"
          className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
        >
          Restore this product from My Products before editing it.
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-xl border border-slate-200 bg-white p-5 sm:p-7"
        >
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            Saving changes will return this listing to Pending until an Admin
            reviews it.
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <label className="text-sm font-semibold text-slate-700">
              Product name
              <input
                required
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 font-normal outline-none focus:border-[#0b3b42]"
              />
            </label>
            <label className="text-sm font-semibold text-slate-700">
              Category
              <input
                required
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 font-normal outline-none focus:border-[#0b3b42]"
              />
            </label>
            <label className="text-sm font-semibold text-slate-700 sm:col-span-2">
              Short description
              <textarea
                required
                maxLength={220}
                rows={3}
                value={shortDescription}
                onChange={(event) => setShortDescription(event.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 font-normal outline-none focus:border-[#0b3b42]"
              />
            </label>
            <label className="text-sm font-semibold text-slate-700 sm:col-span-2">
              Full description
              <textarea
                required
                rows={6}
                value={fullDescription}
                onChange={(event) => setFullDescription(event.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 font-normal outline-none focus:border-[#0b3b42]"
              />
            </label>
            <label className="text-sm font-semibold text-slate-700">
              Regular price (USD)
              <input
                required
                type="number"
                min="0"
                step="0.01"
                value={regularPrice}
                onChange={(event) => setRegularPrice(event.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 font-normal outline-none focus:border-[#0b3b42]"
              />
            </label>
            <label className="text-sm font-semibold text-slate-700">
              Discount price (USD)
              <input
                type="number"
                min="0"
                step="0.01"
                value={discountPrice}
                onChange={(event) => setDiscountPrice(event.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 font-normal outline-none focus:border-[#0b3b42]"
              />
            </label>
            <label className="text-sm font-semibold text-slate-700 sm:col-span-2">
              Tags (comma separated)
              <input
                value={tagsText}
                onChange={(event) => setTagsText(event.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 font-normal outline-none focus:border-[#0b3b42]"
              />
            </label>
          </div>

          <div className="flex justify-end border-t border-slate-100 pt-4">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0b3b42] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#092f35] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Save and submit for review
            </button>
          </div>
        </form>
      )}
    </DashboardShell>
  )
}
