const steps = [
  {
    title: "Pick a date range",
    body: "Choose the last 7, 30 or 90 days and every card, chart and table rebuilds from the same sample dataset.",
  },
  {
    title: "Read the headline numbers",
    body: "Visitors, sessions, conversions, conversion rate, bounce rate and average session length each show change against the period before.",
  },
  {
    title: "Inspect the trend",
    body: "Switch between visitors, sessions and conversions, then move across the chart to see any single day in detail.",
  },
  {
    title: "Find where traffic comes from",
    body: "Select a channel in the donut legend to highlight it in the quality table, then check the device split for mobile, desktop and tablet.",
  },
  {
    title: "Act on the pages",
    body: "Search top pages by title, path or section, sort by views, visitors, conversions, conversion rate or bounce rate, and read insight notes written from the computed numbers. All figures here are sample data.",
  },
];

export default function Journey() {
  return (
    <section className="journey" aria-labelledby="howItWorksTitle">
      <div className="journeyHead">
        <p className="eyebrow">Customer journey</p>
        <h2 id="howItWorksTitle">How it works</h2>
        <p className="journeyWho">
          <strong>Who it is for:</strong> a product or growth analyst who needs trend, channel mix and top pages in one
          fast read.
        </p>
      </div>
      <ol className="journeySteps">
        {steps.map((step) => (
          <li key={step.title}>
            <strong>{step.title}</strong>
            <p>{step.body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
