import { describe, expect, it } from "vitest";
import { buildDataset } from "./data";
import {
  changePercent,
  filterAndSortPages,
  groupBuckets,
  selectPeriods,
  summarise,
  summariseChannels,
  summariseDevices,
  summarisePages,
} from "./logic";

const dataset = buildDataset(180);

describe("sample dataset", () => {
  it("builds one record per day with internally consistent breakdowns", () => {
    expect(dataset).toHaveLength(180);
    for (const record of dataset) {
      const channelSessions = Object.values(record.channels).reduce((sum, value) => sum + value, 0);
      const channelConversions = Object.values(record.channelConversions).reduce((sum, value) => sum + value, 0);
      const deviceVisitors = Object.values(record.devices).reduce((sum, value) => sum + value, 0);
      expect(channelSessions).toBe(record.sessions);
      expect(channelConversions).toBe(record.conversions);
      expect(deviceVisitors).toBe(record.visitors);
      expect(record.visitors).toBeGreaterThan(0);
    }
  });

  it("is deterministic apart from the calendar dates", () => {
    const again = buildDataset(180);
    expect(again.map((record) => record.visitors)).toEqual(dataset.map((record) => record.visitors));
  });
});

describe("period selection and aggregation", () => {
  it("selects the current period and the matching period before it", () => {
    const { current, previous } = selectPeriods(dataset, 30);
    expect(current).toHaveLength(30);
    expect(previous).toHaveLength(30);
    expect(current[0].date.getTime()).toBeGreaterThan(previous[previous.length - 1].date.getTime());
    expect(current[current.length - 1]).toBe(dataset[dataset.length - 1]);
  });

  it("recomputes totals when the range changes", () => {
    const week = summarise(selectPeriods(dataset, 7).current);
    const month = summarise(selectPeriods(dataset, 30).current);
    const quarter = summarise(selectPeriods(dataset, 90).current);
    expect(month.visitors).toBeGreaterThan(week.visitors);
    expect(quarter.visitors).toBeGreaterThan(month.visitors);
  });

  it("derives conversion rate and sessions per visitor from the totals", () => {
    const totals = summarise(selectPeriods(dataset, 30).current);
    expect(totals.conversionRate).toBeCloseTo((totals.conversions / totals.visitors) * 100, 6);
    expect(totals.sessionsPerVisitor).toBeCloseTo(totals.sessions / totals.visitors, 6);
    expect(totals.bounceRate).toBeGreaterThan(0);
    expect(totals.bounceRate).toBeLessThan(100);
  });

  it("handles an empty period without dividing by zero", () => {
    const totals = summarise([]);
    expect(totals.visitors).toBe(0);
    expect(totals.conversionRate).toBe(0);
    expect(totals.sessionsPerVisitor).toBe(0);
  });
});

describe("changePercent", () => {
  it("reports growth and decline against the previous value", () => {
    expect(changePercent(120, 100)).toBeCloseTo(20);
    expect(changePercent(80, 100)).toBeCloseTo(-20);
    expect(changePercent(100, 100)).toBe(0);
  });

  it("returns zero when there is no previous value", () => {
    expect(changePercent(50, 0)).toBe(0);
  });
});

describe("channel and device summaries", () => {
  it("channel sessions add up to the period total and shares add up to one hundred", () => {
    const { current, previous } = selectPeriods(dataset, 30);
    const totals = summarise(current);
    const channels = summariseChannels(current, previous, totals.sessions);
    expect(channels).toHaveLength(6);
    expect(channels.reduce((sum, channel) => sum + channel.sessions, 0)).toBe(totals.sessions);
    expect(channels.reduce((sum, channel) => sum + channel.share, 0)).toBeCloseTo(100, 4);
    expect(channels.reduce((sum, channel) => sum + channel.conversions, 0)).toBe(totals.conversions);
  });

  it("device visitors add up to the period visitor total", () => {
    const { current } = selectPeriods(dataset, 90);
    const totals = summarise(current);
    const devices = summariseDevices(current, totals.visitors);
    expect(devices.reduce((sum, device) => sum + device.visitors, 0)).toBe(totals.visitors);
    expect(devices.reduce((sum, device) => sum + device.share, 0)).toBeCloseTo(100, 4);
  });
});

describe("page summaries, search and sorting", () => {
  it("scales page views with the sessions in the period", () => {
    const small = summarisePages(7, 10000);
    const large = summarisePages(30, 40000);
    const smallViews = small.reduce((sum, page) => sum + page.views, 0);
    const largeViews = large.reduce((sum, page) => sum + page.views, 0);
    expect(largeViews).toBeGreaterThan(smallViews);
    expect(small).toHaveLength(14);
  });

  it("searches by title, path and section", () => {
    const pages = summarisePages(30, 50000);
    expect(filterAndSortPages(pages, "pricing", "views", "desc")).toHaveLength(1);
    expect(filterAndSortPages(pages, "/blog", "views", "desc").length).toBeGreaterThan(2);
    expect(filterAndSortPages(pages, "content", "views", "desc").length).toBeGreaterThan(2);
    expect(filterAndSortPages(pages, "nothingmatches", "views", "desc")).toHaveLength(0);
  });

  it("sorts in both directions by the chosen column", () => {
    const pages = summarisePages(30, 50000);
    const descending = filterAndSortPages(pages, "", "views", "desc");
    const ascending = filterAndSortPages(pages, "", "views", "asc");
    expect(descending[0].views).toBeGreaterThanOrEqual(descending[1].views);
    expect(ascending[0].views).toBeLessThanOrEqual(ascending[1].views);
    expect(descending[0].path).toBe(ascending[ascending.length - 1].path);
    const byRate = filterAndSortPages(pages, "", "conversionRate", "desc");
    expect(byRate[0].computedRate).toBeGreaterThanOrEqual(byRate[1].computedRate);
  });
});

describe("groupBuckets", () => {
  it("groups each range into readable bars that keep the same total", () => {
    for (const range of [7, 30, 90]) {
      const { current } = selectPeriods(dataset, range);
      const buckets = groupBuckets(current, range);
      expect(buckets.reduce((sum, bucket) => sum + bucket.visitors, 0)).toBe(
        current.reduce((sum, record) => sum + record.visitors, 0),
      );
    }
    expect(groupBuckets(selectPeriods(dataset, 7).current, 7)).toHaveLength(7);
    expect(groupBuckets(selectPeriods(dataset, 30).current, 30)).toHaveLength(6);
    expect(groupBuckets(selectPeriods(dataset, 90).current, 90)).toHaveLength(9);
  });
});
