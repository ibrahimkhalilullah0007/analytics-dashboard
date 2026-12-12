import { channelMeta, deviceMeta, pageSeeds } from "./data";
import type { ChannelKey, DayRecord } from "./data";

export type PeriodSummary = {
  visitors: number;
  sessions: number;
  conversions: number;
  bounceRate: number;
  averageSeconds: number;
  conversionRate: number;
  sessionsPerVisitor: number;
};

export type ChannelSummary = {
  key: ChannelKey;
  name: string;
  color: string;
  sessions: number;
  conversions: number;
  share: number;
  conversionRate: number;
  change: number;
};

export type PageSummary = {
  path: string;
  title: string;
  section: string;
  views: number;
  uniqueVisitors: number;
  conversions: number;
  computedRate: number;
  bounceRate: number;
  share: number;
};

export function changePercent(current: number, previous: number): number {
  if (previous === 0) return 0;
  return ((current - previous) / previous) * 100;
}

export function summarise(records: DayRecord[]): PeriodSummary {
  const visitors = records.reduce((sum, record) => sum + record.visitors, 0);
  const sessions = records.reduce((sum, record) => sum + record.sessions, 0);
  const conversions = records.reduce((sum, record) => sum + record.conversions, 0);
  const bounceRate =
    sessions > 0 ? records.reduce((sum, record) => sum + record.bounceRate * record.sessions, 0) / sessions : 0;
  const averageSeconds =
    sessions > 0 ? records.reduce((sum, record) => sum + record.averageSeconds * record.sessions, 0) / sessions : 0;
  return {
    visitors,
    sessions,
    conversions,
    bounceRate,
    averageSeconds,
    conversionRate: visitors > 0 ? (conversions / visitors) * 100 : 0,
    sessionsPerVisitor: visitors > 0 ? sessions / visitors : 0,
  };
}

export function selectPeriods(dataset: DayRecord[], range: number) {
  return {
    current: dataset.slice(dataset.length - range),
    previous: dataset.slice(dataset.length - range * 2, dataset.length - range),
  };
}

export function summariseChannels(
  current: DayRecord[],
  previous: DayRecord[],
  totalSessions: number,
): ChannelSummary[] {
  return channelMeta.map((channel) => {
    const sessions = current.reduce((sum, record) => sum + record.channels[channel.key], 0);
    const conversions = current.reduce((sum, record) => sum + record.channelConversions[channel.key], 0);
    const previousSessions = previous.reduce((sum, record) => sum + record.channels[channel.key], 0);
    return {
      key: channel.key,
      name: channel.name,
      color: channel.color,
      sessions,
      conversions,
      share: totalSessions > 0 ? (sessions / totalSessions) * 100 : 0,
      conversionRate: sessions > 0 ? (conversions / sessions) * 100 : 0,
      change: changePercent(sessions, previousSessions),
    };
  });
}

export function summariseDevices(current: DayRecord[], totalVisitors: number) {
  return deviceMeta.map((device) => {
    const visitors = current.reduce((sum, record) => sum + record.devices[device.key], 0);
    return {
      ...device,
      visitors,
      share: totalVisitors > 0 ? (visitors / totalVisitors) * 100 : 0,
    };
  });
}

export function summarisePages(range: number, totalSessions: number): PageSummary[] {
  const shareTotal = pageSeeds.reduce((sum, page) => sum + page.share, 0);
  const totalViews = Math.round(totalSessions * 2.34);
  return pageSeeds.map((page, index) => {
    const rangeDrift = 1 + Math.sin((range + index * 7) / 9) * 0.035;
    const views = Math.round(totalViews * (page.share / shareTotal) * rangeDrift);
    const uniqueVisitors = Math.round(views * page.uniqueRatio);
    const conversions = Math.round(uniqueVisitors * (page.conversionRate / 100));
    return {
      path: page.path,
      title: page.title,
      section: page.section,
      views,
      uniqueVisitors,
      conversions,
      computedRate: uniqueVisitors > 0 ? (conversions / uniqueVisitors) * 100 : 0,
      bounceRate: page.bounceRate,
      share: totalViews > 0 ? (views / totalViews) * 100 : 0,
    };
  });
}

export type PageSortKey = "views" | "uniqueVisitors" | "conversions" | "conversionRate" | "bounceRate";

export function filterAndSortPages(
  pages: PageSummary[],
  search: string,
  sortKey: PageSortKey,
  sortDirection: "asc" | "desc",
): PageSummary[] {
  const query = search.trim().toLowerCase();
  const filtered = pages.filter(
    (page) =>
      !query ||
      page.path.toLowerCase().includes(query) ||
      page.title.toLowerCase().includes(query) ||
      page.section.toLowerCase().includes(query),
  );
  const valueFor = (page: PageSummary) => (sortKey === "conversionRate" ? page.computedRate : page[sortKey]);
  return [...filtered].sort((a, b) =>
    sortDirection === "desc" ? valueFor(b) - valueFor(a) : valueFor(a) - valueFor(b),
  );
}

export function groupBuckets(records: DayRecord[], range: number) {
  const bucketSize = range === 7 ? 1 : range === 30 ? 5 : 10;
  const grouped: { label: string; visitors: number; sessions: number; conversions: number }[] = [];
  for (let index = 0; index < records.length; index += bucketSize) {
    const slice = records.slice(index, index + bucketSize);
    grouped.push({
      label: slice[0].label,
      visitors: slice.reduce((sum, record) => sum + record.visitors, 0),
      sessions: slice.reduce((sum, record) => sum + record.sessions, 0),
      conversions: slice.reduce((sum, record) => sum + record.conversions, 0),
    });
  }
  return grouped;
}
