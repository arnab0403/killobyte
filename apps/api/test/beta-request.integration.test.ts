import assert = require("node:assert/strict");
import crypto = require("node:crypto");
import test = require("node:test");
import express = require("express");
import betaUserRepository = require("../src/modules/beta-request/beta-user.repository");
import betaUserSchema = require("../src/modules/beta-request/beta-user.schema");
import betaRequestService = require("../src/modules/beta-request/beta-request.service");
import createBetaRequestRouter = require("../src/modules/beta-request/beta-request.routes");
import createBetaAccessRouter = require("../src/modules/beta-request/beta-access.routes");
import databaseService = require("../src/modules/database/database.service");

type SentEmail = { from: string; to: string[]; subject: string; html: string; text: string; apiKey: string };

const proxySecret = crypto.randomBytes(32).toString("hex");
const adminAddress = "admin@example.com";
const application = { fullName: "Ada Lovelace", email: "ada@example.com", githubUsername: "ada", wantsToContribute: true };

// Replaces Resend with a recorder, so tests see every email without sending anything.
function installFakeResend(options: { failFor?: (email: SentEmail) => boolean } = {}) {
  const sent: SentEmail[] = [];
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async (input: Parameters<typeof fetch>[0], init?: RequestInit) => {
    if (String(input) !== "https://api.resend.com/emails") return originalFetch(input, init);
    const body = JSON.parse(String(init?.body)) as Omit<SentEmail, "apiKey">;
    const email = { ...body, apiKey: String((init?.headers as Record<string, string>).Authorization) };
    if (options.failFor?.(email)) return Response.json({ message: "Domain is not verified" }, { status: 403 });
    sent.push(email);
    return Response.json({ id: "email-id" });
  }) as typeof fetch;
  return { sent, restore: () => { globalThis.fetch = originalFetch; } };
}

// Pulls the six-digit code out of the one-time-passcode email.
function readCode(email: SentEmail) {
  const code = /\b(\d{6})\b/.exec(email.text)?.[1];
  assert.ok(code, "the OTP email should contain a six-digit code");
  return code;
}

// Lets the next request through the 60-second resend cooldown without waiting.
function skipCooldown(email: string) {
  return betaUserSchema.betaUserModel().updateOne({ email }, { $set: { lastCodeSentAt: new Date(0) } });
}

// Sends a JSON request to the beta router the way the web proxy does.
async function postJson(baseUrl: string, path: string, body: unknown, headers: Record<string, string> = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: "http://localhost:3000", ...headers },
    body: JSON.stringify(body),
  });
  return { status: response.status, body: await response.json() as Record<string, unknown> };
}

// Runs the body of a test against a fresh database with the email provider faked.
async function withBetaEnvironment(
  run: (context: { sent: SentEmail[]; baseUrl: string }) => Promise<void>,
  options: Parameters<typeof installFakeResend>[0] = {},
) {
  const dbName = `killobyte_test_${crypto.randomUUID().replaceAll("-", "")}`;
  process.env.MONGODB_URI = process.env.TEST_MONGODB_URI || "mongodb://127.0.0.1:27017";
  process.env.MONGODB_DB_NAME = dbName;
  process.env.SESSION_SECRET = "test-session-secret";
  process.env.RESEND_API_KEY = "re_test_key";
  process.env.ADMIN_EMAIL = adminAddress;
  process.env.WEB_ORIGIN = "http://localhost:3000";
  process.env.WEB_PROXY_SHARED_SECRET = proxySecret;
  process.env.NODE_ENV = "production";

  const { client } = await databaseService.connectDatabase();
  const resend = installFakeResend(options);
  const app = express();
  app.use("/api/beta", createBetaRequestRouter());
  app.use("/api/admin/beta-users", createBetaAccessRouter());
  const server = app.listen(0, "127.0.0.1");

  try {
    await new Promise<void>((resolve, reject) => {
      server.once("listening", resolve);
      server.once("error", reject);
    });
    await betaUserRepository.ensureIndexes();
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("The test server did not start.");
    await run({ sent: resend.sent, baseUrl: `http://127.0.0.1:${address.port}/api/beta` });
  } finally {
    resend.restore();
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    await client.db(dbName).dropDatabase();
    await client.close();
  }
}

test("a wrong or unverified code never triggers the confirmation email", () => withBetaEnvironment(async ({ sent }) => {
  const started = await betaRequestService.startRequest(application, "192.0.2.1");
  assert.deepEqual(started, { status: "code-sent", expiresInMinutes: 10, resendAvailableInSeconds: 60 });

  // Only the one-time-passcode email has been sent, and only to the requester.
  assert.equal(sent.length, 1);
  const [otpEmail] = sent;
  assert.ok(otpEmail);
  assert.deepEqual(otpEmail.to, [application.email]);
  assert.equal(otpEmail.from, "Killobyte <no-reply@killobyte.in>");
  assert.equal(otpEmail.apiKey, "Bearer re_test_key");
  const code = readCode(otpEmail);
  const wrongCode = code === "000000" ? "111111" : "000000";

  await assert.rejects(
    betaRequestService.verifyRequest(application.email, wrongCode),
    (error: unknown) => error instanceof betaRequestService.BetaRequestError && error.kind === "invalid-code" && error.attemptsRemaining === 4,
  );
  assert.equal(sent.length, 1, "a wrong code must not send any email");

  // Five wrong codes lock the code, so even the right one is refused afterwards.
  for (let attempt = 0; attempt < 4; attempt += 1) {
    await assert.rejects(betaRequestService.verifyRequest(application.email, wrongCode), betaRequestService.BetaRequestError);
  }
  await assert.rejects(
    betaRequestService.verifyRequest(application.email, code),
    (error: unknown) => error instanceof betaRequestService.BetaRequestError && error.kind === "too-many-attempts",
  );
  assert.equal(sent.length, 1, "a locked code must not send any email");
  // The submission is stored permanently even though it was never verified: form data, IP and time.
  const pending = await betaUserRepository.findByEmail(application.email);
  assert.ok(pending);
  assert.ok(pending._id, "the record has an id from the first submission");
  assert.equal(pending.status, "pending");
  assert.equal(pending.fullName, application.fullName);
  assert.equal(pending.githubUsername, application.githubUsername);
  assert.equal(pending.wantsToContribute, application.wantsToContribute);
  assert.equal(pending.ip, "192.0.2.1");
  assert.ok(pending.requestedAt instanceof Date);
  assert.equal(pending.verifiedAt, null);
  assert.equal(pending.confirmationSentAt, null);
}));

test("a correct code verifies once and sends the confirmation to the user and a notice to the admin", () => withBetaEnvironment(async ({ sent }) => {
  await betaRequestService.startRequest({ ...application, fullName: "Ada <b>Lovelace</b>" }, "192.0.2.2");
  const code = readCode(sent[0] as SentEmail);

  // Two simultaneous submissions of the same right code must still send only one pair of emails.
  const outcomes = await Promise.all([
    betaRequestService.verifyRequest(application.email, code),
    betaRequestService.verifyRequest(application.email, code),
  ]);
  assert.ok(outcomes.every((outcome) => outcome.status === "verified" || outcome.status === "already-verified"));
  assert.equal(sent.length, 3, "one OTP, one confirmation, one admin notice");

  const confirmation = sent.find((email) => email.to.includes(application.email) && email.subject.includes("received"));
  assert.ok(confirmation);
  assert.equal(confirmation.from, "Killobyte <no-reply@killobyte.in>");
  assert.match(confirmation.text, /^Hi Ada <b>Lovelace<\/b>,\n/);
  assert.match(confirmation.text, /You'll get access within 2 to 24 hours/);
  assert.match(confirmation.text, /Regards,\nKillobyte Team/);
  // The HTML copy escapes the name, so a visitor cannot inject markup into the email.
  assert.match(confirmation.html, /Hi Ada &lt;b&gt;Lovelace&lt;\/b&gt;,/);
  assert.doesNotMatch(confirmation.html, /<b>Lovelace/);
  // The HTML follows the approved layout: a "Thank You" hero and a dated footer, with no app or social icons.
  assert.match(confirmation.html, /<h1[^>]*>Thank You<\/h1>/);
  assert.match(confirmation.html, new RegExp(`&copy; ${new Date().getFullYear()} Killobyte`));
  assert.doesNotMatch(confirmation.html, /<img|facebook|instagram|twitter|pinterest|checkout our apps/i);

  const adminNotice = sent.find((email) => email.to.includes(adminAddress));
  assert.ok(adminNotice);
  assert.equal(adminNotice.from, "Killobyte <no-reply@killobyte.in>");
  assert.match(adminNotice.text, /Email: ada@example\.com/);
  assert.match(adminNotice.text, /GitHub: https:\/\/github\.com\/ada/);
  assert.match(adminNotice.text, /Joining as: Beta user and contributor/);

  // Entering the code again, or asking for a new one, does not repeat any email.
  assert.deepEqual(await betaRequestService.verifyRequest(application.email, code), { status: "already-verified" });
  assert.deepEqual(await betaRequestService.startRequest(application, "192.0.2.2"), { status: "already-verified" });
  assert.equal(sent.length, 3);

  // The same record becomes verified, keeping every form field, the IP, the times and the delivery times.
  const user = await betaUserRepository.findByEmail(application.email);
  assert.ok(user);
  assert.ok(user._id, "the user has an id");
  assert.equal(user.status, "verified");
  assert.equal(user.codeHash, null, "a verified user no longer holds a code");
  assert.equal(user.fullName, "Ada <b>Lovelace</b>");
  assert.equal(user.email, application.email);
  assert.equal(user.githubUsername, "ada");
  assert.equal(user.wantsToContribute, true);
  assert.equal(user.ip, "192.0.2.2");
  assert.ok(user.requestedAt instanceof Date && user.verifiedAt instanceof Date);
  assert.ok(user.requestedAt <= user.verifiedAt);
  assert.ok(user.confirmationSentAt && user.adminNotifiedAt);
  assert.equal(await betaUserSchema.betaUserModel().countDocuments({ email: application.email }), 1);
}));

test("expired codes, resend cooldowns and hourly caps are enforced", () => withBetaEnvironment(async ({ sent }) => {
  await betaRequestService.startRequest(application, "192.0.2.3");
  await assert.rejects(
    betaRequestService.startRequest(application, "192.0.2.3"),
    (error: unknown) => error instanceof betaRequestService.BetaRequestError && error.kind === "rate-limited" && (error.retryAfterSeconds ?? 0) > 0,
  );
  assert.equal(sent.length, 1, "a blocked resend must not send an email");

  await betaUserSchema.betaUserModel().updateOne({ email: application.email }, { $set: { codeExpiresAt: new Date(Date.now() - 1000) } });
  await assert.rejects(
    betaRequestService.verifyRequest(application.email, readCode(sent[0] as SentEmail)),
    (error: unknown) => error instanceof betaRequestService.BetaRequestError && error.kind === "code-expired",
  );

  // A new code replaces the old one, and the old one stops working.
  await skipCooldown(application.email);
  await betaRequestService.startRequest(application, "192.0.2.3");
  assert.equal(sent.length, 2);
  const oldCode = readCode(sent[0] as SentEmail);
  const newCode = readCode(sent[1] as SentEmail);
  if (oldCode !== newCode) {
    await assert.rejects(betaRequestService.verifyRequest(application.email, oldCode), betaRequestService.BetaRequestError);
  }

  // The fifth code in an hour is the last one; the sixth is refused.
  for (let sendNumber = 3; sendNumber <= 5; sendNumber += 1) {
    await skipCooldown(application.email);
    await betaRequestService.startRequest(application, "192.0.2.3");
  }
  await skipCooldown(application.email);
  await assert.rejects(
    betaRequestService.startRequest(application, "192.0.2.3"),
    (error: unknown) => error instanceof betaRequestService.BetaRequestError && error.kind === "rate-limited",
  );
  assert.equal(sent.length, 5);
}));

test("one IP address can ask for codes for only ten addresses an hour", () => withBetaEnvironment(async ({ sent }) => {
  for (let index = 0; index < 10; index += 1) {
    await betaRequestService.startRequest({ ...application, email: `person${index}@example.com` }, "192.0.2.4");
  }
  await assert.rejects(
    betaRequestService.startRequest({ ...application, email: "person10@example.com" }, "192.0.2.4"),
    (error: unknown) => error instanceof betaRequestService.BetaRequestError && error.kind === "rate-limited",
  );
  await betaRequestService.startRequest({ ...application, email: "person10@example.com" }, "192.0.2.5");
  assert.equal(sent.length, 11);
}));

test("a failed code email can be retried immediately and never verifies anything", () => {
  let failing = true;
  return withBetaEnvironment(async ({ sent }) => {
    await assert.rejects(
      betaRequestService.startRequest(application, "192.0.2.6"),
      (error: unknown) => error instanceof betaRequestService.BetaRequestError && error.kind === "email-unavailable",
    );
    failing = false;
    await betaRequestService.startRequest(application, "192.0.2.6");
    assert.equal(sent.length, 1);
    // Even the submission whose first email failed is stored, and it is still unverified.
    assert.equal((await betaUserRepository.findByEmail(application.email))?.status, "pending");
    assert.equal(await betaUserSchema.betaUserModel().countDocuments({}), 1);
  }, { failFor: () => failing });
});

test("a failed admin email does not stop the requester's confirmation", () => withBetaEnvironment(async ({ sent }) => {
  await betaRequestService.startRequest(application, "192.0.2.7");
  await betaRequestService.verifyRequest(application.email, readCode(sent[0] as SentEmail));
  assert.ok(sent.some((email) => email.to.includes(application.email) && email.subject.includes("received")));
  const user = await betaUserRepository.findByEmail(application.email);
  assert.equal(user?.adminNotifiedAt, null);
  assert.ok(user?.confirmationSentAt);
}, { failFor: (email) => email.to.includes(adminAddress) }));

test("the HTTP routes validate input, require the website origin, and complete a request", () => withBetaEnvironment(async ({ sent, baseUrl }) => {
  const proxyHeaders = { "X-Killobyte-Client-IP": "192.0.2.8", "X-Killobyte-Proxy-Secret": proxySecret };

  const foreign = await postJson(baseUrl, "/requests", application, { ...proxyHeaders, Origin: "https://evil.example" });
  assert.equal(foreign.status, 403);
  const invalid = await postJson(baseUrl, "/requests", { ...application, email: "not-an-email" }, proxyHeaders);
  assert.equal(invalid.status, 400);
  const noName = await postJson(baseUrl, "/requests", { ...application, fullName: " " }, proxyHeaders);
  assert.equal(noName.status, 400);
  // The GitHub username is optional, but one that is given must still look like a GitHub username.
  const badGithub = await postJson(baseUrl, "/requests", { ...application, githubUsername: "-not valid-" }, proxyHeaders);
  assert.equal(badGithub.status, 400);
  const noIp = await postJson(baseUrl, "/requests", application);
  assert.equal(noIp.status, 503);
  assert.equal(sent.length, 0, "rejected requests must not send email");

  const started = await postJson(baseUrl, "/requests", { ...application, email: "Ada@Example.com " }, proxyHeaders);
  assert.equal(started.status, 200);
  assert.equal(started.body.status, "code-sent");
  assert.deepEqual(sent[0]?.to, ["ada@example.com"]);

  const malformed = await postJson(baseUrl, "/requests/verify", { email: application.email, code: "12ab" }, proxyHeaders);
  assert.equal(malformed.status, 400);
  const code = readCode(sent[0] as SentEmail);
  const wrong = await postJson(baseUrl, "/requests/verify", { email: application.email, code: code === "000000" ? "111111" : "000000" }, proxyHeaders);
  assert.equal(wrong.status, 400);
  assert.equal(wrong.body.error, "InvalidCode");
  assert.equal(sent.length, 1);

  const verified = await postJson(baseUrl, "/requests/verify", { email: application.email, code }, proxyHeaders);
  assert.equal(verified.status, 200);
  assert.equal(verified.body.status, "verified");
  assert.equal(sent.length, 3);
}));

test("a request without a GitHub username is accepted and the admin is told none was given", () => withBetaEnvironment(async ({ sent, baseUrl }) => {
  const proxyHeaders = { "X-Killobyte-Client-IP": "192.0.2.9", "X-Killobyte-Proxy-Secret": proxySecret };
  const withoutGithub = { ...application, email: "grace@example.com", githubUsername: "  " };

  const started = await postJson(baseUrl, "/requests", withoutGithub, proxyHeaders);
  assert.equal(started.status, 200);
  const code = readCode(sent[0] as SentEmail);
  const verified = await postJson(baseUrl, "/requests/verify", { email: withoutGithub.email, code }, proxyHeaders);
  assert.equal(verified.status, 200);

  const adminNotice = sent.find((email) => email.to.includes(adminAddress));
  assert.ok(adminNotice);
  assert.match(adminNotice.text, /GitHub: Not provided/);
  const user = await betaUserRepository.findByEmail(withoutGithub.email);
  assert.equal(user?.githubUsername, null);
}));

const adminSecret = crypto.randomBytes(32).toString("base64");

// Takes an application through email verification and returns its database ID.
async function createVerifiedUser(sent: SentEmail[], details: typeof application) {
  await betaRequestService.startRequest(details, "192.0.2.50");
  const codeEmail = sent.findLast((email) => email.to.includes(details.email));
  assert.ok(codeEmail);
  await betaRequestService.verifyRequest(details.email, readCode(codeEmail));
  return readUserId(details.email);
}

// Reads the ID the admin dashboard would send for one address.
async function readUserId(email: string) {
  const record = await betaUserRepository.findByEmail(email);
  assert.ok(record);
  return String(record._id);
}

// Asks the admin endpoint to give one person access.
function postAccess(baseUrl: string, userId: string, secret = adminSecret) {
  return postJson(new URL(baseUrl).origin, `/api/admin/beta-users/${userId}/access`, {}, { Authorization: `Bearer ${secret}` });
}

// Picks out the welcome emails from everything that was sent.
function findAccessEmails(sent: SentEmail[]) {
  return sent.filter((email) => email.subject.startsWith("You're in!"));
}

test("giving access sends the email for the person's role once", () => withBetaEnvironment(async ({ sent, baseUrl }) => {
  process.env.ADMIN_API_SECRET = adminSecret;
  const betaUserId = await createVerifiedUser(sent, { ...application, fullName: "Bo <i>User</i>", email: "bo@example.com", wantsToContribute: false });
  const contributorId = await createVerifiedUser(sent, application);

  // A double click sends a single email.
  const clicks = await Promise.all([postAccess(baseUrl, betaUserId), postAccess(baseUrl, betaUserId)]);
  assert.deepEqual(clicks.map((click) => click.status).sort(), [200, 409]);
  assert.equal((await postAccess(baseUrl, betaUserId)).body.error, "AlreadyGranted");
  assert.equal((await postAccess(baseUrl, contributorId)).status, 200);

  const [userEmail, contributorEmail, ...extra] = findAccessEmails(sent);
  assert.ok(userEmail && contributorEmail);
  assert.equal(extra.length, 0);
  assert.deepEqual(userEmail.to, ["bo@example.com"]);
  assert.equal(userEmail.from, "Killobyte <no-reply@killobyte.in>");
  assert.match(userEmail.text, /Sign in with this Google account: bo@example\.com/);
  assert.doesNotMatch(userEmail.text, /help build it/);
  assert.match(userEmail.html, /Hi Bo &lt;i&gt;User&lt;\/i&gt;,/);
  assert.deepEqual(contributorEmail.to, [application.email]);
  for (const body of [contributorEmail.text, contributorEmail.html]) assert.match(body, /help build it/);
  for (const email of [userEmail, contributorEmail]) assert.doesNotMatch(email.html + email.text, /\{\{/);
  assert.ok((await betaUserRepository.findById(betaUserId))?.accessGrantedAt instanceof Date);
}));

test("access is refused without the secret, for unverified people and for unknown IDs", () => withBetaEnvironment(async ({ sent, baseUrl }) => {
  process.env.ADMIN_API_SECRET = adminSecret;
  const verifiedId = await createVerifiedUser(sent, application);
  await betaRequestService.startRequest({ ...application, email: "pending@example.com" }, "192.0.2.51");

  for (const wrongSecret of ["", "wrong"]) assert.equal((await postAccess(baseUrl, verifiedId, wrongSecret)).status, 401);
  for (const weakSecret of ["", "short"]) {
    process.env.ADMIN_API_SECRET = weakSecret;
    assert.equal((await postAccess(baseUrl, verifiedId, weakSecret)).status, 503);
  }
  process.env.ADMIN_API_SECRET = adminSecret;
  assert.equal((await postAccess(baseUrl, await readUserId("pending@example.com"))).body.error, "NotVerified");
  assert.equal((await postAccess(baseUrl, "0".repeat(24))).status, 404);
  assert.equal((await postAccess(baseUrl, "not-an-id")).status, 400);
  assert.equal(findAccessEmails(sent).length, 0);
}));

test("a failed access email leaves the person waiting and can be retried", () => {
  let isResendDown = true;
  return withBetaEnvironment(async ({ sent, baseUrl }) => {
    process.env.ADMIN_API_SECRET = adminSecret;
    const userId = await createVerifiedUser(sent, application);
    assert.equal((await postAccess(baseUrl, userId)).body.error, "EmailFailed");
    assert.equal((await betaUserRepository.findById(userId))?.accessGrantedAt, null);
    isResendDown = false;
    assert.equal((await postAccess(baseUrl, userId)).status, 200);
    assert.equal(findAccessEmails(sent).length, 1);
  }, { failFor: (email) => isResendDown && email.subject.startsWith("You're in!") });
});
