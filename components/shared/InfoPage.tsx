import type { ReactNode } from "react"

export default function InfoPage({
  eyebrow,
  title,
  intro,
  children,
}: {
  eyebrow: string
  title: string
  intro: string
  children: ReactNode
}) {
  return (
    <main className="min-h-[65vh] bg-[#f7f7f2] px-4 py-12 sm:px-6 lg:px-8">
      <article className="mx-auto max-w-4xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10">
        <p className="text-xs font-bold tracking-[0.18em] text-amber-600 uppercase">
          {eyebrow}
        </p>
        <h1 className="mt-2 text-3xl font-black tracking-tight text-[#0b3b42] sm:text-4xl">
          {title}
        </h1>
        <p className="mt-4 max-w-3xl text-base leading-7 text-slate-600">
          {intro}
        </p>
        <div className="mt-8 space-y-6 text-sm leading-7 text-slate-700">
          {children}
        </div>
      </article>
    </main>
  )
}
