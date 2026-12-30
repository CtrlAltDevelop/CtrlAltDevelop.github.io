/* Whom a limit counts. One person usually has a whole IPv6 /64, so its first four groups are one visitor; an IPv4 address is one as it is. */
export function visitor(ip) {
  if (!ip || !ip.includes(':') || ip.includes('.')) return ip || 'local';
  const [head, tail] = ip.toLowerCase().split('::'), groups = head ? head.split(':') : [];
  return (tail === undefined ? groups : [...groups, '0', '0', '0', '0']).slice(0, 4).join(':') + '::/64';
}
