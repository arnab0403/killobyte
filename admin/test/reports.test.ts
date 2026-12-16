import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";
import { MongoMemoryServer } from "mongodb-memory-server";
import { closeDatabase, getDatabase } from "../lib/database";
import { readPageParam } from "../lib/page-request";
import { listRecentDays, readDayStart, readReportingDay } from "../lib/reporting-day";
import { countBetaRequests, findBetaRequests } from "../modules/beta-requests/beta-requests.repository";
import { readBetaListRequest } from "../modules/beta-requests/beta-requests.request";
import { findGuestUsage, sumGuestUsage } from "../modules/guests/guests.repository";
import { sumAccountCompression } from "../modules/overview/overview.repository";
import { countNewUsersByDay, countUsers, findUserUsage } from "../modules/users/users.repository";
import { readUserListRequest } from "../modules/users/users.request";
import { countVisitorsByDay } from "../modules/visitors/visitors.repository";

// Matches the MongoDB version that the API tests run on.
const mongoVersion = "8.2.6";
let server: MongoMemoryServer | undefined;
const beforeMidnight = new Date("2026-12-15T18:29:59Z");
const afterMidnight = new Date("2026-12-15T18:30:00Z");

// Fills a disposable database with accounts, uploads and visits on both sides of midnight in India.
before(async () => {
  if (!process.env.TEST_MONGODB_URI) server = await MongoMemoryServer.create({ binary: { version: mongoVersion } });
  process.env.MONGODB_URI = process.env.TEST_MONGODB_URI ?? server?.getUri();
  process.env.MONGODB_DB_NAME = `killobyte_admin_test_${randomUUID().replaceAll("-", "")}`;
  const database = getDatabase();
  await database.collection<{ _id: string; [field: string]: unknown }>("users").insertMany([
    { _id: "asha", name: "Asha", email: "asha@example.com", plan: "premium", lastIp: "192.0.2.1", createdAt: beforeMidnight, lastLoginAt: afterMidnight, secret: "hidden" },
    { _id: "ben", name: "Ben (.*)", email: "ben@example.com", createdAt: afterMidnight, lastLoginAt: beforeMidnight },
    { _id: "cy", name: "Cy", email: "cy@example.com", createdAt: afterMidnight, lastLoginAt: afterMidnight },
  ]);
  await database.collection("optimizationResults").insertMany([
    { userId: "asha", originalBytes: 1000, optimizedBytes: 400 },
    { userId: "asha", originalBytes: 500, optimizedBytes: 300 },
    { userId: "ben", originalBytes: 5000, optimizedBytes: 4900 },
  ]);
  await database.collection("uploadCompressionUsage").insertMany([
    { day: "2026-12-15", userId: "asha", ip: null, images: 3, originalBytes: 900, optimizedBytes: 600, updatedAt: beforeMidnight },
    { day: "2026-12-15", userId: null, ip: "192.0.2.9", images: 2, originalBytes: 200, optimizedBytes: 100, updatedAt: beforeMidnight },
    { day: "2026-12-16", userId: null, ip: "192.0.2.9", images: 1, originalBytes: 100, optimizedBytes: 50, updatedAt: afterMidnight },
    { day: "2026-12-16", userId: null, ip: "192.0.2.8", images: 1, originalBytes: 1000, optimizedBytes: 100, updatedAt: afterMidnight },
  ]);
  await database.collection("betaUsers").insertMany([
    { fullName: "New", email: "new@example.com", githubUsername: null, wantsToContribute: false, status: "verified", requestedAt: afterMidnight, codeHash: "hidden", ip: "192.0.2.7" },
    { fullName: "Old", email: "old@example.com", githubUsername: "old", wantsToContribute: true, status: "verified", requestedAt: beforeMidnight, accessGrantedAt: null },
    { fullName: "In", email: "in@example.com", wantsToContribute: false, status: "verified", requestedAt: beforeMidnight, accessGrantedAt: afterMidnight },
    { fullName: "Pending", email: "pending@example.com", wantsToContribute: false, status: "pending", requestedAt: beforeMidnight },
  ]);
  await database.collection("visitorIps").insertMany([
    { ip: "192.0.2.1", firstSeenAt: beforeMidnight }, { ip: "192.0.2.9", firstSeenAt: afterMidnight },
  ]);
  await database.collection("dailyVisits").insertMany([
    { day: "2026-12-14", ip: "192.0.2.1" }, { day: "2026-12-15", ip: "192.0.2.1" },
    { day: "2026-12-16", ip: "192.0.2.1" }, { day: "2026-12-16", ip: "192.0.2.9" },
  ]);
});

after(async () => {
  await getDatabase().dropDatabase();
  await closeDatabase();
  await server?.stop();
});

test("each user's Drive and device compression is combined with their IP", async () => {
  const { users, total } = await findUserUsage({ search: "", sort: "saved", page: 1 });
  assert.equal(total, 3);
  assert.deepEqual(users.map((user) => user.id), ["asha", "ben", "cy"]);
  assert.deepEqual(users[0], {
    id: "asha", name: "Asha", email: "asha@example.com", plan: "premium", lastIp: "192.0.2.1",
    createdAt: beforeMidnight, lastLoginAt: afterMidnight,
    driveImages: 2, deviceImages: 3, images: 5, originalBytes: 2400, optimizedBytes: 1300, bytesSaved: 1100,
  });
  assert.deepEqual([users[2].images, users[2].bytesSaved, users[2].lastIp, users[2].plan], [0, 0, null, "free"]);
});

test("users can be sorted, searched literally and paged", async () => {
  const byOriginal = await findUserUsage({ search: "", sort: "original", page: 1 });
  assert.equal(byOriginal.users[0].id, "ben");
  for (const [search, expected] of [["ASHA@", ["asha"]], ["(.*)", ["ben"]], ["192.0.2.1", ["asha"]], ["nobody", []]] as const) {
    const found = await findUserUsage({ search, sort: "saved", page: 1 });
    assert.deepEqual(found.users.map((user) => user.id), expected);
    assert.equal(found.total, expected.length);
  }
  assert.deepEqual((await findUserUsage({ search: "", sort: "saved", page: 2 })).users, []);
});

test("compression without an account is grouped by IP and kept out of account totals", async () => {
  const guests = await findGuestUsage(1);
  assert.deepEqual(guests.map(({ ip, images, bytesSaved }) => ({ ip, images, bytesSaved })), [
    { ip: "192.0.2.8", images: 1, bytesSaved: 900 }, { ip: "192.0.2.9", images: 3, bytesSaved: 150 },
  ]);
  assert.deepEqual(await sumGuestUsage(), { guests: 2, images: 4, bytesSaved: 1050 });
  assert.deepEqual(await sumAccountCompression(), { images: 6, bytesSaved: 1200 });
});

test("new users and visitors are counted by India calendar day", async () => {
  assert.equal(await countUsers(), 3);
  const newUsers = await countNewUsersByDay(readDayStart("2026-12-15"));
  assert.deepEqual(newUsers.sort((a, b) => a.day.localeCompare(b.day)), [{ day: "2026-12-15", count: 1 }, { day: "2026-12-16", count: 2 }]);
  const visitors = await countVisitorsByDay("2026-12-15");
  assert.deepEqual(visitors.sort((a, b) => a.day.localeCompare(b.day)), [
    { day: "2026-12-15", newVisitors: 1, returningVisitors: 0 },
    { day: "2026-12-16", newVisitors: 1, returningVisitors: 1 },
  ]);
});

test("beta requests are split by state, oldest waiting first, without verification data", async () => {
  assert.deepEqual(await countBetaRequests(), { waiting: 2, granted: 1, unverified: 1 });
  const waiting = await findBetaRequests("waiting", 1);
  assert.deepEqual(waiting.map(({ fullName }) => fullName), ["Old", "New"]);
  assert.deepEqual(Object.keys(waiting[1]).sort(), ["accessGrantedAt", "email", "fullName", "githubUsername", "id", "requestedAt", "wantsToContribute"]);
  assert.match(waiting[1].id, /^[a-f\d]{24}$/);
  assert.deepEqual((await findBetaRequests("granted", 1)).map(({ fullName }) => fullName), ["In"]);
  assert.deepEqual((await findBetaRequests("unverified", 1)).map(({ fullName }) => fullName), ["Pending"]);
  assert.deepEqual(readBetaListRequest({ status: "toString" }), { filter: "waiting", page: 1 });
});

test("days and address parameters are read safely", () => {
  assert.equal(readReportingDay(beforeMidnight), "2026-12-15");
  assert.equal(readReportingDay(afterMidnight), "2026-12-16");
  assert.equal(readDayStart("2026-12-16").toISOString(), afterMidnight.toISOString());
  assert.deepEqual(listRecentDays(3, new Date("2027-01-01T00:00:00Z")), ["2026-12-30", "2026-12-31", "2027-01-01"]);
  for (const bad of [undefined, "0", "-1", "1.5", "abc", "99999999", ["2", "3"]]) assert.equal(readPageParam(bad), 1);
  assert.equal(readPageParam("4"), 4);
  assert.deepEqual(readUserListRequest({ sort: "constructor", search: ["a"], page: "x" }), { search: "", sort: "saved", page: 1 });
});
