import * as cheerio from "cheerio";

/**
 * Builds an audit report from raw HTML + fetch metadata.
 * Pure function - no network calls - so it's easy to unit test.
 *
 * @param {string} html - raw HTML body
 * @param {{ url: string, status: number, responseTimeMs: number, contentType: string }} meta
 * @returns {object} report
 */
export function buildReport(html, meta) {
  const { url, status, responseTimeMs, contentType } = meta;

  const $ = cheerio.load(html || "");

  const title = $("title").first().text().trim() || null;

  const metaDescription =
    $('meta[name="description"]').attr("content")?.trim() || null;

  const h1Count = $("h1").length;

  const images = $("img");
  let missingAltCount = 0;
  images.each((_, el) => {
    const alt = $(el).attr("alt");
    if (alt === undefined || alt.trim() === "") missingAltCount += 1;
  });

  // Approximate word count from visible text only.
  $("script, style, noscript").remove();
  const bodyText = $("body").text() || "";
  const wordCount = bodyText
    .split(/\s+/)
    .map((w) => w.trim())
    .filter(Boolean).length;

  return {
    url,
    httpStatus: status,
    responseTimeMs,
    contentType: contentType || null,
    title,
    metaDescription,
    h1Count,
    imageCount: images.length,
    imagesMissingAlt: missingAltCount,
    wordCount,
  };
}
