import { describe, expect, it } from "vitest";
import { encodeCsvCell } from "../lib/csv";

describe("spreadsheet-safe lead exports", () => {
  it.each(["=1+1", "+393331234567", "-1+2", "@SUM(1)", "  =1+1", "\t=1+1", "\r=1+1", "\n=1+1"])("neutralizes %j", (value) => {
    expect(encodeCsvCell(value)).toBe(`"'${value}"`);
  });
  it("preserves normal contact text and escapes CSV quotes", () => {
    expect(encodeCsvCell('Mario, "Rossi"')).toBe('"Mario, ""Rossi"""');
    expect(encodeCsvCell("mario@example.com")).toBe('"mario@example.com"');
    expect(encodeCsvCell(45)).toBe('"45"');
  });
});