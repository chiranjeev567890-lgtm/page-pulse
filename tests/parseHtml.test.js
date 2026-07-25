import { describe, it, expect } from "vitest";
import { buildReport } from "../lib/parseHtml";
import { normalizeUrl, AuditError } from "../lib/auditUrl";

const baseMeta = {
  url: "https://example.com",
  status: 200,
  responseTimeMs: 120,
  contentType: "text/html",
};

describe("buildReport - happy path", () => {
  it("extracts title, meta description, headings, images, and word count", () => {
    const html = `
      <html>
        <head>
          <title>  Example Page  </title>
          <meta name="description" content="A short description." />
        </head>
        <body>
          <h1>Welcome</h1>
          <p>Hello world, this is a test page with a handful of words.</p>
          <img src="a.png" alt="A picture" />
          <img src="b.png" alt="" />
          <img src="c.png" />
        </body>
      </html>
    `;

    const report = buildReport(html, baseMeta);

    expect(report.title).toBe("Example Page");
    expect(report.metaDescription).toBe("A short description.");
    expect(report.h1Count).toBe(1);
    expect(report.imageCount).toBe(3);
    expect(report.imagesMissingAlt).toBe(2); // empty alt + missing alt
    expect(report.wordCount).toBeGreaterThan(5);
    expect(report.httpStatus).toBe(200);
  });
});

describe("buildReport - failure / edge cases", () => {
  it("handles a page with no <title> or <meta description> gracefully (no crash, nulls returned)", () => {
    const html = `<html><body><p>No head metadata here.</p></body></html>`;

    const report = buildReport(html, baseMeta);

    expect(report.title).toBeNull();
    expect(report.metaDescription).toBeNull();
    expect(report.h1Count).toBe(0);
    expect(report.imageCount).toBe(0);
  });

  it("handles empty/whitespace-only HTML without throwing", () => {
    const report = buildReport("   ", baseMeta);

    expect(report.title).toBeNull();
    expect(report.wordCount).toBe(0);
    expect(report.imageCount).toBe(0);
  });
});

describe("normalizeUrl - validation", () => {
  it("rejects an empty/missing url with a 400 AuditError", () => {
    expect(() => normalizeUrl("")).toThrow(AuditError);
    try {
      normalizeUrl(undefined);
    } catch (err) {
      expect(err.statusCode).toBe(400);
    }
  });

  it("rejects a non-http(s) protocol (e.g. ftp://) with a 400 AuditError", () => {
    expect(() => normalizeUrl("ftp://example.com")).toThrow(AuditError);
  });

  it("adds https:// to bare domains", () => {
    expect(normalizeUrl("example.com")).toBe("https://example.com/");
  });
});
