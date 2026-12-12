import { useMemo, useState } from "react";

type RangeKey = 7 | 30 | 90;

type DayPoint = {
  label: string;
  visitors: number;
  sessions: number;
  conversions: number;
};

type PageRow = {
  path: string;
  title: string;
  views: number;
  uniqueVisitors: number;
  conversionRate: number;
};

type SourceRow = {
  name: string;
  share: number;
  color: string;
  sessions: number;
};

const rangeOptions: { value: RangeKey; label: string }[] = [
  { value: 7, label: "Last 7 days" },
  { value: 30, label: "Last 30 days" },
  { value: 90, label: "Last 90 days" },
];

function formatNumber(value: number): string {
  return Math.round(value).toLocaleString("en-US");
}

function formatPercent(value: number): string {
  return value.toFixed(1) + " percent";
}

function buildSeries(days: RangeKey): DayPoint[] {
  const points: DayPoint[] = [];
  const today = new Date();
  for (let index = days - 1; index >= 0; index -= 1) {
    const date = new Date(today);
    date.setDate(today.getDate() - index);
    const step = days - index;
    const wave = Math.sin(step / 3.1) * 180 + Math.cos(step / 5.7) * 110;
    const growth = step * (days === 90 ? 7 : days === 30 ? 14 : 26);
    const weekendDip = date.getDay() === 0 || date.getDay() === 6 ? 160 : 0;
    const visitors = Math.max(420, 1450 + growth + wave - weekendDip);
    const sessions = visitors * 1.28;
    const conversions = visitors * 0.045 + Math.sin(step / 4) * 6;
    points.push({
      label: date.toLocaleDateString("en-GB", { day: "numeric", month: "short" }),
      visitors: Math.round(visitors),
      sessions: Math.round(sessions),
      conversions: Math.max(8, Math.round(conversions)),
    });
  }
  return points;
}

function buildPages(days: RangeKey): PageRow[] {
  const factor = days / 30;
  const base: PageRow[] = [
    { path: "/", title: "Home page", views: 18420, uniqueVisitors: 12110, conversionRate: 4.8 },
    { path: "/services", title: "Services overview", views: 12940, uniqueVisitors: 8840, conversionRate: 6.2 },
    { path: "/pricing", title: "Pricing page", views: 9875, uniqueVisitors: 7015, conversionRate: 8.4 },
    { path: "/blog/seo-guide", title: "SEO guide article", views: 8640, uniqueVisitors: 6920, conversionRate: 2.9 },
    { path: "/contact", title: "Contact page", views: 5210, uniqueVisitors: 3985, conversionRate: 11.6 },
    { path: "/case-studies", title: "Case studies", views: 4680, uniqueVisitors: 3310, conversionRate: 5.7 },
    { path: "/about", title: "About the team", views: 3925, uniqueVisitors: 2840, conversionRate: 1.8 },
    { path: "/blog/meta-ads", title: "Meta ads article", views: 3410, uniqueVisitors: 2765, conversionRate: 3.4 },
  ];
  return base.map((page) => ({
    ...page,
    views: Math.round(page.views * factor),
    uniqueVisitors: Math.round(page.uniqueVisitors * factor),
  }));
}

function buildSources(totalSessions: number): SourceRow[] {
  const raw = [
    { name: "Organic search", share: 38, color: "#6366f1" },
    { name: "Direct visits", share: 24, color: "#06b6d4" },
    { name: "Social media", share: 18, color: "#ec4899" },
    { name: "Referral sites", share: 12, color: "#f59e0b" },
    { name: "Email campaigns", share: 8, color: "#22c55e" },
  ];
  return raw.map((source) => ({
    ...source,
    sessions: Math.round(totalSessions * (source.share / 100)),
  }));
}

function linePath(points: DayPoint[], width: number, height: number, pad: number): string {
  const max = Math.max(...points.map((point) => point.visitors)) * 1.12;
  const min = Math.min(...points.map((point) => point.visitors)) * 0.82;
  return points
    .map((point, index) => {
      const x = pad + (index / Math.max(1, points.length - 1)) * (width - pad * 2);
      const y = height - pad - ((point.visitors - min) / (max - min)) * (height - pad * 2);
      return (index === 0 ? "M" : "L") + x.toFixed(1) + " " + y.toFixed(1);
    })
    .join(" ");
}

function areaPath(points: DayPoint[], width: number, height: number, pad: number): string {
  const line = linePath(points, width, height, pad);
  return line + " L" + String(width - pad) + " " + String(height - pad) + " L" + String(pad) + " " + String(height - pad) + " Z";
}

export default function App() {
  const [range, setRange] = useState<RangeKey>(30);
  const [search, setSearch] = useState("");
  const [metric, setMetric] = useState<"visitors" | "sessions" | "conversions">("visitors");

  const series = useMemo(() => buildSeries(range), [range]);
  const pages = useMemo(() => buildPages(range), [range]);

  const totals = useMemo(() => {
    const visitors = series.reduce((sum, point) => sum + point.visitors, 0);
    const sessions = series.reduce((sum, point) => sum + point.sessions, 0);
    const conversions = series.reduce((sum, point) => sum + point.conversions, 0);
    const half = Math.floor(series.length / 2);
    const firstHalf = series.slice(0, half).reduce((sum, point) => sum + point.visitors, 0);
    const secondHalf = series.slice(half).reduce((sum, point) => sum + point.visitors, 0);
    const growth = firstHalf > 0 ? ((secondHalf - firstHalf) / firstHalf) * 100 : 0;
    return {
      visitors,
      sessions,
      conversions,
      conversionRate: visitors > 0 ? (conversions / visitors) * 100 : 0,
      bounceRate: range === 7 ? 41.2 : range === 30 ? 38.6 : 36.9,
      growth,
      averageDaily: visitors / series.length,
    };
  }, [series, range]);

  const sources = useMemo(() => buildSources(totals.sessions), [totals.sessions]);

  const filteredPages = pages.filter((page) => {
    const query = search.trim().toLowerCase();
    if (!query) return true;
    return page.path.toLowerCase().includes(query) || page.title.toLowerCase().includes(query);
  });

  const barPoints = useMemo(() => {
    if (range === 7) return series;
    const bucketSize = range === 30 ? 5 : 10;
    const buckets: DayPoint[] = [];
    for (let index = 0; index < series.length; index += bucketSize) {
      const slice = series.slice(index, index + bucketSize);
      buckets.push({
        label: slice[0].label,
        visitors: slice.reduce((sum, point) => sum + point.visitors, 0),
        sessions: slice.reduce((sum, point) => sum + point.sessions, 0),
        conversions: slice.reduce((sum, point) => sum + point.conversions, 0),
      });
    }
    return buckets;
  }, [series, range]);

  const maxBar = Math.max(...barPoints.map((point) => point[metric]));
  const devices = [
    { name: "Mobile", share: 58, color: "#6366f1" },
    { name: "Desktop", share: 34, color: "#06b6d4" },
    { name: "Tablet", share: 8, color: "#f59e0b" },
  ];

  let donutOffset = 25;
  const donutSegments = sources.map((source) => {
    const segment = { ...source, dash: source.share + " " + String(100 - source.share), offset: donutOffset };
    donutOffset -= source.share;
    return segment;
  });

  const kpis = [
    { label: "Visitors", value: formatNumber(totals.visitors), note: "Up " + totals.growth.toFixed(1) + " percent across the period" },
    { label: "Sessions", value: formatNumber(totals.sessions), note: formatNumber(totals.averageDaily) + " visitors per day on average" },
    { label: "Conversions", value: formatNumber(totals.conversions), note: "Sample goal completions in this period" },
    { label: "Conversion rate", value: formatPercent(totals.conversionRate), note: "Conversions divided by visitors" },
    { label: "Bounce rate", value: formatPercent(totals.bounceRate), note: "Sample single page session share" },
  ];

  return (
    <div className="page">
      <header className="hero">
        <div>
          <p className="eyebrow">Portfolio project by Ibrahim Khalil Ullah</p>
          <h1>Website Analytics Dashboard</h1>
          <p className="lead">
            See how a website is performing at a glance. Change the date range,
            compare traffic sources, and search the pages that bring people in.
          </p>
          <p className="sampleNote">Sample data only. Every number on this page is invented for demonstration.</p>
        </div>
        <div className="rangeBox">
          <span>Date range</span>
          <div className="rangeButtons">
            {rangeOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                className={range === option.value ? "range active" : "range"}
                onClick={() => setRange(option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>
          <small>Charts, tables and totals update together.</small>
        </div>
      </header>

      <section className="kpiGrid" aria-label="Key numbers">
        {kpis.map((kpi) => (
          <article className="kpi" key={kpi.label}>
            <span>{kpi.label}</span>
            <strong>{kpi.value}</strong>
            <p>{kpi.note}</p>
          </article>
        ))}
      </section>

      <main className="grid">
        <section className="panel wide">
          <div className="panelHead">
            <div>
              <h2>Visitor trend</h2>
              <p>Daily visitors for the selected period, drawn in code with SVG.</p>
            </div>
            <span className="badge">{series[0].label} to {series[series.length - 1].label}</span>
          </div>
          <svg viewBox="0 0 860 320" className="chart" role="img" aria-label="Line chart of daily visitors">
            <defs>
              <linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#6366f1" stopOpacity="0.38" />
                <stop offset="100%" stopColor="#6366f1" stopOpacity="0.03" />
              </linearGradient>
            </defs>
            {[0, 1, 2, 3].map((row) => (
              <line key={row} x1="44" x2="816" y1={44 + row * 72} y2={44 + row * 72} stroke="#e2e8f0" strokeWidth="1" />
            ))}
            <path d={areaPath(series, 860, 320, 44)} fill="url(#areaFill)" />
            <path d={linePath(series, 860, 320, 44)} fill="none" stroke="#4f46e5" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
            {series.filter((_, index) => index % Math.ceil(series.length / 8) === 0).map((point, index, list) => {
              const originalIndex = series.indexOf(point);
              const max = Math.max(...series.map((item) => item.visitors)) * 1.12;
              const min = Math.min(...series.map((item) => item.visitors)) * 0.82;
              const x = 44 + (originalIndex / Math.max(1, series.length - 1)) * (860 - 88);
              const y = 320 - 44 - ((point.visitors - min) / (max - min)) * (320 - 88);
              return (
                <g key={point.label + String(index)}>
                  <circle cx={x} cy={y} r="6" fill="#fff" stroke="#4f46e5" strokeWidth="4" />
                  <text x={x} y="306" textAnchor={index === list.length - 1 ? "end" : "middle"} className="axisText">{point.label}</text>
                </g>
              );
            })}
          </svg>
          <div className="insight">
            <strong>What this tells you</strong>
            <p>Traffic is growing across the period while weekends dip a little. That pattern helps a team plan content and campaigns around real audience habits.</p>
          </div>
        </section>

        <section className="panel">
          <div className="panelHead">
            <div>
              <h2>Traffic sources</h2>
              <p>Where sample sessions started.</p>
            </div>
          </div>
          <div className="donutWrap">
            <svg viewBox="0 0 200 200" className="donut" role="img" aria-label="Donut chart of traffic sources">
              <circle cx="100" cy="100" r="72" fill="none" stroke="#eef2ff" strokeWidth="30" />
              {donutSegments.map((segment) => (
                <circle
                  key={segment.name}
                  cx="100"
                  cy="100"
                  r="72"
                  fill="none"
                  stroke={segment.color}
                  strokeWidth="30"
                  pathLength={100}
                  strokeDasharray={segment.dash}
                  strokeDashoffset={segment.offset}
                />
              ))}
              <text x="100" y="96" textAnchor="middle" className="donutBig">{formatNumber(totals.sessions)}</text>
              <text x="100" y="120" textAnchor="middle" className="donutSmall">sessions</text>
            </svg>
          </div>
          <ul className="legend">
            {sources.map((source) => (
              <li key={source.name}>
                <span className="dot" style={{ background: source.color }} />
                <span className="legendName">{source.name}</span>
                <strong>{source.share} percent</strong>
                <small>{formatNumber(source.sessions)} sessions</small>
              </li>
            ))}
          </ul>
        </section>

        <section className="panel">
          <div className="panelHead">
            <div>
              <h2>Period comparison</h2>
              <p>Grouped totals for the chosen metric.</p>
            </div>
          </div>
          <div className="metricButtons">
            {(["visitors", "sessions", "conversions"] as const).map((item) => (
              <button key={item} type="button" className={metric === item ? "chip active" : "chip"} onClick={() => setMetric(item)}>
                {item === "visitors" ? "Visitors" : item === "sessions" ? "Sessions" : "Conversions"}
              </button>
            ))}
          </div>
          <svg viewBox="0 0 520 300" className="chart" role="img" aria-label="Bar chart for the selected metric">
            {barPoints.map((point, index) => {
              const slot = 460 / barPoints.length;
              const barWidth = Math.min(54, slot * 0.62);
              const height = Math.max(8, (point[metric] / maxBar) * 205);
              const x = 34 + index * slot + (slot - barWidth) / 2;
              const y = 252 - height;
              return (
                <g key={point.label + String(index)}>
                  <rect x={x} y={y} width={barWidth} height={height} rx="8" fill={index % 2 === 0 ? "#4f46e5" : "#06b6d4"} />
                  <text x={x + barWidth / 2} y={y - 8} textAnchor="middle" className="barValue">{formatNumber(point[metric])}</text>
                  <text x={x + barWidth / 2} y="278" textAnchor="middle" className="axisText">{point.label}</text>
                </g>
              );
            })}
            <line x1="28" x2="500" y1="252" y2="252" stroke="#cbd5e1" strokeWidth="2" />
          </svg>
          <p className="hint">Switch the metric above and the bars rebuild from the same sample series.</p>
        </section>

        <section className="panel">
          <h2>Device split</h2>
          <p className="panelSub">How sample visitors reached the site.</p>
          <div className="deviceList">
            {devices.map((device) => (
              <div key={device.name}>
                <div className="deviceHead">
                  <strong>{device.name}</strong>
                  <span>{device.share} percent</span>
                </div>
                <div className="track">
                  <div className="fill" style={{ width: device.share + "%", background: device.color }} />
                </div>
                <small>{formatNumber(totals.visitors * (device.share / 100))} visitors in this period</small>
              </div>
            ))}
          </div>
          <div className="insight">
            <strong>Design takeaway</strong>
            <p>Mobile leads by a clear margin, so pages must load fast and stay easy to tap on a small screen first.</p>
          </div>
        </section>

        <section className="panel wide">
          <div className="panelHead">
            <div>
              <h2>Top pages</h2>
              <p>Search by page path or page title. Counts follow the selected date range.</p>
            </div>
            <label className="searchBox">
              <span>Search pages</span>
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Try pricing or blog" />
            </label>
          </div>
          {filteredPages.length === 0 ? (
            <div className="empty">
              <h3>No pages match that search</h3>
              <p>Try a shorter word, or clear the search to see every sample page again.</p>
              <button type="button" className="primary" onClick={() => setSearch("")}>Clear search</button>
            </div>
          ) : (
            <div className="tableWrap">
              <table>
                <thead>
                  <tr>
                    <th>Page</th>
                    <th>Views</th>
                    <th>Unique visitors</th>
                    <th>Conversion rate</th>
                    <th>Share of views</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPages.map((page) => {
                    const totalViews = pages.reduce((sum, item) => sum + item.views, 0);
                    const share = (page.views / totalViews) * 100;
                    return (
                      <tr key={page.path}>
                        <td>
                          <strong>{page.title}</strong>
                          <small>{page.path}</small>
                        </td>
                        <td>{formatNumber(page.views)}</td>
                        <td>{formatNumber(page.uniqueVisitors)}</td>
                        <td>{formatPercent(page.conversionRate)}</td>
                        <td>
                          <div className="shareCell">
                            <span>{share.toFixed(1)} percent</span>
                            <div className="track small"><div className="fill" style={{ width: Math.min(100, share * 3) + "%", background: "#6366f1" }} /></div>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>

      <footer className="footer">
        <p>Built with React and TypeScript by Ibrahim Khalil Ullah. Charts are drawn with SVG in code and all data is sample data.</p>
      </footer>
    </div>
  );
}
