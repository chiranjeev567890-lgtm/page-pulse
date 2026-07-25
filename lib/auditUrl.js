import { buildReport } from "./parseHtml";

const TIMEOUT_MS = 8000;

export class AuditError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.name = "AuditError";
    this.statusCode = statusCode; // HTTP status to send back to the client
  }
}

/**
 * Validates a user-supplied URL string.
 * Throws AuditError(400) if invalid or not http(s).
 */
export function normalizeUrl(raw) {
  if (!raw || typeof raw !== "string") {
    throw new AuditError("A 'url' string is required.", 400);
  }

  let candidate = raw.trim();
  // Only add a default protocol if none was supplied at all.
  // (Bare domains like "example.com" get https:// prepended;
  // anything with an explicit scheme, like ftp://, is left alone
  // so it can be rejected below.)
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(candidate)) {
    candidate = `https://${candidate}`;
  }

  let parsed;
  try {
    parsed = new URL(candidate);
  } catch {
    throw new AuditError(`"${raw}" is not a valid URL.`, 400);
  }

  if (!["http:", "https:"].includes(parsed.protocol)) {
    throw new AuditError("Only http and https URLs are supported.", 400);
  }

  return parsed.toString();
}

/**
 * Fetches the URL and builds the audit report.
 * Throws AuditError with an appropriate status code on any failure -
 * never lets an unhandled exception propagate.
 */
export async function auditUrl(rawUrl) {
  const url = normalizeUrl(rawUrl);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  const start = Date.now();
  let response;
  try {
    response = await fetch(url, {
      signal: controller.signal,
      redirect: "follow",
      headers: {
        "User-Agent": "PagePulse/1.0 (+https://digitalheroesco.com)",
      },
    });
  } catch (err) {
    if (err.name === "AbortError") {
      throw new AuditError(`Request to ${url} timed out after ${TIMEOUT_MS}ms.`, 504);
    }
    throw new AuditError(`Could not reach ${url}: ${err.message}`, 502);
  } finally {
    clearTimeout(timer);
  }

  const responseTimeMs = Date.now() - start;
  const contentType = response.headers.get("content-type") || "";

  if (!response.ok) {
    throw new AuditError(
      `${url} responded with HTTP ${response.status}.`,
      502
    );
  }

  if (!contentType.includes("text/html")) {
    throw new AuditError(
      `${url} did not return HTML (got "${contentType || "unknown"}").`,
      415
    );
  }

  const html = await response.text();

  return buildReport(html, {
    url,
    status: response.status,
    responseTimeMs,
    contentType,
  });
}
