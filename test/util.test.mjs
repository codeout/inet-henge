import assert from "node:assert/strict";
import { test } from "node:test";

import { classify } from "../src/util.ts";

test("classify keeps a name with one space as one class", () => {
  assert.equal(classify("Node 1"), "node-1");
});

test("classify turns every space into a hyphen", () => {
  assert.equal(classify("Tokyo Core 01"), "tokyo-core-01");
  assert.equal(classify("A B C D"), "a-b-c-d");
});

test("classify of a name with spaces is a single class token", () => {
  // The link element gets `link ${classify(source)} ...`. A space inside would split the name into several classes,
  // and a selector such as `.link.${classify(name)}` in the removable node plugin would not match one element.
  assert.doesNotMatch(classify("Tokyo Core 01"), /\s/);
});
