import { describe, expect, it } from "vitest";
import { addInterval, isRecurrence, nextDueDate, recurrenceLabel } from "./recurrence";

describe("isRecurrence", () => {
  it("accepts the three cadences and rejects everything else", () => {
    expect(isRecurrence("daily")).toBe(true);
    expect(isRecurrence("weekly")).toBe(true);
    expect(isRecurrence("monthly")).toBe(true);
    expect(isRecurrence("yearly")).toBe(false);
    expect(isRecurrence(null)).toBe(false);
    expect(isRecurrence(undefined)).toBe(false);
    expect(isRecurrence(1)).toBe(false);
  });
});

describe("recurrenceLabel", () => {
  it("capitalizes", () => {
    expect(recurrenceLabel("daily")).toBe("Daily");
    expect(recurrenceLabel("monthly")).toBe("Monthly");
  });
});

describe("addInterval", () => {
  it("adds one day / one week", () => {
    expect(addInterval(new Date(2026, 11, 16), "daily").toDateString()).toBe(new Date(2026, 11, 17).toDateString());
    expect(addInterval(new Date(2026, 11, 16), "weekly").toDateString()).toBe(new Date(2026, 11, 23).toDateString());
  });

  it("adds a month, same day-of-month", () => {
    expect(addInterval(new Date(2026, 11, 16), "monthly").toDateString()).toBe(new Date(2027, 0, 16).toDateString());
  });

  it("clamps Jan 31 to the end of February", () => {
    expect(addInterval(new Date(2027, 0, 31), "monthly").toDateString()).toBe(new Date(2027, 1, 28).toDateString());
    expect(addInterval(new Date(2028, 0, 31), "monthly").toDateString()).toBe(new Date(2028, 1, 29).toDateString()); // leap year
  });

  it("rolls December into January", () => {
    expect(addInterval(new Date(2026, 11, 15), "monthly").toDateString()).toBe(new Date(2027, 0, 15).toDateString());
  });
});

describe("nextDueDate", () => {
  // Frozen "today" for these expectations.
  const today = "2026-12-16";

  it("advances at least one interval past the completed occurrence", () => {
    expect(nextDueDate("2026-12-16", "daily", today)).toBe("2026-12-17");
    expect(nextDueDate("2026-12-16", "weekly", today)).toBe("2026-12-23");
    expect(nextDueDate("2026-12-16", "monthly", today)).toBe("2027-01-16");
  });

  it("completing early books the next occurrence from the due date, not today", () => {
    // Due in 4 days, completed today -> next is due + 1 month.
    expect(nextDueDate("2026-12-20", "monthly", today)).toBe("2027-01-20");
  });

  it("catches up when the task sat overdue", () => {
    // Due 10 days ago, daily: the loop should roll forward to tomorrow.
    expect(nextDueDate("2026-12-06", "daily", today)).toBe("2026-12-17");
  });

  it("catches up across months for a monthly task", () => {
    // Due Oct 10, completed Dec 16: Nov 10 and Dec 10 are past -> Jan 10.
    expect(nextDueDate("2026-10-10", "monthly", today)).toBe("2027-01-10");
  });

  it("falls back to today for a malformed date", () => {
    expect(nextDueDate("", "daily", today)).toBe("2026-12-17");
    expect(nextDueDate("garbage", "monthly", today)).toBe("2027-01-16");
  });
});
