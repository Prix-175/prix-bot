/* UI ke fetch calls aur friendly error messages ka common helper. */
export class DashboardRequestError extends Error {
  constructor(message: string, public status = 0, public code = "NETWORK_ERROR", public details: { path: string; message: string }[] = []) {
    super(message);
  }
}
export async function requestJson(url: string, init: RequestInit = {}): Promise<any> {
  const read = (init.method ?? "GET").toUpperCase() === "GET";
  for (let attempt = 0; attempt < (read ? 2 : 1); attempt++) {
    let response: Response;
    const headers = new Headers(init.headers);
    if (init.body && !headers.has("content-type") && typeof init.body === "string") headers.set("content-type", "application/json");
    try {
      response = await fetch(url, {
        cache: "no-store",
        ...init,
        headers,
        signal: init.signal ?? AbortSignal.timeout(30_000)
      });
    } catch (error) {
      if (init.signal?.aborted) throw error;
      if (read && attempt === 0) {
        await new Promise(resolve => setTimeout(resolve, 500));
        continue;
      }
      throw new DashboardRequestError(read ? "The dashboard connection was interrupted. Check that Prix is running and retry." : "The save response was interrupted. Your draft is still here. Reload settings before retrying the save.");
    }
    const data = (await response.json().catch(() => null)) as Record<string, any> | null;
    if (response.ok && data) return data;
    const retryAfter = Number(response.headers.get("retry-after") ?? data?.retryAfter ?? 1);
    if (read && attempt === 0 && [429, 502, 503, 504].includes(response.status) && !["API_CONFIGURATION", "API_CREDENTIALS", "API_INVALID_RESPONSE"].includes(data?.code) && retryAfter > 0 && retryAfter <= 5) {
      await new Promise(resolve => setTimeout(resolve, retryAfter * 1000));
      continue;
    }
    const detail = data?.details?.[0];
    const message = detail ? `${detail.path}: ${detail.message}` : data?.error || `Request failed (${response.status}). Please retry.`;
    throw new DashboardRequestError(message + (data?.requestId ? ` Reference: ${data.requestId}` : ""), response.status, data?.code, Array.isArray(data?.details) ? data.details : []);
  }
  throw new DashboardRequestError("The request could not be completed.");
}
