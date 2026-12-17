import { lookup as lookupCallback } from "node:dns";
import { lookup as lookupPromise } from "node:dns/promises";
import { BlockList, isIP } from "node:net";
import { Agent } from "undici";

const blockedAddresses = new BlockList();
for (const [address, prefix] of [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8],
  ["169.254.0.0", 16], ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.168.0.0", 16],
  ["198.18.0.0", 15], ["224.0.0.0", 4], ["240.0.0.0", 4]
] as const) blockedAddresses.addSubnet(address, prefix, "ipv4");
blockedAddresses.addAddress("::", "ipv6");
blockedAddresses.addAddress("::1", "ipv6");
blockedAddresses.addSubnet("fc00::", 7, "ipv6");
blockedAddresses.addSubnet("fe80::", 10, "ipv6");
blockedAddresses.addSubnet("ff00::", 8, "ipv6");

function assertAddressAllowed(address: string, family: number) {
  if (process.env.ALLOW_PRIVATE_NETWORK === "true") return;
  if (blockedAddresses.check(address, family === 6 ? "ipv6" : "ipv4")) {
    throw new Error("Private and local network targets are blocked");
  }
}

const outboundDispatcher = new Agent({
  connect: {
    lookup(hostname, options, callback) {
      lookupCallback(hostname, {
        all: true,
        family: options.family,
        hints: options.hints,
        order: "verbatim"
      }, (error, addresses) => {
        if (error) return callback(error, "", 0);
        try {
          if (!addresses.length) throw new Error("The URL host could not be resolved");
          addresses.forEach(({ address, family }) => assertAddressAllowed(address, family));
          const selected = addresses[0];
          callback(null, selected.address, selected.family);
        } catch (cause) {
          const error = cause instanceof Error ? cause : new Error(String(cause));
          callback(Object.assign(error, { code: "EACCES" }), "", 0);
        }
      });
    }
  }
});

export async function validateOutboundUrl(source: string | URL) {
  const url = source instanceof URL ? source : new URL(source);
  if (!["http:", "https:"].includes(url.protocol)) throw new Error("Only HTTP and HTTPS URLs are supported");
  if (url.username || url.password) throw new Error("URLs containing credentials are not supported");

  const addresses = isIP(url.hostname)
    ? [{ address: url.hostname, family: isIP(url.hostname) }]
    : await lookupPromise(url.hostname, { all: true, order: "verbatim" });

  if (!addresses.length) throw new Error("The URL host could not be resolved");
  addresses.forEach(({ address, family }) => assertAddressAllowed(address, family));
  return url;
}

export async function safeFetch(source: string | URL, init: RequestInit = {}) {
  let url = await validateOutboundUrl(source);
  for (let redirects = 0; redirects <= 5; redirects += 1) {
    const response = await fetch(url, {
      ...init,
      redirect: "manual",
      dispatcher: outboundDispatcher
    } as RequestInit & { dispatcher: Agent });
    if (![301, 302, 303, 307, 308].includes(response.status)) return response;
    const location = response.headers.get("location");
    if (!location) return response;
    url = await validateOutboundUrl(new URL(location, url));
  }
  throw new Error("The URL redirected too many times");
}
