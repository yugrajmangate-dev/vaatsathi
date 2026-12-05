// Health check for the required Cloud Run test deployment (allowed before 5 Dec).
// `revision` shows which deploy is live: Cloud Run sets K_REVISION, Vercel sets VERCEL_GIT_COMMIT_SHA.
export function GET() {
  const revision =
    process.env.K_REVISION ??
    process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ??
    "local";
  const platform = process.env.K_SERVICE
    ? "cloud-run"
    : process.env.VERCEL
      ? "vercel"
      : "local";

  return Response.json(
    { ok: true, service: "vaatsathi", platform, revision },
    { headers: { "Cache-Control": "no-store" } },
  );
}
