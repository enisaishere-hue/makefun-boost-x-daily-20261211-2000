// boost-x-daily-20261211-2000 carrier.
//
// The entry is four X quote posts; POSTS.json is the list the bounty
// reads. Running this file checks the list against the bounty's shape
// (one account, one to four posts, posting order) and copies it into
// the output directory in one canonical byte form.

import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

type PostsFile = { posts: string[] };

function loadPosts(dir: string): { text: string; posts: string[] } {
  const text = readFileSync(join(dir, "POSTS.json"), "utf8");
  const data: unknown = JSON.parse(text);
  if (typeof data !== "object" || data === null || !("posts" in data)) {
    throw new Error("POSTS.json: expected an object with a posts array");
  }
  const list = (data as PostsFile).posts;
  if (!Array.isArray(list) || list.length === 0 || list.length > 4) {
    throw new Error("POSTS.json: name between one and four posts");
  }
  return { text, posts: list };
}

function checkPosts(posts: string[]): void {
  const address = /^https:\/\/x\.com\/([A-Za-z0-9_]+)\/status\/(\d+)$/;
  const owners = new Set<string>();
  let previousId = 0n;
  for (const url of posts) {
    const parts = address.exec(url);
    if (parts === null) throw new Error(`POSTS.json: not an X post URL: ${url}`);
    owners.add(parts[1].toLowerCase());
    const id = BigInt(parts[2]);
    if (id <= previousId) {
      throw new Error("POSTS.json: keep the posts in the order they were posted");
    }
    previousId = id;
  }
  if (owners.size !== 1) {
    throw new Error("POSTS.json: all posts must come from one X account");
  }
}

const sourceDir = process.env.MAKEFUN_BOT_DIR ?? ".";
const targetDir =
  process.env.MAKEFUN_OUTPUT_DIR ?? (existsSync("/output") ? "/output" : "out");

const { text, posts } = loadPosts(sourceDir);
checkPosts(posts);
if (new Set(posts).size !== posts.length) {
  throw new Error("POSTS.json: the same post is named more than once");
}

mkdirSync(targetDir, { recursive: true });
const outFile = join(targetDir, "POSTS.json");
writeFileSync(outFile, text.replace(/\s+$/, "") + "\n", "utf8");
chmodSync(outFile, 0o644);
console.log(`POSTS.json validated: ${posts.length} post(s) -> ${outFile}`);
