"use client";
// Adapted from Astryx Portfolio Dashboard (dashboard-composition), Meta Platforms, Inc. and affiliates.
import { useState } from "react";
import { Grid } from "@astryxdesign/core/Grid";
import { Card } from "@astryxdesign/core/Card";
import { VStack, HStack } from "@astryxdesign/core/Layout";
import {
  AreaChart,
  ResponsiveContainer,
  CartesianGrid,
  Area,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";
import {
  Users,
  CalendarDays,
  BedDouble,
  Wallet,
  ArrowUpRight,
} from "lucide-react";
import { useModel } from "./model";
import { day, balance, money } from "@/lib/format";

function PatientChart() {
  const { d, clinical } = useModel();
  const [period, setPeriod] = useState(14);
  const today = day();
  const points = Array.from({ length: period }, (_, i) => {
    const stamp = new Date(Date.parse(today) + (i + 1 - period) * 86400000);
    const date = stamp.toISOString().slice(0, 10);
    return {
      date: stamp.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        timeZone: "UTC",
      }),
      registered: d.patients.filter((p) => day(p.createdAt) <= date).length,
      inpatient: d.admissions.filter(
        (a) =>
          day(a.admissionAt) <= date &&
          (!a.dischargedAt || day(a.dischargedAt) > date),
      ).length,
    };
  });
  const tick = { fill: "var(--dim)", fontSize: 12 };
  return (
    <section className="chart">
      <Card padding={5} height="100%">
        <VStack gap={4}>
          <HStack hAlign="between" vAlign="center" gap={2}>
            <h2>Patient activity</h2>
            <select
              aria-label="Activity period"
              value={period}
              onChange={(e) => setPeriod(Number(e.target.value))}
            >
              {[7, 14, 30].map((n) => (
                <option key={n} value={n}>
                  Last {n} days
                </option>
              ))}
            </select>
          </HStack>
          <section className="legend">
            <small>Registered patients</small>
            {!clinical && <small>Inpatients</small>}
          </section>
          <section
            className="plot"
            aria-label="Daily patient counts at the end of each day"
          >
            <ResponsiveContainer
              width="100%"
              height="100%"
              minWidth={0}
              initialDimension={{ width: 520, height: 190 }}
            >
              <AreaChart
                data={points}
                margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
              >
                <defs>
                  {["primary", "secondary"].map((color) => (
                    <linearGradient
                      id={color + "-area"}
                      key={color}
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="0%"
                        stopColor={"var(--" + color + ")"}
                        stopOpacity={0.18}
                      />
                      <stop
                        offset="100%"
                        stopColor={"var(--" + color + ")"}
                        stopOpacity={0.01}
                      />
                    </linearGradient>
                  ))}
                </defs>
                <CartesianGrid
                  vertical={false}
                  stroke="var(--line)"
                  strokeDasharray="4 4"
                />
                <XAxis
                  dataKey="date"
                  tick={tick}
                  tickLine={false}
                  tickMargin={10}
                  axisLine={false}
                  minTickGap={20}
                  interval="preserveStartEnd"
                />
                <YAxis
                  tick={tick}
                  tickLine={false}
                  axisLine={false}
                  width={28}
                  allowDecimals={false}
                />
                <Tooltip
                  cursor={{ stroke: "var(--border)" }}
                  contentStyle={{
                    borderRadius: 10,
                    borderColor: "var(--line)",
                    backgroundColor: "var(--surface)",
                    color: "var(--ink)",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="registered"
                  name="Registered patients"
                  strokeWidth={2.5}
                  stroke="var(--primary)"
                  fill="url(#primary-area)"
                  isAnimationActive={false}
                />
                {!clinical && (
                  <Area
                    type="monotone"
                    dataKey="inpatient"
                    name="Inpatients"
                    strokeDasharray="6 4"
                    strokeWidth={2.5}
                    stroke="var(--secondary)"
                    fill="url(#secondary-area)"
                    isAnimationActive={false}
                  />
                )}
              </AreaChart>
            </ResponsiveContainer>
          </section>
        </VStack>
      </Card>
    </section>
  );
}
function Capacity() {
  const { d, go } = useModel();
  const count = (status: string) =>
    d.beds.filter((b) => b.status === status).length;
  const used = count("OCCUPIED"),
    free = count("AVAILABLE");
  return (
    <section className="capacity">
      <Card padding={5} height="100%">
        <VStack gap={4}>
          <header className="between">
            <h2>Bed occupancy</h2>
            <button className="link" onClick={() => go("beds")}>
              View beds
              <ArrowUpRight />
            </button>
          </header>
          <section className="capacityTotal">
            <strong>{Math.round((100 * used) / (d.beds.length || 1))}%</strong>
            <small>
              {used} occupied / {free} available
            </small>
          </section>
          <section className="wardRows">
            {d.wards.map((w) => {
              const rooms = d.rooms.filter((r) => r.wardId === w.id);
              const beds = d.beds.filter((b) =>
                rooms.some((r) => r.id === b.roomId),
              );
              return (
                <section key={w.id}>
                  <header className="between">
                    {w.name}
                    <small>
                      {beds.filter((b) => b.status === "OCCUPIED").length} /{" "}
                      {beds.length}
                    </small>
                  </header>
                  <section className="bedBar">
                    {beds.map((b) => (
                      <i
                        key={b.id}
                        title={b.bedNumber + " " + b.status}
                        className={b.status}
                      />
                    ))}
                  </section>
                </section>
              );
            })}
          </section>
          <section className="legend">
            <small>Occupied</small>
            <small>Available</small>
            <small>Offline</small>
          </section>
        </VStack>
      </Card>
    </section>
  );
}
export function Activity() {
  const { d, go, clinical } = useModel();
  const due = d.bills.reduce((s, b) => s + balance(b), 0);
  const active = d.admissions.filter((a) => a.status === "ACTIVE").length;
  const visits = d.appointments.filter(
    (a) => day(a.scheduledAt) === day() && a.status !== "CANCELLED",
  );
  const metrics = [
    {
      title: "Registered patients",
      value: d.patients.length,
      description:
        d.patients.filter((p) => day(p.createdAt) === day()).length +
        " added today",
      icon: Users,
      to: "patients",
    },
    {
      title: "Today's appointments",
      value: visits.length,
      description:
        visits.filter((v) => v.status === "COMPLETED").length + " completed",
      icon: CalendarDays,
      to: "appointments",
    },
    {
      title: "Active admissions",
      value: active,
      description:
        d.beds.filter((b) => b.status === "AVAILABLE").length +
        " available beds",
      icon: BedDouble,
      to: "admissions",
    },
    {
      title: "Outstanding dues",
      value: money(due),
      description:
        d.bills.filter((b) => balance(b) > 0).length + " open invoices",
      icon: Wallet,
      to: "billing",
    },
  ];
  return (
    <VStack gap={4}>
      <Grid columns={{ minWidth: 360, max: 2, repeat: "fit" }} gap={4}>
        {Array.from({ length: clinical ? 1 : 2 }, (_, i) => (
          <Grid key={i} columns={2} gap={3}>
            {metrics
              .slice(i * 2, i * 2 + 2)
              .map(({ title, value, description, icon: Icon, to }) => (
                <button
                  key={to}
                  className={"stat " + to}
                  onClick={() => go(to)}
                >
                  <VStack gap={2}>
                    <header>
                      <Icon />
                      {title}
                    </header>
                    <strong>{value}</strong>
                    <small>{description}</small>
                  </VStack>
                </button>
              ))}
          </Grid>
        ))}
      </Grid>
      <section className={clinical ? "" : "analytics"}>
        <PatientChart />
        {!clinical && <Capacity />}
      </section>
    </VStack>
  );
}
