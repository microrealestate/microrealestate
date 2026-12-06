export type SmtpDestination = {
  server?: string | null;
  port?: number | string | null;
  encryption?: string | null;
  username?: string | null;
};

function _normalize(destination: SmtpDestination | null | undefined) {
  const port = destination?.port;
  return {
    server: (destination?.server ?? '').trim().toLowerCase(),
    port: port == null || port === '' ? null : Number(port),
    encryption: destination?.encryption ?? '',
    username: (destination?.username ?? '').trim()
  };
}

/**
 * Whether the password stored for `stored` may be reused for `next`
 */
export function sameSmtpDestination(
  next: SmtpDestination | null | undefined,
  stored: SmtpDestination | null | undefined
): boolean {
  const nextDestination = _normalize(next);
  const storedDestination = _normalize(stored);
  return (
    nextDestination.server === storedDestination.server &&
    nextDestination.port === storedDestination.port &&
    nextDestination.encryption === storedDestination.encryption &&
    nextDestination.username === storedDestination.username
  );
}
