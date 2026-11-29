"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type Count = { name: string; count: number };
type Rating = { rating: string; count: number };

const colors = ["#ffb454", "#ff718b", "#9d8aff", "#64c8c0", "#7fa7ff", "#e7d17f"];
const tooltipStyle = {
  background: "rgba(17, 16, 24, .96)",
  border: "1px solid rgba(255,255,255,.12)",
  borderRadius: 12,
  color: "#f4f3ff",
  fontSize: 11,
};

function ChartCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <article className="glass-panel chart-card">
      <p className="eyebrow">{title}</p>
      {children}
    </article>
  );
}

export default function StatsCharts({
  monthly,
  ratings,
  genres,
  countries,
  languages,
  decades,
  runtimes,
  directors,
  actors,
  ratingTimeline,
}: {
  monthly: Count[];
  ratings: Rating[];
  genres: Count[];
  countries: Count[];
  languages: Count[];
  decades: Count[];
  runtimes: Count[];
  directors: Count[];
  actors: Count[];
  ratingTimeline: Array<{ name: string; rating: number | null }>;
}) {
  return (
    <div className="analytics-grid">
      <ChartCard title="WATCHING ACTIVITY">
        <h2>Titles completed each month</h2>
        <div className="chart-area">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthly} margin={{ top: 8, right: 12, bottom: 0, left: -18 }}>
              <CartesianGrid stroke="rgba(255,255,255,.07)" vertical={false} />
              <XAxis dataKey="name" tick={{ fill: "#aaa6b8", fontSize: 9 }} axisLine={false} tickLine={false} />
              <YAxis allowDecimals={false} tick={{ fill: "#8f8b9d", fontSize: 9 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "rgba(255,255,255,.04)" }} />
              <Bar dataKey="count" name="Titles" fill="#ffb454" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>

      <ChartCard title="YOUR RATINGS">
        <h2>Rating distribution</h2>
        <div className="chart-area">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={ratings} margin={{ top: 8, right: 8, bottom: 0, left: -20 }}>
              <CartesianGrid stroke="rgba(255,255,255,.07)" vertical={false} />
              <XAxis dataKey="rating" tick={{ fill: "#aaa6b8", fontSize: 9 }} axisLine={false} tickLine={false} />
              <YAxis allowDecimals={false} tick={{ fill: "#8f8b9d", fontSize: 9 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="count" name="Titles" fill="#9d8aff" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>

      <ChartCard title="GENRES">
        <h2>What you watch</h2>
        <div className="chart-area">
          {genres.length ? (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={genres} dataKey="count" nameKey="name" innerRadius="52%" outerRadius="82%" paddingAngle={3}>
                  {genres.map((item, index) => <Cell key={item.name} fill={colors[index % colors.length]} />)}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
              </PieChart>
            </ResponsiveContainer>
          ) : <p className="chart-empty">Add genres to your titles to see this chart.</p>}
        </div>
        <div className="chart-legend">{genres.slice(0, 5).map((genre, index) => <span key={genre.name}><i style={{ background: colors[index % colors.length] }}/>{genre.name} · {genre.count}</span>)}</div>
      </ChartCard>

      <ChartCard title="ORIGIN COUNTRIES">
        <h2>Stories from around the world</h2>
        <CountBars data={countries} color="#64c8c0" />
      </ChartCard>

      <ChartCard title="LANGUAGES">
        <h2>Original languages</h2>
        <CountBars data={languages} color="#7fa7ff" />
      </ChartCard>

      <ChartCard title="DECADES">
        <h2>Your cinema timeline</h2>
        <CountBars data={decades} color="#ff718b" />
      </ChartCard>

      <ChartCard title="RUNTIME">
        <h2>Feature-length habits</h2>
        <CountBars data={runtimes} color="#ffb454" />
      </ChartCard>

      <ChartCard title="DIRECTORS">
        <h2>Most watched directors</h2>
        <CountBars data={directors} color="#9d8aff" />
      </ChartCard>

      <ChartCard title="CAST">
        <h2>Familiar faces</h2>
        <CountBars data={actors} color="#64c8c0" />
      </ChartCard>

      <ChartCard title="RATINGS OVER TIME">
        <h2>Your monthly average</h2>
        <div className="chart-area">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={ratingTimeline} margin={{ top: 8, right: 12, bottom: 0, left: -18 }}>
              <CartesianGrid stroke="rgba(255,255,255,.07)" vertical={false} />
              <XAxis dataKey="name" tick={{ fill: "#aaa6b8", fontSize: 9 }} axisLine={false} tickLine={false} />
              <YAxis domain={[0, 10]} tick={{ fill: "#8f8b9d", fontSize: 9 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={tooltipStyle} />
              <Line dataKey="rating" name="Average rating" stroke="#ffb454" strokeWidth={2} dot={{ r: 3, fill: "#ffb454" }} connectNulls />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>
    </div>
  );
}

function CountBars({ data, color }: { data: Count[]; color: string }) {
  if (!data.length) return <p className="chart-empty">Add metadata to your titles to see this chart.</p>;
  return (
    <div className="chart-area">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data.slice(0, 7)} layout="vertical" margin={{ top: 4, right: 12, bottom: 0, left: 18 }}>
          <CartesianGrid stroke="rgba(255,255,255,.07)" horizontal={false} />
          <XAxis type="number" allowDecimals={false} hide />
          <YAxis type="category" dataKey="name" width={76} tick={{ fill: "#aaa6b8", fontSize: 9 }} axisLine={false} tickLine={false} />
          <Tooltip contentStyle={tooltipStyle} />
          <Bar dataKey="count" name="Titles" fill={color} radius={[0, 6, 6, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
