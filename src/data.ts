export type ChannelKey = "organic" | "direct" | "social" | "referral" | "paid" | "email";
export type DeviceKey = "mobile" | "desktop" | "tablet";

export type ChannelMeta = {
  key: ChannelKey;
  name: string;
  color: string;
  baseShare: number;
  conversionBias: number;
};

export type DayRecord = {
  date: Date;
  label: string;
  visitors: number;
  sessions: number;
  conversions: number;
  bounceRate: number;
  averageSeconds: number;
  channels: Record<ChannelKey, number>;
  channelConversions: Record<ChannelKey, number>;
  devices: Record<DeviceKey, number>;
};

export type PageSeed = {
  path: string;
  title: string;
  section: string;
  share: number;
  uniqueRatio: number;
  conversionRate: number;
  bounceRate: number;
};

export const channelMeta: ChannelMeta[] = [
  { key: "organic", name: "Organic search", color: "#6366f1", baseShare: 0.355, conversionBias: 1.08 },
  { key: "direct", name: "Direct visits", color: "#06b6d4", baseShare: 0.205, conversionBias: 0.96 },
  { key: "social", name: "Social media", color: "#ec4899", baseShare: 0.165, conversionBias: 0.72 },
  { key: "referral", name: "Referral sites", color: "#f59e0b", baseShare: 0.105, conversionBias: 0.9 },
  { key: "paid", name: "Paid campaigns", color: "#8b5cf6", baseShare: 0.11, conversionBias: 1.42 },
  { key: "email", name: "Email campaigns", color: "#22c55e", baseShare: 0.06, conversionBias: 1.58 },
];

export const deviceMeta: { key: DeviceKey; name: string; color: string }[] = [
  { key: "mobile", name: "Mobile", color: "#6366f1" },
  { key: "desktop", name: "Desktop", color: "#06b6d4" },
  { key: "tablet", name: "Tablet", color: "#f59e0b" },
];

export const pageSeeds: PageSeed[] = [
  {
    path: "/",
    title: "Home page",
    section: "Core",
    share: 0.205,
    uniqueRatio: 0.66,
    conversionRate: 4.7,
    bounceRate: 34,
  },
  {
    path: "/services",
    title: "Services overview",
    section: "Core",
    share: 0.148,
    uniqueRatio: 0.68,
    conversionRate: 6.4,
    bounceRate: 31,
  },
  {
    path: "/pricing",
    title: "Pricing page",
    section: "Core",
    share: 0.112,
    uniqueRatio: 0.71,
    conversionRate: 8.9,
    bounceRate: 27,
  },
  {
    path: "/blog/seo-guide",
    title: "SEO guide article",
    section: "Content",
    share: 0.098,
    uniqueRatio: 0.8,
    conversionRate: 2.8,
    bounceRate: 46,
  },
  {
    path: "/contact",
    title: "Contact page",
    section: "Core",
    share: 0.064,
    uniqueRatio: 0.76,
    conversionRate: 12.4,
    bounceRate: 22,
  },
  {
    path: "/case-studies",
    title: "Case studies",
    section: "Proof",
    share: 0.057,
    uniqueRatio: 0.7,
    conversionRate: 5.9,
    bounceRate: 33,
  },
  {
    path: "/services/seo",
    title: "SEO service detail",
    section: "Services",
    share: 0.052,
    uniqueRatio: 0.72,
    conversionRate: 7.1,
    bounceRate: 29,
  },
  {
    path: "/services/meta-ads",
    title: "Meta ads service detail",
    section: "Services",
    share: 0.047,
    uniqueRatio: 0.73,
    conversionRate: 7.8,
    bounceRate: 28,
  },
  {
    path: "/about",
    title: "About the team",
    section: "Company",
    share: 0.043,
    uniqueRatio: 0.72,
    conversionRate: 1.9,
    bounceRate: 41,
  },
  {
    path: "/blog/meta-ads",
    title: "Meta ads article",
    section: "Content",
    share: 0.041,
    uniqueRatio: 0.81,
    conversionRate: 3.3,
    bounceRate: 44,
  },
  {
    path: "/blog/landing-pages",
    title: "Landing page article",
    section: "Content",
    share: 0.036,
    uniqueRatio: 0.79,
    conversionRate: 3.7,
    bounceRate: 42,
  },
  {
    path: "/faq",
    title: "Questions and answers",
    section: "Support",
    share: 0.034,
    uniqueRatio: 0.74,
    conversionRate: 2.4,
    bounceRate: 38,
  },
  {
    path: "/blog/analytics",
    title: "Analytics basics article",
    section: "Content",
    share: 0.031,
    uniqueRatio: 0.82,
    conversionRate: 2.6,
    bounceRate: 45,
  },
  {
    path: "/book-a-call",
    title: "Book a call page",
    section: "Core",
    share: 0.032,
    uniqueRatio: 0.78,
    conversionRate: 14.2,
    bounceRate: 19,
  },
];

function seededNoise(seed: number): number {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
}

function splitTotal(total: number, weights: number[]): number[] {
  const weightSum = weights.reduce((sum, weight) => sum + weight, 0);
  const raw = weights.map((weight) => (total * weight) / weightSum);
  const rounded = raw.map((value) => Math.floor(value));
  let remainder = total - rounded.reduce((sum, value) => sum + value, 0);
  const order = raw
    .map((value, index) => ({ index, fraction: value - Math.floor(value) }))
    .sort((a, b) => b.fraction - a.fraction);
  for (const item of order) {
    if (remainder <= 0) break;
    rounded[item.index] += 1;
    remainder -= 1;
  }
  return rounded;
}

export function buildDataset(totalDays = 180): DayRecord[] {
  const records: DayRecord[] = [];
  const today = new Date();
  today.setHours(12, 0, 0, 0);

  for (let offset = totalDays - 1; offset >= 0; offset -= 1) {
    const date = new Date(today);
    date.setDate(today.getDate() - offset);
    const age = totalDays - 1 - offset;
    const weekday = date.getDay();
    const weekendFactor = weekday === 0 ? 0.76 : weekday === 6 ? 0.82 : weekday === 2 || weekday === 3 ? 1.09 : 1;
    const growth = 1 + age * 0.0038;
    const wave = 1 + Math.sin(age / 6.4) * 0.09 + Math.cos(age / 11.7) * 0.055;
    const campaignPulse = age % 28 >= 21 && age % 28 <= 24 ? 1.14 : 1;
    const noise = 0.92 + seededNoise(age + 17) * 0.16;
    const visitors = Math.max(520, Math.round(1280 * growth * wave * weekendFactor * campaignPulse * noise));
    const sessions = Math.round(visitors * (1.22 + seededNoise(age + 91) * 0.14));
    const conversionRate = 0.039 + Math.sin(age / 15) * 0.004 + seededNoise(age + 43) * 0.006;
    const conversions = Math.max(12, Math.round(visitors * conversionRate));

    const channelWeights = channelMeta.map((channel, index) => {
      const drift =
        channel.key === "organic"
          ? 1 + age * 0.0011
          : channel.key === "paid"
            ? campaignPulse
            : channel.key === "email"
              ? age % 7 === 2
                ? 1.65
                : 0.72
              : channel.key === "social"
                ? 1 + Math.sin(age / 5.2 + index) * 0.16
                : 1;
      return channel.baseShare * drift * (0.9 + seededNoise(age * 3 + index * 29) * 0.2);
    });
    const channelSessions = splitTotal(sessions, channelWeights);
    const conversionWeights = channelMeta.map((channel, index) => channelSessions[index] * channel.conversionBias);
    const channelConversionCounts = splitTotal(conversions, conversionWeights);

    const channels = {} as Record<ChannelKey, number>;
    const channelConversions = {} as Record<ChannelKey, number>;
    channelMeta.forEach((channel, index) => {
      channels[channel.key] = channelSessions[index];
      channelConversions[channel.key] = channelConversionCounts[index];
    });

    const mobileShare = 0.55 + Math.sin(age / 19) * 0.025 + (weekendFactor < 1 ? 0.045 : 0);
    const tabletShare = 0.07 + seededNoise(age + 7) * 0.015;
    const deviceCounts = splitTotal(visitors, [mobileShare, 1 - mobileShare - tabletShare, tabletShare]);

    records.push({
      date,
      label: date.toLocaleDateString("en-GB", { day: "numeric", month: "short" }),
      visitors,
      sessions,
      conversions,
      bounceRate: 40.5 - age * 0.018 + Math.sin(age / 8) * 1.6 + seededNoise(age + 61) * 1.8,
      averageSeconds: Math.round(168 + age * 0.28 + Math.sin(age / 9) * 18 + seededNoise(age + 23) * 24),
      channels,
      channelConversions,
      devices: { mobile: deviceCounts[0], desktop: deviceCounts[1], tablet: deviceCounts[2] },
    });
  }
  return records;
}
