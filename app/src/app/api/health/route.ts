// Health check for Kubernetes liveness/readiness probes.
export function GET() {
  return Response.json({ status: "ok", app: "knackup" });
}
