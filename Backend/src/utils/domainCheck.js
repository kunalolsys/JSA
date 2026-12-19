import dns from "node:dns/promises";

const PUBLIC_DNS_SERVERS = ["1.1.1.1", "8.8.8.8"];

export function parseOriginInput(raw) {
  const trimmed = String(raw || "").trim();
  if (!trimmed) return { ok: false, input: raw, reason: "Origin is required." };

  try {
    const url = new URL(trimmed);
    if (!["http:", "https:"].includes(url.protocol)) {
      return {
        ok: false,
        input: trimmed,
        reason: "Only http and https origins are allowed.",
      };
    }
    return {
      ok: true,
      input: trimmed,
      origin: url.origin,
      hostname: url.hostname.toLowerCase(),
      hasPath: url.pathname !== "/" || Boolean(url.search) || Boolean(url.hash),
    };
  } catch {
    return { ok: false, input: trimmed, reason: "Invalid origin URL format." };
  }
}

function hasRecords(result) {
  return (
    result.status === "fulfilled" &&
    Array.isArray(result.value) &&
    result.value.length > 0
  );
}

async function queryHostRecords(resolver, host) {
  const [a, aaaa, cname, ns] = await Promise.allSettled([
    resolver.resolve4(host),
    resolver.resolve6(host),
    resolver.resolveCname(host),
    resolver.resolveNs(host),
  ]);

  return (
    hasRecords(a) || hasRecords(aaaa) || hasRecords(cname) || hasRecords(ns)
  );
}

export async function checkOriginDns(raw) {
  const parsed = parseOriginInput(raw);
  if (!parsed.ok) {
    return {
      input: raw,
      origin: null,
      hostname: null,
      validFormat: false,
      dnsExists: false,
      warning: parsed.reason,
    };
  }

  if (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1") {
    return {
      input: raw,
      origin: parsed.origin,
      hostname: parsed.hostname,
      validFormat: true,
      dnsExists: true,
      warning: parsed.hasPath
        ? "Use the origin only without a path or query string."
        : null,
    };
  }

  const hostsToCheck = parsed.hostname.startsWith("www.")
    ? [parsed.hostname]
    : [parsed.hostname, `www.${parsed.hostname}`];

  // 1. OS resolver check (handles hosts/local DNS/VPN)
  let dnsExists = false;
  for (const host of hostsToCheck) {
    try {
      const found = await dns.lookup(host, { all: true });
      if (Array.isArray(found) && found.length > 0) {
        dnsExists = true;
        break;
      }
    } catch {
      // Try next host / resolver
    }
  }

  // 2. Default c-ares resolver check
  if (!dnsExists) {
    const defaultResolver = new dns.Resolver();
    for (const host of hostsToCheck) {
      if (await queryHostRecords(defaultResolver, host)) {
        dnsExists = true;
        break;
      }
    }
  }

  // 3. Public DNS fallback (avoids ISP/local DNS drops)
  if (!dnsExists) {
    const publicResolver = new dns.Resolver();
    publicResolver.setServers(PUBLIC_DNS_SERVERS);
    for (const host of hostsToCheck) {
      if (await queryHostRecords(publicResolver, host)) {
        dnsExists = true;
        break;
      }
    }
  }

  return {
    input: raw,
    origin: parsed.origin,
    hostname: parsed.hostname,
    validFormat: true,
    dnsExists,
    warning: !dnsExists
      ? "No DNS records found. The domain may not exist or there may be a typo."
      : parsed.hasPath
        ? "Use the origin only without a path or query string."
        : null,
  };
}
