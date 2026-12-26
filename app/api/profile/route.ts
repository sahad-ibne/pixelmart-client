const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1"

async function forwardProfileRequest(request: Request): Promise<Response> {
  const headers = new Headers()
  for (const name of ["cookie", "authorization", "content-type"]) {
    const value = request.headers.get(name)
    if (value) headers.set(name, value)
  }

  const response = await fetch(`${API_URL}/users/me`, {
    method: request.method,
    headers,
    body: request.method === "PATCH" ? await request.text() : undefined,
    cache: "no-store",
  })
  const responseHeaders = new Headers()
  const contentType = response.headers.get("content-type")
  if (contentType) responseHeaders.set("content-type", contentType)

  return new Response(response.body, {
    status: response.status,
    headers: responseHeaders,
  })
}

export async function GET(request: Request): Promise<Response> {
  return forwardProfileRequest(request)
}

export async function PATCH(request: Request): Promise<Response> {
  return forwardProfileRequest(request)
}
