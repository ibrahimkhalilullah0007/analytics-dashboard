# Website Analytics Dashboard

A portfolio project by Ibrahim Khalil Ullah, a full stack developer who works with React, Node.js, TypeScript, Express and MongoDB. Built in December 2026.

Live demo: https://analytics-bay-pi.vercel.app

Source code: https://github.com/ibrahimkhalilullah0007/analytics-dashboard

## What it does

This dashboard shows how a website is performing at a glance. It presents visitors, sessions, conversions, channels, devices and the pages that bring people in. Choosing a different date range rebuilds every chart, table and total together, and every key number is compared with the matching period before it, so the story stays consistent across the whole page.

## Customer journey

Who it is for: a product or growth analyst who needs trend, channel mix and top pages in one fast read.

1. Pick the last 7, 30 or 90 days and every card, chart and table rebuilds from the same sample dataset.
2. Read visitors, sessions, conversions, conversion rate, bounce rate and average session length, each compared with the period before.
3. Inspect the trend by switching metric and moving across the chart to see one day in detail.
4. Find where traffic comes from by selecting a channel to highlight it in the quality table, then check the device split.
5. Act on top pages by searching and sorting them, then reading insight notes written from the computed numbers. All figures are sample data.

Usability touches include a sticky section bar showing the current range, arrow key chart inspection with a written day readout, clear search with a result count, and sort buttons that announce their state.

## Key features

1. Six key number cards covering visitors, sessions, conversions, conversion rate, bounce rate and average session length, each with a change indicator against the previous period.
2. A summary strip with the best day, the largest channel, the strongest converting channel and the mobile share, all computed from the dataset.
3. Date range filtering for the last 7 days, the last 30 days and the last 90 days. Everything on the page recomputes from the selected range.
4. An interactive line and area chart drawn in code with SVG, with a metric switch for visitors, sessions and conversions and a hover tooltip for any single day.
5. A grouped bar chart that buckets the period into days, five day groups or ten day groups depending on the range.
6. A donut chart of six traffic channels, with a selectable legend that highlights the chosen channel in the channel quality table.
7. A channel quality table showing sessions, period change and conversion rate per channel.
8. A device split for mobile, desktop and tablet computed from daily device counts.
9. A top pages table with fourteen sample pages, live search by title, path or section, and sorting by views, unique visitors, conversions, conversion rate or bounce rate.
10. Insight notes that are written from the computed numbers, plus a clear empty state when a search matches nothing.
11. A responsive layout with hover and focus states that stays readable on small screens with no sideways overflow.

## How the data works

The app builds a deterministic sample dataset of 180 daily records in code. Each day carries visitors, sessions, conversions, bounce rate, session length, a six channel breakdown with per channel conversions, and a device breakdown. Weekly rhythm, growth, campaign pulses and email send days are modelled in the generator, and every total, share, rate and change indicator on the page is calculated from those records at render time. Nothing is hard coded as a final result.

## Stack

1. React with TypeScript for the interface and the typed data model.
2. Vite for local development and the production build.
3. Plain CSS with a small design system of colour, spacing and shadow tokens.
4. Hand written SVG for every chart, with no external chart library.
5. ESLint and Prettier for code quality and consistent formatting.

## How to run

1. Open the project folder in a terminal.
2. Install the packages with `npm install`.
3. Start the local site with `npm run dev`.
4. Open the local address that the terminal prints.
5. Run the automated tests with `npm test`.
6. Check the code with `npm run lint` and `npm run format:check`.
7. Build for production with `npm run build`.
8. Preview the production build with `npm run preview`.

## What it proves to an employer

1. Data visualisation built from first principles with SVG geometry, including hover inspection.
2. Aggregation logic that keeps totals, shares, rates and period comparisons consistent from one dataset.
3. Derived state handled cleanly, so one date range choice updates the whole page.
4. Search and sorting over tabular data with a helpful empty state.
5. Clear communication of numbers through insight notes a client can act on.

## Architecture

1. `src/data.ts` holds the typed data model and the deterministic sample dataset generator. It defines channels, devices, page seeds and the daily record shape, then builds 180 days of internally consistent records where channel sessions sum to total sessions and device visitors sum to total visitors.
2. `src/logic.ts` holds the pure aggregation logic with no rendering code. Period selection, summaries, channel and device breakdowns, page summaries, search, sorting, bucket grouping and period change calculations all live here, which keeps them directly unit testable.
3. `src/App.tsx` holds the interface components and state. It reads the selected range, metric, search and sort choices, derives everything through the logic module, and renders hand written SVG charts.
4. `src/styles.css` holds the design system. Colour, spacing, radius and shadow tokens sit at the top, and every component draws from them.
5. `src/logic.test.ts` holds the Vitest unit tests. They cover dataset consistency, period selection, aggregation, change calculations, channel and device totals, page search and sorting, and bucket grouping.

Key decisions, in plain terms. Derived numbers are never stored, they are always computed from the daily records, so the page cannot disagree with itself. Charts are SVG drawn in code rather than a chart library, which keeps the bundle light and shows the geometry work. The dataset is deterministic, so the same numbers appear on every load and tests can assert exact relationships.

## Honest limitations

This is a front end portfolio project with sample data, and it says so in the interface. There is no tracking script, no server and no real visitor data. A production version would collect events through a tracking snippet or a server side pipeline, store them in a database such as PostgreSQL or ClickHouse, protect the dashboard behind authentication, and serve aggregates through an API with caching. The aggregation shapes in the logic module are written so they could move behind that API without changing the interface contract.

## Tests

Run `npm test` for the Vitest unit suite, `npm run lint` for ESLint, `npm run format:check` for Prettier, and `npm run build` for the TypeScript check plus the production build.

## Sample data note

This is a portfolio project built to show skill. Every number, page, channel and device split in this dashboard is invented sample data, and the page says so clearly. No real website, client or business result is claimed anywhere in this project.
