import { auth } from "../Auth/auth";

const API_URL: string = import.meta.env.VITE_API_URL;

/** A failed API call. `status` is 0 when the server could not be reached. */
export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

type ApiOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  /** Sent as JSON. */
  body?: unknown;
  /** Send the signed-in user's ID token. Default true. */
  auth?: boolean;
  signal?: AbortSignal;
};

/** Full URL of a server path such as an `imagePath` from the API ("/api/v1/..."). */
export function serverUrl(path: string): string {
  return `${API_URL}${path}`;
}

/**
 * Calls the Jana Academy API at `/api/v1${path}` and returns the parsed JSON.
 * Throws ApiError with the server's message when the response is not OK, or
 * with a "can't reach" message when the request never got an answer.
 */
export async function api<T = unknown>(path: string, options: ApiOptions = {}): Promise<T> {
  const { method = "GET", body, auth: sendToken = true, signal } = options;

  const headers: Record<string, string> = {};
  if (sendToken) {
    const user = auth.currentUser;
    if (!user) {
      throw new ApiError(401, "Please sign in to continue.");
    }
    headers.Authorization = `Bearer ${await user.getIdToken()}`;
  }
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  let response: Response;
  try {
    response = await fetch(serverUrl(`/api/v1${path}`), {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new ApiError(0, "Can't reach Jana Academy. Check your connection and try again.");
  }

  const data: unknown = await response.json().catch(() => undefined);
  if (!response.ok) {
    throw new ApiError(response.status, readMessage(data) ?? `Request failed (${response.status})`);
  }
  return data as T;
}

function readMessage(data: unknown): string | undefined {
  if (data && typeof data === "object" && "message" in data && typeof data.message === "string") {
    return data.message;
  }
  return undefined;
}

/** A message to show the user for an error from `api()` or our own checks. */
export function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}
