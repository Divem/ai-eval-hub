const DEFAULT_MAX_CONNECTIONS = 1;

export function resolveDbMaxConnections(value = process.env.DATABASE_MAX_CONNECTIONS) {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : DEFAULT_MAX_CONNECTIONS;
}
