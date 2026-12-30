import { expect, test } from "vitest";

import { classify } from "./util";

test("classify keeps a name with one space as one class", () => {
  expect(classify("Node 1")).toBe("node-1");
});

test("classify turns every space into a hyphen", () => {
  expect(classify("Tokyo Core 01")).toBe("tokyo-core-01");
  expect(classify("A B C D")).toBe("a-b-c-d");
});

test("classify of a name with spaces is a single class token", () => {
  // The link element gets `link ${classify(source)} ...`. A space inside would split the name into several classes,
  // and a selector such as `.link.${classify(name)}` in the removable node plugin would not match one element.
  expect(classify("Tokyo Core 01")).not.toMatch(/\s/);
});
