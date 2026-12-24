"use client"

import React, { Suspense, useState } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { motion } from "framer-motion"
import { FcGoogle } from "react-icons/fc"
import { ShieldCheck, Sparkles } from "lucide-react"
import { toast } from "react-toastify"
import { authClient } from "@/lib/auth-client"
import { fetchDashboardRole, getDashboardHref } from "@/lib/dashboard-role"

function SignInContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const redirectParam = searchParams.get("redirect")
  const redirectTarget =
    redirectParam && redirectParam.startsWith("/") ? redirectParam : null

  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [rememberMe, setRememberMe] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  const showError = (message: string) => {
    toast.error(message)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!email.trim() || !password) {
      showError("Email and password are required.")
      return
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      showError("Enter a valid email address.")
      return
    }

    setSubmitting(true)
    try {
      const { data, error } = await authClient.signIn.email({
        email: email.trim().toLowerCase(),
        password,
        rememberMe,
      })

      if (error) {
        showError(error.message || "Sign-in failed.")
        return
      }

      if (!data) {
        showError("Sign-in failed. Please try again.")
        return
      }

      toast.success("Signed in successfully!")
      if (redirectTarget) {
        router.replace(redirectTarget)
        return
      }
      const dashboardRole = await fetchDashboardRole(
        email.trim().toLowerCase(),
        (data.user as typeof data.user & { role?: string })?.role
      )
      router.replace(getDashboardHref(dashboardRole))
    } catch {
      showError("Something went wrong. Please try again.")
    } finally {
      setSubmitting(false)
    }
  }

  const handleGoogleSignIn = async () => {
    try {
      await authClient.signIn.social({
        provider: "google",
        callbackURL: redirectTarget || "/dashboard",
      })
    } catch {
      showError("Google sign-in could not be started.")
    }
  }

  return (
    <div className="grid min-h-screen grid-cols-1 bg-slate-50 lg:grid-cols-2">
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
            Pick up where you left off.
          </h1>
          <p className="text-sm leading-relaxed text-slate-200/90">
            Continue discovering premium digital assets and managing your
            creator journey.
          </p>
        </div>

        <p className="text-xs text-slate-300/80">
          Secure access for buyers and sellers across PixelMart.
        </p>
      </motion.div>

      <div className="flex items-center justify-center bg-slate-50 p-4 sm:p-10 lg:bg-white lg:p-10">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="w-full max-w-md overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-[0_18px_45px_rgba(15,23,42,0.1)] lg:overflow-visible lg:rounded-none lg:border-0 lg:bg-transparent lg:shadow-none"
        >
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
                Welcome back
              </div>
              <h2 className="max-w-xs text-2xl leading-tight font-bold">
                Sign in to your PixelMart account.
              </h2>
              <p className="mt-2 max-w-sm text-xs leading-relaxed text-slate-200/85">
                Discover assets, manage purchases, and continue creating.
              </p>
            </div>

            <div className="relative mt-5 flex items-center gap-2 text-[11px] font-medium text-slate-100">
              <ShieldCheck className="h-4 w-4 text-amber-300" />
              Secure account access
            </div>
          </motion.div>

          <div className="space-y-5 p-5 sm:p-6 lg:p-0">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">Sign in</h2>
              <p className="mt-1 text-sm text-slate-500">
                Enter your details to access your account.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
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
                    Password
                  </label>
                  <Link
                    href="/forgot-password"
                    className="text-xs font-medium text-[#0b3b42] hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0b3b42] focus:outline-none"
                />
              </div>

              <label className="flex items-center gap-2 text-sm text-slate-600">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 accent-[#0b3b42]"
                />
                Remember me
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-lg bg-[#0b3b42] py-2.5 text-sm font-semibold text-white transition hover:bg-[#092f35] disabled:opacity-60"
              >
                {submitting ? "Signing in..." : "Sign In"}
              </button>
            </form>

            <div className="relative flex items-center justify-center">
              <div className="w-full border-t border-slate-200" />
              <span className="bg-white px-3 text-xs text-slate-400">OR</span>
              <div className="w-full border-t border-slate-200" />
            </div>

            <button
              type="button"
              onClick={handleGoogleSignIn}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              <FcGoogle className="h-5 w-5" aria-hidden="true" />
              <span>Continue with Google</span>
            </button>

            <p className="text-center text-sm text-slate-600">
              New to PixelMart?{" "}
              <Link
                href="/signup"
                className="font-semibold text-[#0b3b42] hover:underline"
              >
                Create an account
              </Link>
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  )
}

export default function SignInPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-50" />}>
      <SignInContent />
    </Suspense>
  )
}
