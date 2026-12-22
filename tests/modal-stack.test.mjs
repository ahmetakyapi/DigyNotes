import assert from "node:assert/strict";
import test from "node:test";

import { createModalStack } from "../src/lib/modal-stack.ts";

function setup() {
  const page = { overflow: "" };
  const stack = createModalStack(() => {
    const previous = page.overflow;
    page.overflow = "hidden";
    return () => {
      page.overflow = previous;
    };
  });
  return { page, stack };
}

test("the page scrolls again once every layer is gone, in either order", () => {
  for (const order of [
    [0, 1],
    [1, 0],
  ]) {
    const { page, stack } = setup();
    const close = [stack.open(Symbol()), stack.open(Symbol())];
    assert.equal(page.overflow, "hidden");
    close[order[0]]();
    assert.equal(page.overflow, "hidden");
    close[order[1]]();
    assert.equal(page.overflow, "");
    close[0]();
    assert.equal(page.overflow, "");
  }
});

test("only the top layer answers", () => {
  const { stack } = setup();
  const [below, above] = [Symbol(), Symbol()];
  stack.open(below);
  const closeAbove = stack.open(above);
  assert.equal(stack.isTop(below), false);
  assert.equal(stack.isTop(above), true);
  closeAbove();
  assert.equal(stack.isTop(below), true);
});
