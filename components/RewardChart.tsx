'use client';

import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

export interface ChartPoint { generation: number; avg: number; best: number }

export default function RewardChart({ data, label }: { data: ChartPoint[]; label: string }) {
  if (data.length === 0) {
    return <p className="flex h-48 items-center justify-center px-6 text-center text-sm text-muted">Nothing here yet. Run a generation and the {label.toLowerCase()} will show up here.</p>;
  }
  return (
    <div className="h-48 w-full">
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 8, right: 12, bottom: 4, left: -8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#ece5d8" />
          <XAxis dataKey="generation" tick={{ fontSize: 11 }} label={{ value: 'generation', position: 'insideBottomRight', offset: -2, fontSize: 11 }} />
          <YAxis tick={{ fontSize: 11 }} />
          <Tooltip formatter={(value: number) => value.toFixed(1)} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Line type="monotone" dataKey="avg" name={`average ${label.toLowerCase()}`} stroke="#2f63c9" dot={false} strokeWidth={2} isAnimationActive={false} />
          <Line type="monotone" dataKey="best" name={`best ${label.toLowerCase()}`} stroke="#e8742a" dot={false} strokeWidth={2} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
