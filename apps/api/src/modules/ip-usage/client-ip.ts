import crypto = require("node:crypto");
import net = require("node:net");
import type { Request } from "express";

// Normalizes IPv4-mapped socket addresses so one visitor has one database key.
function normalizeIp(value: string | undefined) {
  if (!value) return null;
  const candidate = value.startsWith("::ffff:") ? value.slice(7) : value;
  return net.isIP(candidate) ? candidate : null;
}

// Verifies the proxy credential without exposing matching bytes through comparison timing.
function hasValidProxySecret(expected: string, received: string | undefined) {
  if (!received) return false;
  const expectedBytes = Buffer.from(expected);
  const receivedBytes = Buffer.from(received);
  return expectedBytes.length === receivedBytes.length && crypto.timingSafeEqual(expectedBytes, receivedBytes);
}

// Accepts a visitor address only from the authenticated web proxy in production.
function readClientIp(request: Request) {
  const forwardedIp = request.get("x-killobyte-client-ip");
  const proxySecret = request.get("x-killobyte-proxy-secret");
  const expectedSecret = process.env.WEB_PROXY_SHARED_SECRET?.trim();
  if (process.env.NODE_ENV === "development" && !expectedSecret) {
    return normalizeIp(request.socket.remoteAddress);
  }
  if (!expectedSecret) return null;
  if (!hasValidProxySecret(expectedSecret, proxySecret)) return null;
  return normalizeIp(forwardedIp);
}

export = { readClientIp };
