import dns from 'node:dns/promises';
import { Service, ServiceError } from '@microrealestate/common';
import ipaddr from 'ipaddr.js';

const DEFAULT_ALLOWED_PORTS = [25, 465, 587, 2525];

const REFUSED_RANGES = ['loopback', 'linkLocal', 'unspecified'];

export function parseAllowedPorts(raw?: string): number[] {
  const ports = (raw ?? '')
    .split(',')
    .map((port) => Number(port.trim()))
    .filter((port) => Number.isInteger(port) && port > 0 && port <= 65535);
  return ports.length ? ports : DEFAULT_ALLOWED_PORTS;
}

export function isRefusedAddress(address: string): boolean {
  if (!ipaddr.isValid(address)) {
    return false;
  }
  let parsed = ipaddr.parse(address);
  if (parsed.kind() === 'ipv6') {
    const asIPv6 = parsed as ipaddr.IPv6;
    if (asIPv6.isIPv4MappedAddress()) {
      parsed = asIPv6.toIPv4Address();
    }
  }
  return REFUSED_RANGES.includes(parsed.range());
}

export async function assertAllowedDestination(
  host: string,
  port: number
): Promise<void> {
  const { SMTP_ALLOWED_PORTS } = Service.getInstance().envConfig.getValues();

  if (!parseAllowedPorts(SMTP_ALLOWED_PORTS).includes(port)) {
    throw new ServiceError(`SMTP port ${port} is not allowed`, 422);
  }

  const addresses = ipaddr.isValid(host)
    ? [host]
    : (await dns.lookup(host, { all: true })).map(({ address }) => address);

  if (addresses.some(isRefusedAddress)) {
    throw new ServiceError('SMTP host is not allowed', 422);
  }
}
