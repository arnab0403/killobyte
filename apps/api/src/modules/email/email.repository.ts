import process = require("node:process");
import type { OutgoingEmail } from "./email.types";

const resendEndpoint = "https://api.resend.com/emails";
const requestTimeoutMs = 10_000;

// Every Killobyte email comes from this address, which must be verified in Resend.
const senderAddress = "Killobyte <no-reply@killobyte.in>";

// Signals that RESEND_API_KEY is missing, so the deployment can be fixed instead of retried.
class EmailNotConfiguredError extends Error {
  constructor() {
    super("RESEND_API_KEY is not set, so no email can be sent.");
    this.name = "EmailNotConfiguredError";
  }
}

// Signals that Resend answered with an error or could not be reached.
class EmailDeliveryError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "EmailDeliveryError";
  }
}

// Reads Resend's explanation of a failure without ever including the API key or recipients.
async function readFailureReason(response: Response) {
  try {
    const body: unknown = await response.json();
    if (typeof body === "object" && body !== null && "message" in body && typeof body.message === "string") {
      return body.message.slice(0, 200);
    }
  } catch {
    // The body was not JSON; the status code alone is reported.
  }
  return "no details given";
}

// Hands one email to Resend, which delivers it from no-reply@killobyte.in.
async function sendWithResend(email: OutgoingEmail) {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) throw new EmailNotConfiguredError();

  let response: Response;
  try {
    response = await fetch(resendEndpoint, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: senderAddress, to: email.to, subject: email.subject, html: email.html, text: email.text }),
      signal: AbortSignal.timeout(requestTimeoutMs),
    });
  } catch {
    throw new EmailDeliveryError("Resend could not be reached.");
  }

  if (!response.ok) {
    throw new EmailDeliveryError(`Resend rejected the email (status ${response.status}): ${await readFailureReason(response)}`);
  }
}

export = { senderAddress, EmailNotConfiguredError, EmailDeliveryError, sendWithResend };
