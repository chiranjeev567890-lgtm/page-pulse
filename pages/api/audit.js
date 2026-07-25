import { auditUrl, AuditError } from "../../lib/auditUrl";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", ["POST"]);
    return res.status(405).json({ error: "Use POST with a JSON body: { url }" });
  }

  const { url } = req.body || {};

  try {
    const report = await auditUrl(url);
    return res.status(200).json(report);
  } catch (err) {
    if (err instanceof AuditError) {
      return res.status(err.statusCode).json({ error: err.message });
    }
    // Anything unexpected: never crash, always return a clean 500.
    console.error("Unexpected audit error:", err);
    return res.status(500).json({ error: "Something went wrong auditing that page." });
  }
}
