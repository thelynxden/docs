import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { excerpt, searcher } from "./search.ts";

// The real index: run `npm run content` first
const search = searcher(JSON.parse(readFileSync("public/content/search.json", "utf8")));
const first = (q: string) => search(q)[0]?.href;

test("a pasted compiler message finds its error page", () => {
  assert.equal(first("[E0136] Error: this value may be null: it is `string?`"), "/E0136");
  assert.equal(first("e0128"), "/E0128");
});
test("common words lead to the right page", () => {
  assert.equal(first("list"), "/std/collections/List");
  assert.equal(first("json"), "/std/json");
  assert.equal(first("den add"), "/den#den-add");
  assert.equal(first("List.add"), "/std/collections/List/add");
  assert.equal(first("substring"), "/std/core/string/substring");
  assert.equal(first("readLines"), "/std/filesystem/readLines");
  assert.match(first("null")!, /^\/null-safety/);
  assert.match(first("inherit")!, /^\/classes/);
});
test("odd input is safe", () => {
  assert.deepEqual(search("zzzz"), []);
  assert.deepEqual(search("   "), []);
  assert.doesNotThrow(() => { search("( [ * ?? \\"); excerpt("a (b) [c]", ["(b", "["]); });
});
test("an excerpt keeps its text and marks the match", () => {
  assert.deepEqual(excerpt("Sorts a list", ["list"]), [{ text: "Sorts a ", match: false }, { text: "list", match: true }]);
});
