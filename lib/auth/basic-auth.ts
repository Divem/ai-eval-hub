export function checkBasicAuth(authHeader: string | null): boolean {
  if (!authHeader || !authHeader.startsWith("Basic ")) return false;
  const decoded = Buffer.from(authHeader.slice(6), "base64").toString("utf-8");
  const [user, pass] = decoded.split(":");
  return user === process.env.ADMIN_BASIC_AUTH_USER && pass === process.env.ADMIN_BASIC_AUTH_PASS;
}

export function unauthorizedResponse() {
  return new Response("Unauthorized", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="ai-eval-hub admin"' },
  });
}
