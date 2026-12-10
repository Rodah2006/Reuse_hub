export const API_BASE_URL = "http://localhost:8000/api";
export function getCookie(name) {
  const cookies = document.cookie ? document.cookie.split(";") : [];

  for (const cookie of cookies) {
    const trimmedCookie = cookie.trim();

    if (trimmedCookie.startsWith(`${name}=`)) {
      return decodeURIComponent(
        trimmedCookie.substring(name.length + 1)
      );
    }
  }

  return null;
}

export async function apiFetch(path, options = {}) {
  const method = (options.method || "GET").toUpperCase();

  const headers = {
    ...options.headers,
  };

  const unsafeMethods = ["POST", "PUT", "PATCH", "DELETE"];

  if (unsafeMethods.includes(method)) {
    let csrfToken = getCookie("csrftoken");

    if (!csrfToken) {
      const csrfResponse = await fetch(
        `${API_BASE_URL}/csrf/`,
        {
          method: "GET",
          credentials: "include",
        }
      );

      if (!csrfResponse.ok) {
        throw new Error("Could not prepare the security token.");
      }

      csrfToken = getCookie("csrftoken");
    }

    if (!csrfToken) {
      throw new Error(
        "Security token missing. Please refresh the page and try again."
      );
    }

    headers["X-CSRFToken"] = csrfToken;
  }

  let body = options.body;

  if (
    body &&
    typeof body === "object" &&
    !(body instanceof FormData)
  ) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(body);
  }

  const response = await fetch(
    `${API_BASE_URL}${path}`,
    {
      ...options,
      method,
      headers,
      body,
      credentials: "include",
    }
  );

  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get("content-type");

  let data = null;

  if (contentType && contentType.includes("application/json")) {
    data = await response.json();
  } else {
    data = await response.text();
  }

  if (!response.ok) {
    let message = "Something went wrong. Please try again.";

    if (data && typeof data === "object") {
      if (data.detail) {
        message = data.detail;
      } else {
        message = Object.entries(data)
          .map(([field, errors]) => {
            const readableErrors = Array.isArray(errors)
              ? errors.join(" ")
              : String(errors);

            return `${field}: ${readableErrors}`;
          })
          .join(" ");
      }
    } else if (typeof data === "string" && data) {
      message = data;
    }

    throw new Error(message);
  }

  return data;
}
