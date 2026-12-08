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

// Uses the forwarded address only after authenticating the web proxy.
function readClientIp(request: Request) {
  const socketIp = normalizeIp(request.socket.remoteAddress);
  const forwardedIp = request.get("x-killobyte-client-ip");
  const proxySecret = request.get("x-killobyte-proxy-secret");
  const expectedSecret = process.env.WEB_PROXY_SHARED_SECRET?.trim();
  if (!expectedSecret || (forwardedIp === undefined && proxySecret === undefined)) return socketIp;
  if (!hasValidProxySecret(expectedSecret, proxySecret)) return null;
  return normalizeIp(forwardedIp);
}

export = { readClientIp };
