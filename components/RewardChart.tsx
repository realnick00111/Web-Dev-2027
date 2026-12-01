'use client';

import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

export interface ChartPoint { generation: number; avg: number; best: number }

export default function RewardChart({ data, label }: { data: ChartPoint[]; label: string }) {
  if (data.length === 0) {
    return <p className="py-8 text-center text-sm text-slate-500">Run a generation to see the {label.toLowerCase()} chart.</p>;
  }
  return (
    <div className="h-48 w-full">
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 8, right: 12, bottom: 4, left: -8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis dataKey="generation" tick={{ fontSize: 11 }} label={{ value: 'generation', position: 'insideBottomRight', offset: -2, fontSize: 11 }} />
          <YAxis tick={{ fontSize: 11 }} />
          <Tooltip formatter={(v: number) => v.toFixed(1)} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Line type="monotone" dataKey="avg" name={`average ${label.toLowerCase()}`} stroke="#3b82f6" dot={false} strokeWidth={2} isAnimationActive={false} />
          <Line type="monotone" dataKey="best" name={`best ${label.toLowerCase()}`} stroke="#f97316" dot={false} strokeWidth={2} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
