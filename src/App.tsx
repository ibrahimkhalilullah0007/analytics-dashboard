import { useMemo, useState } from "react";
import type { MouseEvent } from "react";
import { buildDataset } from "./data";
import type { ChannelKey } from "./data";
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
import type { PageSortKey } from "./logic";
import Journey from "./Journey";

type RangeKey = 7 | 30 | 90;
type MetricKey = "visitors" | "sessions" | "conversions";
type SortKey = PageSortKey;

const rangeOptions: { value: RangeKey; label: string }[] = [
  { value: 7, label: "Last 7 days" },
  { value: 30, label: "Last 30 days" },
  { value: 90, label: "Last 90 days" },
];

const metricMeta: Record<MetricKey, { label: string; color: string }> = {
  visitors: { label: "Visitors", color: "#a3e635" },
  sessions: { label: "Sessions", color: "#6ee7b7" },
  conversions: { label: "Conversions", color: "#fbbf24" },
};

function formatNumber(value: number): string {
  return Math.round(value).toLocaleString("en-US");
}

function formatCompact(value: number): string {
  if (Math.abs(value) >= 1000) return (value / 1000).toFixed(value >= 10000 ? 0 : 1) + "k";
  return formatNumber(value);
}

function formatPercent(value: number, digits = 1): string {
  return value.toFixed(digits) + "%";
}

function formatDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const rest = Math.round(seconds % 60);
  return minutes + "m " + String(rest).padStart(2, "0") + "s";
}

function ChangeBadge({ value, invert = false }: { value: number; invert?: boolean }) {
  const positive = invert ? value <= 0 : value >= 0;
  const direction = value >= 0 ? "Up" : "Down";
  return (
    <span className={positive ? "change good" : "change bad"}>
      <svg viewBox="0 0 12 12" aria-hidden="true" className={value >= 0 ? "" : "flip"}>
        <path d="M6 2 L11 10 L1 10 Z" fill="currentColor" />
      </svg>
      {direction} {Math.abs(value).toFixed(1)}%
    </span>
  );
}

export default function App() {
  const dataset = useMemo(() => buildDataset(180), []);
  const [range, setRange] = useState<RangeKey>(30);
  const [metric, setMetric] = useState<MetricKey>("visitors");
  const [search, setSearch] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("views");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const [focusedChannel, setFocusedChannel] = useState<ChannelKey | null>(null);

  const { current, previous } = useMemo(() => selectPeriods(dataset, range), [dataset, range]);
  const totals = useMemo(() => summarise(current), [current]);
  const previousTotals = useMemo(() => summarise(previous), [previous]);

  const channels = useMemo(
    () => summariseChannels(current, previous, totals.sessions),
    [current, previous, totals.sessions],
  );

  const devices = useMemo(() => summariseDevices(current, totals.visitors), [current, totals.visitors]);

  const pages = useMemo(() => summarisePages(range, totals.sessions), [range, totals.sessions]);

  const visiblePages = useMemo(
    () => filterAndSortPages(pages, search, sortKey, sortDirection),
    [pages, search, sortKey, sortDirection],
  );

  const bestDay = useMemo(
    () => current.reduce((best, record) => (record.visitors > best.visitors ? record : best), current[0]),
    [current],
  );
  const topChannel = useMemo(
    () => channels.reduce((best, channel) => (channel.sessions > best.sessions ? channel : best), channels[0]),
    [channels],
  );
  const bestConvertingChannel = useMemo(
    () =>
      channels.reduce((best, channel) => (channel.conversionRate > best.conversionRate ? channel : best), channels[0]),
    [channels],
  );
  const mobileShare = devices.find((device) => device.key === "mobile")?.share ?? 0;

  const chartWidth = 900;
  const chartHeight = 330;
  const padX = 56;
  const padTop = 26;
  const padBottom = 44;
  const metricValues = current.map((record) => record[metric]);
  const chartMax = Math.max(...metricValues) * 1.14;
  const chartMin = Math.min(...metricValues) * 0.72;
  const pointFor = (index: number, value: number) => ({
    x: padX + (index / Math.max(1, current.length - 1)) * (chartWidth - padX * 2),
    y:
      chartHeight -
      padBottom -
      ((value - chartMin) / Math.max(1, chartMax - chartMin)) * (chartHeight - padTop - padBottom),
  });
  const linePath = current
    .map((record, index) => {
      const point = pointFor(index, record[metric]);
      return (index === 0 ? "M" : "L") + point.x.toFixed(1) + " " + point.y.toFixed(1);
    })
    .join(" ");
  const areaPath =
    linePath +
    " L" +
    String(chartWidth - padX) +
    " " +
    String(chartHeight - padBottom) +
    " L" +
    String(padX) +
    " " +
    String(chartHeight - padBottom) +
    " Z";
  const hoverRecord = hoverIndex === null ? null : current[hoverIndex];
  const hoverPoint = hoverRecord && hoverIndex !== null ? pointFor(hoverIndex, hoverRecord[metric]) : null;

  function handleChartMove(event: MouseEvent<SVGSVGElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const ratio = (event.clientX - rect.left) / rect.width;
    const x = ratio * chartWidth;
    const index = Math.round(((x - padX) / (chartWidth - padX * 2)) * (current.length - 1));
    setHoverIndex(Math.min(current.length - 1, Math.max(0, index)));
  }

  const buckets = useMemo(() => groupBuckets(current, range), [current, range]);
  const maxBucket = Math.max(...buckets.map((bucket) => bucket[metric]));

  const donutSegments = channels.map((channel, index) => {
    const before = channels.slice(0, index).reduce((sum, item) => sum + item.share, 0);
    return {
      ...channel,
      dash: channel.share.toFixed(2) + " " + (100 - channel.share).toFixed(2),
      offset: 25 - before,
    };
  });

  const kpis = [
    {
      label: "Visitors",
      value: formatNumber(totals.visitors),
      change: changePercent(totals.visitors, previousTotals.visitors),
      note: formatNumber(totals.visitors / range) + " per day on average",
    },
    {
      label: "Sessions",
      value: formatNumber(totals.sessions),
      change: changePercent(totals.sessions, previousTotals.sessions),
      note: totals.sessionsPerVisitor.toFixed(2) + " sessions per visitor",
    },
    {
      label: "Conversions",
      value: formatNumber(totals.conversions),
      change: changePercent(totals.conversions, previousTotals.conversions),
      note: "Sample goal completions",
    },
    {
      label: "Conversion rate",
      value: formatPercent(totals.conversionRate, 2),
      change: changePercent(totals.conversionRate, previousTotals.conversionRate),
      note: "Conversions divided by visitors",
    },
    {
      label: "Bounce rate",
      value: formatPercent(totals.bounceRate),
      change: changePercent(totals.bounceRate, previousTotals.bounceRate),
      note: "Lower is healthier here",
      invert: true,
    },
    {
      label: "Average session",
      value: formatDuration(totals.averageSeconds),
      change: changePercent(totals.averageSeconds, previousTotals.averageSeconds),
      note: "Weighted by sessions",
    },
  ];

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDirection((currentDirection) => (currentDirection === "desc" ? "asc" : "desc"));
    } else {
      setSortKey(key);
      setSortDirection("desc");
    }
  }

  const sortLabel = (key: SortKey, label: string) =>
    label + (sortKey === key ? (sortDirection === "desc" ? " ↓" : " ↑") : "");

  return (
    <div className="page">
      <header className="hero">
        <div className="heroCopy">
          <p className="eyebrow">Portfolio project by Ibrahim Khalil Ullah</p>
          <h1>Website Analytics Dashboard</h1>
          <p className="lead">
            One clear view of traffic, channels, devices and pages. Pick a date range and every number, chart and table
            on the page rebuilds from the same sample dataset.
          </p>
          <p className="sampleNote">Sample data only. Every figure here is invented for demonstration.</p>
        </div>
        <div className="rangeBox">
          <span>Date range</span>
          <div className="rangeButtons" role="group" aria-label="Choose a date range">
            {rangeOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                className={range === option.value ? "range active" : "range"}
                aria-pressed={range === option.value}
                onClick={() => {
                  setRange(option.value);
                  setHoverIndex(null);
                }}
              >
                {option.label}
              </button>
            ))}
          </div>
          <small>
            {current[0].label} to {current[current.length - 1].label}. Compared with the {range} days before that.
          </small>
        </div>
      </header>

      <Journey />

      <nav className="sectionNav" aria-label="Dashboard sections">
        <span className="sectionNavRange">Last {range} days, sample data</span>
        <a href="#overview">Overview</a>
        <a href="#trend">Trend</a>
        <a href="#channels">Channels</a>
        <a href="#pages">Top pages</a>
      </nav>

      <section className="summaryStrip" id="overview" aria-label="Period summary">
        <div>
          <span>Best day</span>
          <strong>
            {bestDay.label} with {formatNumber(bestDay.visitors)} visitors
          </strong>
        </div>
        <div>
          <span>Largest channel</span>
          <strong>
            {topChannel.name} at {formatPercent(topChannel.share)} of sessions
          </strong>
        </div>
        <div>
          <span>Strongest conversion channel</span>
          <strong>
            {bestConvertingChannel.name} at {formatPercent(bestConvertingChannel.conversionRate, 2)}
          </strong>
        </div>
        <div>
          <span>Mobile audience</span>
          <strong>{formatPercent(mobileShare)} of all visitors</strong>
        </div>
      </section>

      <section className="kpiGrid" aria-label="Key numbers">
        {kpis.map((kpi) => (
          <article className="kpi" key={kpi.label}>
            <div className="kpiTop">
              <span>{kpi.label}</span>
              <ChangeBadge value={kpi.change} invert={kpi.invert} />
            </div>
            <strong>{kpi.value}</strong>
            <p>{kpi.note}</p>
            <small>Against the previous {range} days</small>
          </article>
        ))}
      </section>

      <main className="grid">
        <section className="panel wide" id="trend">
          <div className="panelHead">
            <div>
              <h2>{metricMeta[metric].label} trend</h2>
              <p>Move across the chart to inspect any day. Switch the metric to redraw the same period.</p>
            </div>
            <div className="metricButtons" role="group" aria-label="Choose a trend metric">
              {(Object.keys(metricMeta) as MetricKey[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  className={metric === key ? "chip active" : "chip"}
                  aria-pressed={metric === key}
                  onClick={() => setMetric(key)}
                >
                  {metricMeta[key].label}
                </button>
              ))}
            </div>
          </div>
          <p className="chartHint" id="chartKeyboardHint">
            Tip: select the chart, then use the left and right arrow keys to inspect one day at a time.
          </p>
          <div
            className="chartWrap"
            key={String(range) + metric}
            tabIndex={0}
            role="application"
            aria-describedby="chartKeyboardHint"
            aria-label={"Inspect daily " + metricMeta[metric].label.toLowerCase() + " with arrow keys"}
            onKeyDown={(event) => {
              if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
              event.preventDefault();
              const step = event.key === "ArrowRight" ? 1 : -1;
              setHoverIndex((currentIndex) => {
                const start = currentIndex === null ? (step > 0 ? 0 : current.length - 1) : currentIndex + step;
                return Math.min(current.length - 1, Math.max(0, start));
              });
            }}
          >
            <svg
              viewBox={"0 0 " + chartWidth + " " + chartHeight}
              className="chart"
              role="img"
              aria-label={"Line chart of daily " + metricMeta[metric].label.toLowerCase()}
              onMouseMove={handleChartMove}
              onMouseLeave={() => setHoverIndex(null)}
            >
              <defs>
                <linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={metricMeta[metric].color} stopOpacity="0.34" />
                  <stop offset="100%" stopColor={metricMeta[metric].color} stopOpacity="0.03" />
                </linearGradient>
              </defs>
              {[0, 1, 2, 3, 4].map((row) => {
                const y = padTop + row * ((chartHeight - padTop - padBottom) / 4);
                const value = chartMax - (row / 4) * (chartMax - chartMin);
                return (
                  <g key={row}>
                    <line x1={padX} x2={chartWidth - padX} y1={y} y2={y} className="gridLine" />
                    <text x={padX - 10} y={y + 4} textAnchor="end" className="axisText">
                      {formatCompact(value)}
                    </text>
                  </g>
                );
              })}
              <path d={areaPath} fill="url(#areaFill)" />
              <path
                d={linePath}
                fill="none"
                stroke={metricMeta[metric].color}
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="trendLine"
              />
              {current
                .filter((_, index) => index % Math.ceil(current.length / 7) === 0 || index === current.length - 1)
                .map((record) => {
                  const index = current.indexOf(record);
                  const point = pointFor(index, record[metric]);
                  return (
                    <text
                      key={record.label + String(index)}
                      x={point.x}
                      y={chartHeight - 14}
                      textAnchor={index === current.length - 1 ? "end" : "middle"}
                      className="axisText"
                    >
                      {record.label}
                    </text>
                  );
                })}
              {hoverPoint && hoverRecord && (
                <g>
                  <line
                    x1={hoverPoint.x}
                    x2={hoverPoint.x}
                    y1={padTop}
                    y2={chartHeight - padBottom}
                    className="hoverLine"
                  />
                  <circle
                    cx={hoverPoint.x}
                    cy={hoverPoint.y}
                    r="7"
                    fill="#0a0f0d"
                    stroke={metricMeta[metric].color}
                    strokeWidth="4"
                  />
                </g>
              )}
            </svg>
            {hoverRecord && hoverPoint && (
              <div
                className="tooltip"
                style={{
                  left: Math.min(86, Math.max(2, (hoverPoint.x / chartWidth) * 100)) + "%",
                }}
              >
                <strong>{hoverRecord.label}</strong>
                <span>{formatNumber(hoverRecord.visitors)} visitors</span>
                <span>{formatNumber(hoverRecord.sessions)} sessions</span>
                <span>{formatNumber(hoverRecord.conversions)} conversions</span>
              </div>
            )}
          </div>
          <p className="chartReadout" aria-live="polite">
            {hoverRecord
              ? hoverRecord.label +
                ": " +
                formatNumber(hoverRecord.visitors) +
                " visitors, " +
                formatNumber(hoverRecord.sessions) +
                " sessions, " +
                formatNumber(hoverRecord.conversions) +
                " conversions."
              : "No day selected yet. Move across the chart or use the arrow keys."}
          </p>
          <div className="insight">
            <strong>Reading the period</strong>
            <p>
              Visitors moved {changePercent(totals.visitors, previousTotals.visitors) >= 0 ? "up" : "down"}{" "}
              {Math.abs(changePercent(totals.visitors, previousTotals.visitors)).toFixed(1)}% against the previous{" "}
              {range} days, and the strongest single day was {bestDay.label}. Weekend dips stay visible, which is
              exactly the rhythm a content calendar should plan around.
            </p>
          </div>
        </section>

        <section className="panel" id="channels">
          <div className="panelHead">
            <div>
              <h2>Traffic channels</h2>
              <p>Share of sample sessions. Select a channel to highlight it in the table below.</p>
            </div>
          </div>
          <div className="donutWrap">
            <svg viewBox="0 0 220 220" className="donut" role="img" aria-label="Donut chart of traffic channels">
              <circle cx="110" cy="110" r="80" fill="none" stroke="#1e2b23" strokeWidth="32" />
              {donutSegments.map((segment) => (
                <circle
                  key={segment.key}
                  cx="110"
                  cy="110"
                  r="80"
                  fill="none"
                  stroke={segment.color}
                  strokeWidth={focusedChannel === segment.key ? 40 : 32}
                  opacity={focusedChannel && focusedChannel !== segment.key ? 0.35 : 1}
                  pathLength={100}
                  strokeDasharray={segment.dash}
                  strokeDashoffset={segment.offset}
                />
              ))}
              <text x="110" y="106" textAnchor="middle" className="donutBig">
                {formatCompact(totals.sessions)}
              </text>
              <text x="110" y="130" textAnchor="middle" className="donutSmall">
                sessions
              </text>
            </svg>
          </div>
          <ul className="legend">
            {channels.map((channel) => (
              <li key={channel.key}>
                <button
                  type="button"
                  className={focusedChannel === channel.key ? "legendButton active" : "legendButton"}
                  aria-pressed={focusedChannel === channel.key}
                  onClick={() =>
                    setFocusedChannel((currentFocus) => (currentFocus === channel.key ? null : channel.key))
                  }
                >
                  <span className="dot" style={{ background: channel.color }} />
                  <span className="legendName">{channel.name}</span>
                  <strong>{formatPercent(channel.share)}</strong>
                  <small>
                    {formatNumber(channel.sessions)} sessions and {formatNumber(channel.conversions)} conversions
                  </small>
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section className="panel">
          <div className="panelHead">
            <div>
              <h2>Grouped totals</h2>
              <p>
                {range === 7 ? "One bar per day." : range === 30 ? "One bar per five days." : "One bar per ten days."}{" "}
                The bars follow the metric chosen above.
              </p>
            </div>
            <span className="badge">{metricMeta[metric].label}</span>
          </div>
          <svg viewBox="0 0 560 320" className="chart" role="img" aria-label="Bar chart of grouped totals">
            {[0, 1, 2, 3].map((row) => (
              <line key={row} x1="34" x2="540" y1={36 + row * 72} y2={36 + row * 72} className="gridLine" />
            ))}
            {buckets.map((bucket, index) => {
              const slot = 500 / buckets.length;
              const barWidth = Math.min(52, slot * 0.62);
              const height = Math.max(8, (bucket[metric] / maxBucket) * 218);
              const x = 40 + index * slot + (slot - barWidth) / 2;
              const y = 262 - height;
              return (
                <g key={bucket.label + String(index)}>
                  <rect
                    x={x}
                    y={y}
                    width={barWidth}
                    height={height}
                    rx="9"
                    fill={index % 2 === 0 ? metricMeta[metric].color : "#6ee7b7"}
                    opacity={index === buckets.length - 1 ? 1 : 0.82}
                  />
                  <text x={x + barWidth / 2} y={y - 9} textAnchor="middle" className="barValue">
                    {formatCompact(bucket[metric])}
                  </text>
                  <text x={x + barWidth / 2} y="292" textAnchor="middle" className="axisText">
                    {bucket.label}
                  </text>
                </g>
              );
            })}
            <line x1="34" x2="540" y1="262" y2="262" className="baseLine" />
          </svg>
          <p className="hint">
            Grouping smooths daily noise, so a team can judge direction without chasing one quiet Sunday.
          </p>
        </section>

        <section className="panel">
          <h2>Device split</h2>
          <p className="panelSub">Computed from the daily device counts in the selected period.</p>
          <div className="deviceList">
            {devices.map((device) => (
              <div key={device.key}>
                <div className="deviceHead">
                  <strong>{device.name}</strong>
                  <span>{formatPercent(device.share)}</span>
                </div>
                <div className="track">
                  <div className="fill" style={{ width: device.share + "%", background: device.color }} />
                </div>
                <small>{formatNumber(device.visitors)} visitors in this period</small>
              </div>
            ))}
          </div>
          <div className="insight">
            <strong>Design takeaway</strong>
            <p>
              Mobile carries {formatPercent(mobileShare)} of the audience, so speed and tap targets on a small screen
              decide the experience for most visitors.
            </p>
          </div>
        </section>

        <section className="panel">
          <h2>Channel quality</h2>
          <p className="panelSub">Volume matters, and so does what each channel converts.</p>
          <div className="tableWrap compact">
            <table>
              <thead>
                <tr>
                  <th>Channel</th>
                  <th>Sessions</th>
                  <th>Change</th>
                  <th>Conv. rate</th>
                </tr>
              </thead>
              <tbody>
                {channels.map((channel) => (
                  <tr key={channel.key} className={focusedChannel === channel.key ? "rowFocus" : ""}>
                    <td>
                      <span className="dot inline" style={{ background: channel.color }} />
                      <strong>{channel.name}</strong>
                    </td>
                    <td>{formatNumber(channel.sessions)}</td>
                    <td>
                      <ChangeBadge value={channel.change} />
                    </td>
                    <td>{formatPercent(channel.conversionRate, 2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="hint">
            {bestConvertingChannel.name} converts best in this period, even though {topChannel.name} brings the most
            sessions. Budget and content choices should weigh both facts.
          </p>
        </section>

        <section className="panel wide" id="pages">
          <div className="panelHead">
            <div>
              <h2>Top pages</h2>
              <p>Search by title, path or section. Select a column heading to sort the table.</p>
            </div>
            <div className="searchWrap">
              <label className="searchBox">
                <span>Search pages</span>
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Try pricing, blog or services"
                />
              </label>
              {search !== "" && (
                <button type="button" className="clearSearch" onClick={() => setSearch("")}>
                  Clear search
                </button>
              )}
              <small className="searchCount" aria-live="polite">
                {visiblePages.length} of {pages.length} sample pages shown
              </small>
            </div>
          </div>
          {visiblePages.length === 0 ? (
            <div className="empty">
              <h3>No pages match that search</h3>
              <p>Try a shorter word, or clear the search to see every sample page again.</p>
              <button type="button" className="primary" onClick={() => setSearch("")}>
                Clear search
              </button>
            </div>
          ) : (
            <div className="tableWrap">
              <table>
                <thead>
                  <tr>
                    <th>Page</th>
                    <th>
                      <button
                        type="button"
                        className="sortButton"
                        aria-pressed={sortKey === "views"}
                        aria-label={
                          "Sort by views" +
                          (sortKey === "views"
                            ? ", currently " + (sortDirection === "desc" ? "highest first" : "lowest first")
                            : "")
                        }
                        onClick={() => toggleSort("views")}
                      >
                        {sortLabel("views", "Views")}
                      </button>
                    </th>
                    <th>
                      <button
                        type="button"
                        className="sortButton"
                        aria-pressed={sortKey === "uniqueVisitors"}
                        aria-label={
                          "Sort by unique visitors" +
                          (sortKey === "uniqueVisitors"
                            ? ", currently " + (sortDirection === "desc" ? "highest first" : "lowest first")
                            : "")
                        }
                        onClick={() => toggleSort("uniqueVisitors")}
                      >
                        {sortLabel("uniqueVisitors", "Unique visitors")}
                      </button>
                    </th>
                    <th>
                      <button
                        type="button"
                        className="sortButton"
                        aria-pressed={sortKey === "conversions"}
                        aria-label={
                          "Sort by conversions" +
                          (sortKey === "conversions"
                            ? ", currently " + (sortDirection === "desc" ? "highest first" : "lowest first")
                            : "")
                        }
                        onClick={() => toggleSort("conversions")}
                      >
                        {sortLabel("conversions", "Conversions")}
                      </button>
                    </th>
                    <th>
                      <button
                        type="button"
                        className="sortButton"
                        aria-pressed={sortKey === "conversionRate"}
                        aria-label={
                          "Sort by conversion rate" +
                          (sortKey === "conversionRate"
                            ? ", currently " + (sortDirection === "desc" ? "highest first" : "lowest first")
                            : "")
                        }
                        onClick={() => toggleSort("conversionRate")}
                      >
                        {sortLabel("conversionRate", "Conversion rate")}
                      </button>
                    </th>
                    <th>
                      <button
                        type="button"
                        className="sortButton"
                        aria-pressed={sortKey === "bounceRate"}
                        aria-label={
                          "Sort by bounce rate" +
                          (sortKey === "bounceRate"
                            ? ", currently " + (sortDirection === "desc" ? "highest first" : "lowest first")
                            : "")
                        }
                        onClick={() => toggleSort("bounceRate")}
                      >
                        {sortLabel("bounceRate", "Bounce rate")}
                      </button>
                    </th>
                    <th>Share of views</th>
                  </tr>
                </thead>
                <tbody>
                  {visiblePages.map((page) => (
                    <tr key={page.path}>
                      <td>
                        <strong>{page.title}</strong>
                        <small>
                          {page.path} · {page.section}
                        </small>
                      </td>
                      <td>{formatNumber(page.views)}</td>
                      <td>{formatNumber(page.uniqueVisitors)}</td>
                      <td>{formatNumber(page.conversions)}</td>
                      <td>{formatPercent(page.computedRate)}</td>
                      <td>{formatPercent(page.bounceRate, 0)}</td>
                      <td>
                        <div className="shareCell">
                          <span>{formatPercent(page.share)}</span>
                          <div className="track small">
                            <div
                              className="fill"
                              style={{ width: Math.min(100, page.share * 3.4) + "%", background: "#a3e635" }}
                            />
                          </div>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="hint">
            Showing {visiblePages.length} of {pages.length} sample pages. Page counts scale with the sessions in the
            selected period.
          </p>
        </section>
      </main>

      <footer className="footer">
        <p>
          Built with React and TypeScript by Ibrahim Khalil Ullah. Charts are drawn with SVG in code, and all data on
          this page is sample data.
        </p>
      </footer>
    </div>
  );
}
