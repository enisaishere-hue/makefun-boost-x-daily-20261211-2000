// Carrier program for the boost-x-daily-20261211-2000 entry on make.fun.
//
// The bounty scores four quote posts on X; POSTS.json names them.
// This program validates that list and writes it, unchanged, into the
// output folder, so every run leaves byte-identical output.

import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const botDir: string = process.env.MAKEFUN_BOT_DIR ?? ".";
const outDir: string =
  process.env.MAKEFUN_OUTPUT_DIR ?? (existsSync("/output") ? "/output" : "out");

const rawText: string = readFileSync(join(botDir, "POSTS.json"), "utf8");
const parsed: unknown = JSON.parse(rawText);

if (typeof parsed !== "object" || parsed === null || !("posts" in parsed)) {
  throw new Error("POSTS.json must be an object carrying a posts field");
}

const posts: unknown = (parsed as { posts: unknown }).posts;
if (!Array.isArray(posts) || posts.length < 1 || posts.length > 4) {
  throw new Error("POSTS.json must name between 1 and 4 posts");
}

const handles: Set<string> = new Set();
const seenPosts: Set<string> = new Set();
const postIds: bigint[] = [];

for (const entry of posts) {
  if (typeof entry !== "string") {
    throw new Error(`posts entry is not a string: ${String(entry)}`);
  }
  const match = /^https:\/\/x\.com\/([A-Za-z0-9_]+)\/status\/(\d+)$/.exec(entry);
  if (match === null) {
    throw new Error(`not an X post address: ${entry}`);
  }
  handles.add(match[1].toLowerCase());
  postIds.push(BigInt(match[2]));
  if (seenPosts.has(entry)) {
    throw new Error(`post named twice: ${entry}`);
  }
  seenPosts.add(entry);
}

if (handles.size !== 1) {
  throw new Error("every post must belong to the same X account");
}

// Ids grow with time, so ascending ids mean the list is in posting order.
for (let i = 1; i < postIds.length; i++) {
  if (postIds[i] <= postIds[i - 1]) {
    throw new Error("posts must be listed in posting order, ids ascending");
  }
}

mkdirSync(outDir, { recursive: true });
const destination: string = join(outDir, "POSTS.json");
// One canonical byte form: exactly one trailing newline, whoever edited
// POSTS.json last, so the grader's two runs compare equal.
const canonical: string = rawText.replace(/\s+$/, "") + "\n";
writeFileSync(destination, canonical, "utf8");
chmodSync(destination, 0o644);
console.log(`wrote ${posts.length} post(s) to ${destination}`);
