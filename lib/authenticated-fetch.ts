"use client"

import { authClient } from "@/lib/auth-client"

export async function authenticatedFetch(
  input: RequestInfo | URL,
  init: RequestInit = {},
): Promise<Response> {
  const { data } = await authClient.getSession()
  const token = data?.session?.token
  if (!token) {
    throw new Error("Please sign in to continue.")
  }

  const headers = new Headers(init.headers)
  headers.set("Authorization", `Bearer ${token}`)

  return fetch(input, {
    ...init,
    headers,
    credentials: init.credentials ?? "include",
  })
}
