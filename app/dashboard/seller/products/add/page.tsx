"use client"

import React, { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import DashboardShell from "@/components/dashboard/DashboardShell"
import { authClient } from "@/lib/auth-client"
import { toast } from "react-toastify"
import {
  ArrowLeft,
  FileArchive,
  ImagePlus,
  Loader2,
  ShieldCheck,
  Upload,
  X,
} from "lucide-react"

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1"

const ALLOWED_IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"]
const ALLOWED_PRODUCT_EXTENSIONS = [
  ".zip",
  ".rar",
  ".7z",
  ".pdf",
  ".fig",
  ".psd",
  ".ai",
  ".sketch",
  ".xd",
  ".ttf",
  ".otf",
  ".woff2",
  ".mp4",
  ".wav",
  ".mp3",
]

const MAX_IMAGE_SIZE_MB = 5
const MAX_PRODUCT_FILE_MB = 100

const DEFAULT_CATEGORIES = [
  "UI Kits",
  "Web Templates",
  "Ebooks",
  "Graphics & Icons",
  "Fonts",
  "Code Scripts",
  "Audio & Video",
]

interface CategoryOption {
  _id?: string
  name: string
  isActive?: boolean
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  const kb = bytes / 1024
  if (kb < 1024) return `${kb.toFixed(1)} KB`
  return `${(kb / 1024).toFixed(2)} MB`
}

function getFileExtension(filename: string): string {
  const idx = filename.lastIndexOf(".")
  return idx >= 0 ? filename.slice(idx).toLowerCase() : ""
}

export default function AddProductPage() {
  const router = useRouter()
  const { data: session } = authClient.useSession()

  const user = {
    name: session?.user?.name || "Seller Account",
    email: session?.user?.email || "seller@pixelmart.local",
    role: "seller" as const,
    image: session?.user?.image || undefined,
  }

  const [categories, setCategories] = useState<string[]>(DEFAULT_CATEGORIES)
  const [submitting, setSubmitting] = useState(false)

  // Form states
  const [title, setTitle] = useState("")
  const [category, setCategory] = useState("")
  const [shortDescription, setShortDescription] = useState("")
  const [fullDescription, setFullDescription] = useState("")
  const [regularPrice, setRegularPrice] = useState("")
  const [discountPrice, setDiscountPrice] = useState("")
  const [tagsInput, setTagsInput] = useState("")
  const [fileType, setFileType] = useState("")
  const [fileSize, setFileSize] = useState("")

  // Files
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null)
  const [previewFiles, setPreviewFiles] = useState<File[]>([])
  const [productFile, setProductFile] = useState<File | null>(null)

  const [errors, setErrors] = useState<Record<string, string>>({})

  // Load active categories from backend (fallback to defaults if endpoint not ready)
  useEffect(() => {
    let cancelled = false
    const loadCategories = async () => {
      try {
        const res = await fetch(`${API_URL}/categories?active=true`, {
          credentials: "include",
        })
        if (!res.ok) return
        const json = await res.json()
        const list: CategoryOption[] = Array.isArray(json?.data)
          ? json.data
          : Array.isArray(json)
            ? json
            : []
        const activeNames = list
          .filter((c) => c && c.isActive !== false && c.name)
          .map((c) => c.name)
        if (!cancelled && activeNames.length > 0) {
          setCategories(activeNames)
        }
      } catch {
        // Keep DEFAULT_CATEGORIES fallback silently
      }
    }
    loadCategories()
    return () => {
      cancelled = true
    }
  }, [])

  const parsedTags = useMemo(
    () =>
      tagsInput
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
    [tagsInput]
  )

  const handleThumbnailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setErrors((prev) => ({
        ...prev,
        thumbnail: "Only PNG, JPG, or WEBP images are allowed.",
      }))
      return
    }
    if (file.size > MAX_IMAGE_SIZE_MB * 1024 * 1024) {
      setErrors((prev) => ({
        ...prev,
        thumbnail: `Thumbnail must be under ${MAX_IMAGE_SIZE_MB} MB.`,
      }))
      return
    }

    setErrors((prev) => ({ ...prev, thumbnail: "" }))
    setThumbnailFile(file)
  }

  const handlePreviewImagesChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = Array.from(e.target.files || [])
    if (files.length === 0) return

    const valid: File[] = []
    for (const file of files) {
      if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
        setErrors((prev) => ({
          ...prev,
          previewImages: "All preview images must be PNG, JPG, or WEBP.",
        }))
        return
      }
      if (file.size > MAX_IMAGE_SIZE_MB * 1024 * 1024) {
        setErrors((prev) => ({
          ...prev,
          previewImages: `Each preview image must be under ${MAX_IMAGE_SIZE_MB} MB.`,
        }))
        return
      }
      valid.push(file)
    }

    setErrors((prev) => ({ ...prev, previewImages: "" }))
    setPreviewFiles((prev) => [...prev, ...valid].slice(0, 6))
  }

  const handleProductFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const ext = getFileExtension(file.name)
    if (!ALLOWED_PRODUCT_EXTENSIONS.includes(ext)) {
      setErrors((prev) => ({
        ...prev,
        productFile: `Unsupported file type (${ext || "unknown"}). Allowed: ${ALLOWED_PRODUCT_EXTENSIONS.join(", ")}`,
      }))
      return
    }
    if (file.size > MAX_PRODUCT_FILE_MB * 1024 * 1024) {
      setErrors((prev) => ({
        ...prev,
        productFile: `Digital product file must be under ${MAX_PRODUCT_FILE_MB} MB.`,
      }))
      return
    }

    setErrors((prev) => ({ ...prev, productFile: "" }))
    setProductFile(file)
    setFileType(ext.replace(".", "").toUpperCase())
    setFileSize(formatFileSize(file.size))
  }

  const validate = () => {
    const next: Record<string, string> = {}

    if (!title.trim()) next.title = "Product name is required."
    if (!category.trim()) next.category = "Please select a category."
    if (!shortDescription.trim())
      next.shortDescription = "Short description is required."
    if (!fullDescription.trim())
      next.fullDescription = "Full description is required."
    if (!thumbnailFile) next.thumbnail = "Thumbnail image is required."
    if (previewFiles.length === 0)
      next.previewImages = "At least one preview image is required."
    if (!productFile) next.productFile = "Digital product file is required."

    const reg = Number(regularPrice)
    if (!regularPrice || Number.isNaN(reg) || reg <= 0) {
      next.regularPrice = "Enter a valid regular price greater than 0."
    }

    if (discountPrice.trim() !== "") {
      const disc = Number(discountPrice)
      if (Number.isNaN(disc) || disc < 0) {
        next.discountPrice = "Discount price must be a valid number."
      } else if (!Number.isNaN(reg) && disc >= reg) {
        next.discountPrice = "Discount price must be lower than regular price."
      }
    }

    if (parsedTags.length === 0)
      next.tags = "Add at least one tag (comma separated)."
    if (!fileType.trim()) next.fileType = "File type is required."
    if (!fileSize.trim()) next.fileSize = "File size is required."

    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) {
      toast.error("Please fix the highlighted fields before submitting.")
      return
    }

    setSubmitting(true)
    try {
      const formData = new FormData()
      formData.append("title", title.trim())
      formData.append("category", category)
      formData.append("shortDescription", shortDescription.trim())
      formData.append("fullDescription", fullDescription.trim())
      formData.append("regularPrice", String(Number(regularPrice)))
      if (discountPrice.trim() !== "") {
        formData.append("discountPrice", String(Number(discountPrice)))
      }
      formData.append("tags", JSON.stringify(parsedTags))
      formData.append("fileType", fileType.trim())
      formData.append("fileSize", fileSize.trim())

      if (thumbnailFile) formData.append("thumbnail", thumbnailFile)
      previewFiles.forEach((f) => formData.append("previewImages", f))
      if (productFile) formData.append("productFile", productFile)

      if (session?.user?.email) {
        formData.append("sellerEmail", session.user.email)
      }

      // Note: Do NOT send status from client as "Approved";
      // backend must always force status = "Pending" on creation.
      const res = await fetch(`${API_URL}/products`, {
        method: "POST",
        credentials: "include",
        headers: session?.user?.email
          ? { "X-User-Email": session.user.email }
          : undefined,
        body: formData,
      })

      const json = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(json?.message || "Failed to submit product.")
      }

      toast.success("Product submitted for Admin approval (Pending).")
      router.push("/dashboard/seller/products")
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not submit product."
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <DashboardShell
      user={user}
      title="Add New Product"
      subtitle="Submit a digital product for Admin review"
      headerAction={
        <Link
          href="/dashboard/seller/products"
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>My Products</span>
        </Link>
      }
    >
      {/* Approval Policy Notice */}
      <div className="mb-6 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-900">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
        <p>
          All newly submitted products are saved with{" "}
          <strong className="font-semibold">Pending</strong> status and stored
          privately until an Admin approves them. Sellers cannot self-approve
          products.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Column: Main Info */}
          <div className="space-y-6 lg:col-span-8">
            <section className="rounded-xl border border-slate-200 bg-white p-6">
              <h2 className="text-sm font-bold text-slate-900">
                Basic Information
              </h2>

              <div className="mt-4 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Product Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., Modern SaaS Dashboard UI Kit"
                    className="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#0b3b42] focus:ring-2 focus:ring-[#0b3b42]/10"
                  />
                  {errors.title && (
                    <p className="mt-1 text-xs text-rose-600">{errors.title}</p>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Category <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#0b3b42] focus:ring-2 focus:ring-[#0b3b42]/10"
                    >
                      <option value="">Select active category</option>
                      {categories.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                    {errors.category && (
                      <p className="mt-1 text-xs text-rose-600">
                        {errors.category}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Tags <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={tagsInput}
                      onChange={(e) => setTagsInput(e.target.value)}
                      placeholder="figma, dashboard, ui-kit"
                      className="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#0b3b42] focus:ring-2 focus:ring-[#0b3b42]/10"
                    />
                    {errors.tags && (
                      <p className="mt-1 text-xs text-rose-600">
                        {errors.tags}
                      </p>
                    )}
                  </div>
                </div>

                {parsedTags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {parsedTags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-700"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Short Description <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    rows={2}
                    value={shortDescription}
                    onChange={(e) => setShortDescription(e.target.value)}
                    placeholder="Concise summary shown on product cards..."
                    className="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#0b3b42] focus:ring-2 focus:ring-[#0b3b42]/10"
                  />
                  {errors.shortDescription && (
                    <p className="mt-1 text-xs text-rose-600">
                      {errors.shortDescription}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Full Description <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    rows={6}
                    value={fullDescription}
                    onChange={(e) => setFullDescription(e.target.value)}
                    placeholder="Detailed features, included files, requirements, and license info..."
                    className="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#0b3b42] focus:ring-2 focus:ring-[#0b3b42]/10"
                  />
                  {errors.fullDescription && (
                    <p className="mt-1 text-xs text-rose-600">
                      {errors.fullDescription}
                    </p>
                  )}
                </div>
              </div>
            </section>

            {/* Media Uploads */}
            <section className="rounded-xl border border-slate-200 bg-white p-6">
              <h2 className="text-sm font-bold text-slate-900">
                Visuals & Preview Images
              </h2>

              <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Thumbnail Image <span className="text-rose-500">*</span>
                  </label>
                  <label className="mt-1.5 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 px-4 py-6 text-center transition hover:border-[#0b3b42]/40">
                    <ImagePlus className="h-6 w-6 text-slate-400" />
                    <span className="mt-2 text-xs font-semibold text-slate-700">
                      {thumbnailFile
                        ? thumbnailFile.name
                        : "Upload thumbnail (PNG/JPG/WEBP)"}
                    </span>
                    <span className="mt-1 text-[11px] text-slate-500">
                      Max {MAX_IMAGE_SIZE_MB} MB
                    </span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleThumbnailChange}
                      className="hidden"
                    />
                  </label>
                  {errors.thumbnail && (
                    <p className="mt-1 text-xs text-rose-600">
                      {errors.thumbnail}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Preview Images <span className="text-rose-500">*</span>
                  </label>
                  <label className="mt-1.5 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 px-4 py-6 text-center transition hover:border-[#0b3b42]/40">
                    <Upload className="h-6 w-6 text-slate-400" />
                    <span className="mt-2 text-xs font-semibold text-slate-700">
                      Add preview screenshots (up to 6)
                    </span>
                    <span className="mt-1 text-[11px] text-slate-500">
                      {previewFiles.length} selected • Max {MAX_IMAGE_SIZE_MB}{" "}
                      MB each
                    </span>
                    <input
                      type="file"
                      multiple
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handlePreviewImagesChange}
                      className="hidden"
                    />
                  </label>
                  {errors.previewImages && (
                    <p className="mt-1 text-xs text-rose-600">
                      {errors.previewImages}
                    </p>
                  )}
                </div>
              </div>

              {previewFiles.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {previewFiles.map((file, idx) => (
                    <span
                      key={`${file.name}-${idx}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700"
                    >
                      <span className="max-w-[160px] truncate">
                        {file.name}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewFiles((prev) =>
                            prev.filter((_, i) => i !== idx)
                          )
                        }
                        className="text-slate-400 hover:text-rose-600"
                        aria-label="Remove preview image"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Right Column: Pricing & Private Digital File */}
          <div className="space-y-6 lg:col-span-4">
            <section className="rounded-xl border border-slate-200 bg-white p-6">
              <h2 className="text-sm font-bold text-slate-900">Pricing</h2>

              <div className="mt-4 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Regular Price (USD) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={regularPrice}
                    onChange={(e) => setRegularPrice(e.target.value)}
                    placeholder="29.00"
                    className="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#0b3b42] focus:ring-2 focus:ring-[#0b3b42]/10"
                  />
                  {errors.regularPrice && (
                    <p className="mt-1 text-xs text-rose-600">
                      {errors.regularPrice}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Discount Price (Optional)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={discountPrice}
                    onChange={(e) => setDiscountPrice(e.target.value)}
                    placeholder="19.00"
                    className="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#0b3b42] focus:ring-2 focus:ring-[#0b3b42]/10"
                  />
                  {errors.discountPrice && (
                    <p className="mt-1 text-xs text-rose-600">
                      {errors.discountPrice}
                    </p>
                  )}
                </div>
              </div>
            </section>

            <section className="rounded-xl border border-slate-200 bg-white p-6">
              <h2 className="text-sm font-bold text-slate-900">
                Digital Product File (Private)
              </h2>

              <div className="mt-4 space-y-4">
                <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 px-4 py-6 text-center transition hover:border-[#0b3b42]/40">
                  <FileArchive className="h-6 w-6 text-[#0b3b42]" />
                  <span className="mt-2 max-w-full truncate text-xs font-semibold text-slate-700">
                    {productFile ? productFile.name : "Select deliverable file"}
                  </span>
                  <span className="mt-1 text-[11px] text-slate-500">
                    ZIP, PDF, FIG, PSD, AI, TTF, etc. • Max{" "}
                    {MAX_PRODUCT_FILE_MB} MB
                  </span>
                  <input
                    type="file"
                    onChange={handleProductFileChange}
                    className="hidden"
                  />
                </label>
                {errors.productFile && (
                  <p className="mt-1 text-xs text-rose-600">
                    {errors.productFile}
                  </p>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      File Type <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={fileType}
                      onChange={(e) => setFileType(e.target.value)}
                      placeholder="ZIP"
                      className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-[#0b3b42]"
                    />
                    {errors.fileType && (
                      <p className="mt-1 text-[11px] text-rose-600">
                        {errors.fileType}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      File Size <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={fileSize}
                      onChange={(e) => setFileSize(e.target.value)}
                      placeholder="12.4 MB"
                      className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-[#0b3b42]"
                    />
                    {errors.fileSize && (
                      <p className="mt-1 text-[11px] text-rose-600">
                        {errors.fileSize}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </section>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#0b3b42] px-4 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-[#092f35] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Submitting for approval...</span>
                </>
              ) : (
                <span>Submit Product</span>
              )}
            </button>
          </div>
        </div>
      </form>
    </DashboardShell>
  )
}
