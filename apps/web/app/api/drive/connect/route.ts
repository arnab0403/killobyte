// Keeps old Drive links working through the correct same-origin permission endpoint.
export function GET(request: Request) {
  return Response.redirect(new URL("/api/auth/google/drive", request.url), 302);
}
