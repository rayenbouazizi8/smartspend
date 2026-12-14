import { describe, expect, it } from "vitest";
import { confidenceLevel, formatCurrency, formatPercent, todayIso } from "./format";
import { describeError } from "./api";

describe("format helpers", () => {
  it("formats USD", () => {
    expect(formatCurrency(1234.5)).toBe("$1,234.50");
  });

  it("formats percentages", () => {
    expect(formatPercent(0.9048, 1)).toBe("90.5%");
  });

  it("maps confidence to levels around the threshold", () => {
    expect(confidenceLevel(0.4, 0.6)).toBe("low");
    expect(confidenceLevel(0.65, 0.6)).toBe("medium");
    expect(confidenceLevel(0.9, 0.6)).toBe("high");
  });

  it("returns an ISO date", () => {
    expect(todayIso()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe("describeError", () => {
  it("reads string details", () => {
    expect(describeError({ detail: "Model is not loaded." })).toEqual(["Model is not loaded."]);
  });

  it("reads pydantic validation details", () => {
    const body = {
      detail: [{ loc: ["body", "currency"], msg: "Value error, currency EUR is not supported" }],
    };
    expect(describeError(body)).toEqual(["currency: currency EUR is not supported"]);
  });
});
