// Chapter 6 — Building Real Tools
// HTTP fetch tool with URL validation, private-network blocking, and timeout.

export const fetchUrlTool = {
  type: "function",
  function: {
    name: "fetch_url",
    description:
      "Fetch content from a URL using HTTP GET. Returns the response body as text. Supports HTML, JSON, and plain text. Has a 10-second timeout.",
    parameters: {
      type: "object",
      properties: {
        url: {
          type: "string",
          description: "The URL to fetch, e.g. 'https://api.example.com/data'",
        },
        headers: {
          type: "object",
          description: "Optional HTTP headers to include in the request",
          additionalProperties: { type: "string" },
        },
      },
      required: ["url"],
    },
  },
};

export async function handleFetchUrl({ url, headers = {} }) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return { error: `Invalid URL: ${url}` };
  }

  const hostname = parsed.hostname;
  if (
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname.startsWith("192.168.") ||
    hostname.startsWith("10.") ||
    hostname === "0.0.0.0"
  ) {
    return { error: "Requests to local/private network addresses are not allowed" };
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);

    const response = await fetch(url, {
      headers: {
        "User-Agent": "GrokAgent/1.0",
        ...headers,
      },
      signal: controller.signal,
    });

    clearTimeout(timeout);

    const contentType = response.headers.get("content-type") || "";
    const body = await response.text();

    const maxLength = 50000;
    const truncated = body.length > maxLength;
    const content = truncated ? body.substring(0, maxLength) + "\n... [truncated]" : body;

    return {
      url,
      status: response.status,
      contentType,
      content,
      truncated,
      originalLength: body.length,
    };
  } catch (err) {
    if (err.name === "AbortError") {
      return { error: `Request timed out after 10 seconds: ${url}` };
    }
    return { error: `Fetch failed: ${err.message}` };
  }
}
