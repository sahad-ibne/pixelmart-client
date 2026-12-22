"use client"

import React, { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { motion } from "framer-motion"
import { FcGoogle } from "react-icons/fc"
import { ShieldCheck, Sparkles } from "lucide-react"
import { toast } from "react-toastify"
import { authClient } from "@/lib/auth-client"

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1"
const IMGBB_KEY = process.env.NEXT_PUBLIC_IMGBB_API_KEY

function validatePassword(password: string): string | null {
  if (password.length < 6) return "Password must be at least 6 characters."
  if (!/[A-Z]/.test(password)) return "Include at least one uppercase letter."
  if (!/[a-z]/.test(password)) return "Include at least one lowercase letter."
  return null
}

export default function SignUpPage() {
  const router = useRouter()

  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [image, setImage] = useState("")
  const [password, setPassword] = useState("")

  const [uploadingImg, setUploadingImg] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const showError = (message: string) => {
    toast.error(message)
  }

  const handleImgbbUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!IMGBB_KEY) {
      showError(
        "imgbb API key not configured; paste a direct image URL instead."
      )
      return
    }

    setUploadingImg(true)
    try {
      const formData = new FormData()
      formData.append("image", file)

      const res = await fetch(
        `https://api.imgbb.com/1/upload?key=${IMGBB_KEY}`,
        {
          method: "POST",
          body: formData,
        }
      )
      const data = await res.json()

      if (data?.success && data?.data?.display_url) {
        setImage(data.data.display_url)
        toast.success("Profile photo uploaded.")
      } else {
        showError("Image upload failed. Try a direct image URL.")
      }
    } catch {
      showError("Could not upload image right now.")
    } finally {
      setUploadingImg(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !email.trim() || !password) {
      showError("Name, email, and password are required.")
      return
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      showError("Enter a valid email address.")
      return
    }

    if (image.trim()) {
      try {
        const imageUrl = new URL(image.trim())
        if (!["http:", "https:"].includes(imageUrl.protocol)) throw new Error()
      } catch {
        showError("Enter a valid HTTP or HTTPS profile photo URL.")
        return
      }
    }

    const pwdError = validatePassword(password)
    if (pwdError) {
      showError(pwdError)
      return
    }

    setSubmitting(true)
    try {
      const normalizedEmail = email.trim().toLowerCase()
      const trimmedName = name.trim()
      const trimmedImage = image.trim()

      const { data, error } = await authClient.signUp.email({
        name: trimmedName,
        email: normalizedEmail,
        password,
        image: trimmedImage || undefined,
      })

      if (error) {
        showError(error.message || "Registration failed.")
        return
      }

      const syncRes = await fetch(`${API_URL}/users`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmedName,
          email: normalizedEmail,
          image: trimmedImage,
          authUserId: data?.user?.id,
        }),
      })

      if (!syncRes.ok) {
        showError(
          "Account created, but profile sync failed. Please try signing in."
        )
        return
      }

      toast.success("Account created successfully!")
      setTimeout(() => router.push("/signin"), 900)
    } catch {
      showError("Something went wrong. Please try again.")
    } finally {
      setSubmitting(false)
    }
  }

  const handleGoogleSignUp = async () => {
    try {
      await authClient.signIn.social({
        provider: "google",
        callbackURL: "/signin?synced=1",
      })
    } catch {
      showError("Google sign-up could not be started.")
    }
  }

  return (
    <div className="grid min-h-screen grid-cols-1 bg-slate-50 lg:grid-cols-2">
      {/* Desktop Left Brand Panel (Unchanged) */}
      <motion.div
        initial={{ opacity: 0, x: -16 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.4 }}
        className="hidden flex-col justify-between bg-[#0b3b42] p-12 text-white lg:flex"
      >
        <Link href="/" className="text-xl font-bold tracking-tight">
          Pixel<span className="text-amber-300">Mart</span>
        </Link>

        <div className="max-w-md space-y-4">
          <h1 className="text-3xl leading-tight font-semibold">
            Sell & discover production-ready digital assets.
          </h1>
          <p className="text-sm leading-relaxed text-slate-200/90">
            UI kits, templates, source code, and creative packs with instant
            access and creator-first tools.
          </p>
        </div>

        <p className="text-xs text-slate-300/80">
          New accounts start as Buyer and can apply to become a Seller anytime.
        </p>
      </motion.div>

      {/* Right Form Panel */}
      <div className="flex items-center justify-center bg-slate-50 p-4 sm:p-10 lg:bg-white lg:p-10">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="w-full max-w-md overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-[0_18px_45px_rgba(15,23,42,0.1)] lg:overflow-visible lg:rounded-none lg:border-0 lg:bg-transparent lg:shadow-none"
        >
          {/* Phone Banner + Form Inside One Unified Div */}
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="relative overflow-hidden bg-[#0b3b42] px-5 py-6 text-white lg:hidden"
          >
            <div className="pointer-events-none absolute -top-12 -right-10 h-32 w-32 rounded-full bg-amber-300/15 blur-xl" />
            <div className="pointer-events-none absolute right-10 -bottom-16 h-28 w-28 rounded-full border border-white/10" />

            <Link
              href="/"
              className="relative inline-block text-xl font-bold tracking-tight"
            >
              Pixel<span className="text-amber-300">Mart</span>
            </Link>

            <div className="relative mt-5">
              <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[10px] font-semibold tracking-wide text-amber-100 uppercase">
                <Sparkles className="h-3 w-3" />
                Join the creator marketplace
              </div>
              <h2 className="max-w-xs text-2xl leading-tight font-bold">
                Your next digital find starts here.
              </h2>
              <p className="mt-2 max-w-sm text-xs leading-relaxed text-slate-200/85">
                Discover premium assets or start selling your own work.
              </p>
            </div>

            <div className="relative mt-5 flex items-center gap-2 text-[11px] font-medium text-slate-100">
              <ShieldCheck className="h-4 w-4 text-amber-300" />
              Secure account and instant access
            </div>
          </motion.div>

          <div className="space-y-5 p-5 sm:p-6 lg:p-0">
            <div>
              <h2 className="text-2xl font-bold text-slate-900 lg:text-2xl">
                Create your account
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Join PixelMart to buy digital products or apply as a creator.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold tracking-wide text-slate-600 uppercase">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Sahad Ibne"
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0b3b42] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold tracking-wide text-slate-600 uppercase">
                  Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0b3b42] focus:outline-none"
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="block text-xs font-semibold tracking-wide text-slate-600 uppercase">
                    Profile Photo URL
                  </label>
                  <label className="cursor-pointer text-xs font-medium text-[#0b3b42] hover:underline">
                    {uploadingImg ? "Uploading..." : "Upload to imgbb"}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImgbbUpload}
                      className="hidden"
                      disabled={uploadingImg}
                    />
                  </label>
                </div>
                <input
                  type="url"
                  value={image}
                  onChange={(e) => setImage(e.target.value)}
                  placeholder="https://i.ibb.co/..."
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0b3b42] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold tracking-wide text-slate-600 uppercase">
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 6 chars, 1 uppercase, 1 lowercase"
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0b3b42] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting || uploadingImg}
                className="w-full rounded-lg bg-[#0b3b42] py-2.5 text-sm font-semibold text-white transition hover:bg-[#092f35] disabled:opacity-60"
              >
                {submitting ? "Creating account..." : "Sign Up"}
              </button>
            </form>

            <div className="relative flex items-center justify-center">
              <div className="w-full border-t border-slate-200" />
              <span className="bg-white px-3 text-xs text-slate-400">OR</span>
              <div className="w-full border-t border-slate-200" />
            </div>

            <button
              type="button"
              onClick={handleGoogleSignUp}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              <FcGoogle className="h-5 w-5" aria-hidden="true" />
              <span>Continue with Google</span>
            </button>

            <p className="text-center text-sm text-slate-600">
              Already have an account?{" "}
              <Link
                href="/signin"
                className="font-semibold text-[#0b3b42] hover:underline"
              >
                Sign in
              </Link>
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
