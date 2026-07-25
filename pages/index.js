import { useState } from "react";
import Head from "next/head";

const FIELDS = [
  { key: "httpStatus", label: "HTTP Status" },
  { key: "responseTimeMs", label: "Response Time", suffix: " ms" },
  { key: "title", label: "Page Title" },
  { key: "metaDescription", label: "Meta Description" },
  { key: "h1Count", label: "H1 Count" },
  { key: "imageCount", label: "Total Images" },
  { key: "imagesMissingAlt", label: "Images Missing Alt Text" },
  { key: "wordCount", label: "Approx. Word Count" },
];

export default function Home() {
  const [url, setUrl] = useState("");
  const [status, setStatus] = useState("idle"); // idle | loading | success | error
  const [report, setReport] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    if (!url.trim()) return;

    setStatus("loading");
    setErrorMsg("");
    setReport(null);

    try {
      const res = await fetch("/api/audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const data = await res.json();

      if (!res.ok) {
        setErrorMsg(data.error || "Something went wrong.");
        setStatus("error");
        return;
      }

      setReport(data);
      setStatus("success");
    } catch (err) {
      setErrorMsg("Network error - could not reach the audit service.");
      setStatus("error");
    }
  }

  return (
    <div className="page">
      <Head>
        <title>Page Pulse</title>
        <meta name="description" content="Instantly audit any web page." />
      </Head>

      <main className="container">
        <h1>Page Pulse</h1>
        <p className="subtitle">Paste a URL, get an instant page audit.</p>

        <form onSubmit={handleSubmit} className="form">
          <input
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="example.com or https://example.com"
            aria-label="URL to audit"
          />
          <button type="submit" disabled={status === "loading"}>
            {status === "loading" ? "Auditing..." : "Audit"}
          </button>
        </form>

        {status === "loading" && <p className="hint">Fetching and analyzing the page...</p>}

        {status === "error" && (
          <div className="report error">
            <strong>Couldn't complete the audit</strong>
            <p>{errorMsg}</p>
          </div>
        )}

        {status === "success" && report && (
          <div className="report">
            <h2>Report for {report.url}</h2>
            <dl>
              {FIELDS.map(({ key, label, suffix }) => (
                <div className="row" key={key}>
                  <dt>{label}</dt>
                  <dd>
                    {report[key] === null || report[key] === "" ? (
                      <span className="empty">not found</span>
                    ) : (
                      `${report[key]}${suffix || ""}`
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </main>

      <footer className="footer">
        Built for{" "}
        <a href="https://digitalheroesco.com" target="_blank" rel="noreferrer">
          Digital Heroes Training Task
        </a>
      </footer>

      <style jsx>{`
        .page {
          min-height: 100vh;
          display: flex;
          flex-direction: column;
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
          background: #0b0c0f;
          color: #f2f2f2;
        }
        .container {
          flex: 1;
          max-width: 640px;
          margin: 0 auto;
          padding: 64px 20px;
          width: 100%;
        }
        h1 {
          font-size: 2.4rem;
          margin-bottom: 4px;
        }
        .subtitle {
          color: #9a9a9a;
          margin-bottom: 32px;
        }
        .form {
          display: flex;
          gap: 8px;
        }
        input {
          flex: 1;
          padding: 12px 14px;
          border-radius: 8px;
          border: 1px solid #333;
          background: #16171b;
          color: #f2f2f2;
          font-size: 1rem;
        }
        button {
          padding: 12px 20px;
          border-radius: 8px;
          border: none;
          background: #5b6ef5;
          color: white;
          font-weight: 600;
          cursor: pointer;
        }
        button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
        .hint {
          margin-top: 16px;
          color: #9a9a9a;
        }
        .report {
          margin-top: 32px;
          padding: 24px;
          border-radius: 12px;
          background: #16171b;
          border: 1px solid #26272c;
        }
        .report.error {
          border-color: #a33;
          color: #ff9b9b;
        }
        dl {
          margin: 0;
        }
        .row {
          display: flex;
          justify-content: space-between;
          padding: 10px 0;
          border-bottom: 1px solid #26272c;
          gap: 16px;
        }
        .row:last-child {
          border-bottom: none;
        }
        dt {
          color: #9a9a9a;
        }
        dd {
          margin: 0;
          text-align: right;
          font-weight: 500;
          word-break: break-word;
        }
        .empty {
          color: #666;
          font-style: italic;
        }
        .footer {
          text-align: center;
          padding: 20px;
          color: #666;
          font-size: 0.85rem;
        }
        .footer a {
          color: #9a9a9a;
        }
      `}</style>
    </div>
  );
}
