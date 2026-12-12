// Carrier program for the boost-x-daily-20261211-2000 entry on make.fun.
// The scored artifact is the set of X quote posts named in POSTS.json;
// this program checks that list and writes it to the output folder,
// byte for byte the same on every run.

import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const sourceDir: string = process.env.MAKEFUN_BOT_DIR ?? ".";
const outputDir: string =
  process.env.MAKEFUN_OUTPUT_DIR ?? (existsSync("/output") ? "/output" : "out");

const raw: string = readFileSync(join(sourceDir, "POSTS.json"), "utf8");
const parsed: unknown = JSON.parse(raw);

if (typeof parsed !== "object" || parsed === null || !("posts" in parsed)) {
  throw new Error("POSTS.json must be an object with a posts field");
}

const posts: unknown = (parsed as { posts: unknown }).posts;
if (!Array.isArray(posts) || posts.length < 1 || posts.length > 4) {
  throw new Error("POSTS.json must list between 1 and 4 posts");
}

const accounts: Set<string> = new Set();
const seen: Set<string> = new Set();
for (const post of posts) {
  if (typeof post !== "string") {
    throw new Error(`post entry is not a string: ${String(post)}`);
  }
  const match = /^https:\/\/x\.com\/([A-Za-z0-9_]+)\/status\/\d+$/.exec(post);
  if (match === null) {
    throw new Error(`not an X post address: ${post}`);
  }
  accounts.add(match[1].toLowerCase());
  if (seen.has(post)) {
    throw new Error(`post listed twice: ${post}`);
  }
  seen.add(post);
}
if (accounts.size !== 1) {
  throw new Error("all posts must belong to one X account");
}

// Post ids grow with time; require the list in posting order so the
// entry reads the same way it was posted and a shuffled edit is caught.
const ids: bigint[] = posts.map((post) =>
  BigInt((post as string).split("/status/")[1]),
);
for (let i = 1; i < ids.length; i++) {
  if (ids[i] <= ids[i - 1]) {
    throw new Error("posts must be listed in posting order (ids ascending)");
  }
}

mkdirSync(outputDir, { recursive: true });
const destination: string = join(outputDir, "POSTS.json");
writeFileSync(destination, raw.endsWith("\n") ? raw : raw + "\n", "utf8");
chmodSync(destination, 0o644);
console.log(`wrote ${posts.length} post(s) to ${destination}`);
