"use client";

import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

type Point = { date: string; input?: number; output?: number; price?: number };

export function PriceHistoryChart({ data }: { data: Point[] }) {
  return (
    <div style={{ width: "100%", height: 200 }}>
      <ResponsiveContainer>
        <LineChart data={data}>
          <XAxis dataKey="date" fontSize={10} />
          <YAxis fontSize={10} />
          <Tooltip />
          {data.some((d) => d.input != null) && (
            <Line type="monotone" dataKey="input" stroke="#3b82f6" name="Input/MTok" />
          )}
          {data.some((d) => d.output != null) && (
            <Line type="monotone" dataKey="output" stroke="#ef4444" name="Output/MTok" />
          )}
          {data.some((d) => d.price != null) && (
            <Line type="monotone" dataKey="price" stroke="#10b981" name="Price" />
          )}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
