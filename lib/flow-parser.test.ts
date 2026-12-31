import { describe, expect, it } from "vitest";
import { parseProcess } from "@/lib/flow-parser";

describe("parseProcess", () => {
  it("parses a simple list of steps", () => {
    const model = parseProcess(
      "User signs up, then verifies email, then creates a profile",
    );

    expect(model).not.toBeNull();
    expect(model!.decision).toBeNull();
    expect(model!.pre).toEqual([
      "User signs up",
      "verifies email",
      "creates a profile",
    ]);
    expect(model!.yes).toEqual([]);
    expect(model!.no).toEqual([]);
    expect(model!.post).toEqual([]);
  });

  it('parses a sentence with "if … otherwise …"', () => {
    const model = parseProcess(
      "Customer places order, then we check stock, if in stock ship it, otherwise notify customer",
    );

    expect(model).not.toBeNull();
    expect(model!.pre).toEqual(["Customer places order", "we check stock"]);
    expect(model!.decision).toEqual({ cond: "in stock" });
    expect(model!.yes).toEqual(["ship it"]);
    expect(model!.no).toEqual(["notify customer"]);
    expect(model!.post).toEqual([]);
  });

  it('parses a sentence starting with "If"', () => {
    const model = parseProcess(
      "If payment fails notify customer, otherwise mark as paid",
    );

    expect(model).not.toBeNull();
    expect(model!.pre).toEqual([]);
    expect(model!.decision).toEqual({ cond: "payment fails" });
    expect(model!.yes).toEqual(["notify customer"]);
    expect(model!.no).toEqual(["mark as paid"]);
    expect(model!.post).toEqual([]);
  });

  it("rejoins steps that continue after an otherwise branch", () => {
    const model = parseProcess(
      "Receive support ticket, if urgent assign to engineer, otherwise add to queue, then close ticket",
    );

    expect(model).not.toBeNull();
    expect(model!.pre).toEqual(["Receive support ticket"]);
    expect(model!.decision).toEqual({ cond: "urgent" });
    expect(model!.yes).toEqual(["assign to engineer"]);
    expect(model!.no).toEqual(["add to queue"]);
    expect(model!.post).toEqual(["close ticket"]);
  });
});
