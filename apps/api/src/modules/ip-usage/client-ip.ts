import net = require("node:net");
import type { Request } from "express";

// Normalizes IPv4-mapped socket addresses so one visitor has one database key.
function normalizeIp(value: string | undefined) {
  if (!value) return null;
  const candidate = value.startsWith("::ffff:") ? value.slice(7) : value;
  return net.isIP(candidate) ? candidate : null;
}

// Uses the web proxy's forwarded address only when it connected from this machine.
function readClientIp(request: Request) {
  const socketIp = normalizeIp(request.socket.remoteAddress);
  const proxyIp = normalizeIp(request.get("x-killobyte-client-ip"));
  if (proxyIp && (socketIp === "127.0.0.1" || socketIp === "::1")) return proxyIp;
  return socketIp;
}

export = { readClientIp };
