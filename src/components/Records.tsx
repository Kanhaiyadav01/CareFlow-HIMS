import { useState, type ReactNode } from "react";
import {
  Users,
  CalendarDays,
  Hospital,
  IndianRupee,
  ChevronRight,
  Search,
  BedDouble,
  ReceiptText,
} from "lucide-react";
import { Stack } from "@lucasmarkes/hairline/react";
import { day, date, time, money, balance, label } from "@/lib/format";
import { titles, lookup, useModel, locationOf } from "./model";

export function Status({ value }: { value: string }) {
  return <span className={"status " + value}>{label(value)}</span>;
}
export function Empty() {
  return (
    <section className="empty">
      <Stack aria-hidden="true" />
      No matching records
    </section>
  );
}
type Row = {
  id: string;
  cells: ReactNode[];
  open: () => void;
  status?: string;
  date?: string;
  search: string;
};
function useRows(key: string, patientId?: string) {
  const { d, open } = useModel();
  const patient = (id: string) => lookup(d.patients, id);
  const doctor = (id: string) => lookup(d.doctors, id);
  const dept = (id: string) => lookup(d.departments, id).name;
  const person = (id: string) => (
    <section>
      {patient(id).fullName}
      <small>{patient(id).uhid}</small>
    </section>
  );
  const find = (id: string) =>
    [patient(id).fullName, patient(id).uhid, patient(id).phone].join(" ");
  const filter = (a: { patientId: string }) =>
    !patientId || a.patientId === patientId;
  let heads: string[] = [],
    rows: Row[] = [];
  switch (key) {
    case "patients":
      heads = ["Patient", "Phone", "Date of birth", "Gender", "Registered"];
      rows = d.patients.map((p) => ({
        id: p.id,
        cells: [
          person(p.id),
          p.phone,
          date(p.dateOfBirth),
          p.gender,
          date(p.createdAt),
        ],
        open: () => open("profile", p.id),
        search: find(p.id),
        date: p.createdAt,
      }));
      break;
    case "doctors":
      heads = [
        "Doctor",
        "Department",
        "Speciality",
        "Availability",
        "Fee",
        "Status",
      ];
      rows = d.doctors.map((a) => {
        const status = a.active ? "ACTIVE" : "INACTIVE";
        return {
          id: a.id,
          cells: [
            a.name,
            dept(a.departmentId),
            a.speciality,
            a.availability,
            money(a.consultationFee),
            <Status key="state" value={status} />,
          ],
          open: () => open("doctors", a.id),
          search: [a.name, a.speciality, dept(a.departmentId)].join(" "),
          status,
        };
      });
      break;
    case "appointments":
    case "schedule":
      heads =
        key === "schedule"
          ? ["Time", "Patient", "Doctor", "Status"]
          : ["Patient", "Date & time", "Doctor", "Department", "Status"];
      rows = d.appointments
        .filter(filter)
        .filter(
          (a) =>
            key !== "schedule" ||
            (day(a.scheduledAt) === day() && a.status !== "CANCELLED"),
        )
        .map((a) => ({
          id: a.id,
          cells: [
            ...(key === "schedule"
              ? [
                  time(a.scheduledAt),
                  person(a.patientId),
                  doctor(a.doctorId).name,
                ]
              : [
                  person(a.patientId),
                  date(a.scheduledAt) + " " + time(a.scheduledAt),
                  doctor(a.doctorId).name,
                  dept(a.departmentId),
                ]),
            <Status key="state" value={a.status} />,
          ],
          open: () => open("visit", a.id),
          search:
            find(a.patientId) +
            " " +
            doctor(a.doctorId).name +
            " " +
            dept(a.departmentId),
          date: a.scheduledAt,
          status: a.status,
        }));
      if (key === "schedule") rows.reverse();
      break;
    case "consultations":
      heads = ["Patient", "Doctor", "Diagnosis", "Consulted"];
      rows = d.consultations
        .filter(filter)
        .map((c) => ({
          id: c.id,
          cells: [
            person(c.patientId),
            doctor(c.doctorId).name,
            c.diagnosis,
            date(c.createdAt),
          ],
          open: () => open("note", c.id),
          date: c.createdAt,
          search: find(c.patientId) + " " + doctor(c.doctorId).name,
        }));
      break;
    case "admissions":
    case "current":
      heads = [
        "Patient",
        "Ward / room / bed",
        "Attending doctor",
        "Admitted",
        "Status",
      ];
      rows = d.admissions
        .filter(filter)
        .filter((a) => key !== "current" || a.status === "ACTIVE")
        .map((a) => ({
          id: a.id,
          cells: [
            person(a.patientId),
            locationOf(d, a.bedId),
            doctor(a.doctorId).name,
            date(a.admissionAt),
            <Status key="state" value={a.status} />,
          ],
          open: () => open("stay", a.id),
          search: find(a.patientId) + " " + locationOf(d, a.bedId),
          status: a.status,
          date: a.admissionAt,
        }));
      break;
    case "billing":
    case "dues":
      heads = ["Patient", "Invoice", "Total", "Outstanding", "Status"];
      rows = d.bills
        .filter(filter)
        .filter((b) => key !== "dues" || balance(b) > 0)
        .map((b) => ({
          id: b.id,
          cells: [
            person(b.patientId),
            b.billNumber,
            money(b.grandTotal),
            money(balance(b)),
            <Status key="state" value={b.paymentStatus} />,
          ],
          open: () => open("invoice", b.id),
          search: find(b.patientId) + " " + b.billNumber,
          status: b.paymentStatus,
          date: b.createdAt,
        }));
      break;
    case "discharges":
      heads = ["Patient", "Discharged", "Diagnosis", "Condition"];
      rows = d.discharges
        .filter((b) => filter(lookup(d.admissions, b.admissionId)))
        .map((b) => {
          const id = lookup(d.admissions, b.admissionId).patientId;
          return {
            id: b.id,
            cells: [
              person(id),
              date(b.dischargeAt),
              b.diagnosis,
              b.finalStatus,
            ],
            search: find(id),
            open: () => open("summary", b.id),
            date: b.dischargeAt,
          };
        });
      break;
    case "beds":
      heads = ["Ward / room / bed", "Patient", "Daily rate", "Status"];
      rows = d.beds.map((b) => {
        const stay = d.admissions.find(
          (a) => a.bedId === b.id && a.status === "ACTIVE",
        );
        return {
          id: b.id,
          cells: [
            locationOf(d, b.id),
            stay ? person(stay.patientId) : "—",
            money(b.dailyRate),
            <Status key="state" value={b.status} />,
          ],
          search:
            locationOf(d, b.id) + (stay ? " " + find(stay.patientId) : ""),
          status: b.status,
          open: () => (stay ? open("stay", stay.id) : open("beds", b.id)),
        };
      });
  }
  return { heads, rows };
}
function Table({
  heads,
  rows,
  view,
}: {
  heads: string[];
  rows: Row[];
  view: string;
}) {
  const { admin } = useModel();
  if (!rows.length) return <Empty />;
  return (
    <section className="scroll records">
      <table>
        <thead>
          <tr>
            {heads.map((h) => (
              <th key={h}>{h}</th>
            ))}
            <th aria-label="Open" />
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const read =
              !admin &&
              (view === "doctors" ||
                (view === "beds" && row.status !== "OCCUPIED"));
            return (
              <tr
                key={row.id}
                onClick={read ? undefined : row.open}
                className={read ? "" : "selectable"}
              >
                {row.cells.map((c, i) => (
                  <td key={i} data-heading={heads[i]}>
                    {c}
                  </td>
                ))}
                <td>
                  {!read && (
                    <button
                      className="plain"
                      aria-label={"Open " + row.search}
                      onClick={(e) => {
                        e.stopPropagation();
                        row.open();
                      }}
                    >
                      <ChevronRight />
                    </button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}
export function History({ id }: { id: string }) {
  const { clinical } = useModel();
  const [key, setKey] = useState("appointments");
  const data = useRows(key, id);
  return (
    <>
      <nav className="tabs">
        {[
          "appointments",
          "consultations",
          ...(clinical ? [] : ["admissions", "billing", "discharges"]),
        ].map((k) => (
          <button key={k} aria-pressed={key === k} onClick={() => setKey(k)}>
            {titles[k]}
          </button>
        ))}
      </nav>
      <Table {...data} view={key} />
    </>
  );
}
const reports = {
  patients: "Patient register",
  appointments: "Appointments",
  current: "Current inpatients",
  beds: "Bed occupancy",
  dues: "Outstanding dues",
};
export function Listing({ view, query }: { view: string; query: string }) {
  const [report, setReport] = useState("patients");
  const [search, setSearch] = useState(query),
    [status, setStatus] = useState(""),
    [when, setWhen] = useState(""),
    [dep, setDep] = useState(""),
    [index, setIndex] = useState(0);
  const { admin, clinical, d, open, go } = useModel();
  const key = view === "reports" ? report : view;
  const { heads, rows } = useRows(key);
  const filtered = rows.filter(
    (r) =>
      r.search.toLowerCase().includes(search.trim().toLowerCase()) &&
      (!status || r.status === status) &&
      (!when || (r.date && day(r.date) === when)) &&
      (!dep || r.search.includes(dep)),
  );
  const states = Array.from(new Set(rows.map((r) => r.status).filter(Boolean)));
  const page = Math.min(
    index,
    Math.max(0, Math.ceil(filtered.length / 12) - 1),
  );
  return (
    <>
      {view === "reports" && (
        <nav className="tabs">
          {Object.entries(reports).map(([k, v]) => (
            <button
              key={k}
              aria-pressed={k === key}
              onClick={() => {
                setReport(k);
                setStatus("");
                setWhen("");
                setSearch("");
                setIndex(0);
              }}
            >
              {v}
            </button>
          ))}
        </nav>
      )}
      <section className="panel">
        <section className="tools" onChange={() => setIndex(0)}>
          <section className="inputIcon">
            <Search />
            <input
              aria-label="Search records"
              placeholder={
                key === "patients"
                  ? "Search name, phone or UHID"
                  : "Search records…"
              }
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </section>
          {states.length > 0 && (
            <select
              aria-label="Filter status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="">All statuses</option>
              {states.map((s) => (
                <option key={s} value={s}>
                  {label(s!)}
                </option>
              ))}
            </select>
          )}
          {key === "appointments" && (
            <input
              aria-label="Filter date"
              type="date"
              value={when}
              onChange={(e) => setWhen(e.target.value)}
            />
          )}
          {key === "doctors" && (
            <select
              aria-label="Filter department"
              onChange={(e) => setDep(e.target.value)}
            >
              <option value="">All departments</option>
              {d.departments.map((a) => (
                <option key={a.id}>{a.name}</option>
              ))}
            </select>
          )}
          {view === "beds" && admin && (
            <>
              <button onClick={() => open("wards")}>Add ward</button>
              <button onClick={() => open("rooms")}>Add room</button>
            </>
          )}
          {view === "consultations" && (
            <button onClick={() => go("appointments")}>
              View appointments
            </button>
          )}
          {view === "discharges" && (
            <button onClick={() => go("admissions")}>View admissions</button>
          )}
          {view === "billing" && !clinical && (
            <button onClick={() => open("payments")}>Record payment</button>
          )}
        </section>
        {view === "beds" ? (
          <section className="wards">
            {d.wards.map((w) => (
              <section key={w.id}>
                <header className="between">
                  <h2>{w.name}</h2>
                  {admin && (
                    <button onClick={() => open("wards", w.id)}>
                      Edit ward
                    </button>
                  )}
                </header>
                {d.rooms
                  .filter((r) => r.wardId === w.id)
                  .map((r) => (
                    <section key={r.id} className="room">
                      <section>
                        Room {r.roomNumber}
                        <small>{r.type}</small>
                        {admin && (
                          <button
                            className="link"
                            onClick={() => open("rooms", r.id)}
                          >
                            Edit room
                          </button>
                        )}
                      </section>
                      {filtered
                        .filter((row) => lookup(d.beds, row.id).roomId === r.id)
                        .map((row) => (
                          <button
                            className="bed"
                            key={row.id}
                            disabled={!admin && row.status !== "OCCUPIED"}
                            onClick={row.open}
                          >
                            <BedDouble />
                            {lookup(d.beds, row.id).bedNumber}
                            <Status value={row.status!} />
                          </button>
                        ))}
                    </section>
                  ))}
              </section>
            ))}
            {!filtered.length && <Empty />}
          </section>
        ) : (
          <>
            <Table
              heads={heads}
              rows={filtered.slice(page * 12, page * 12 + 12)}
              view={key}
            />
            <footer className="between">
              <small>{filtered.length} records</small>
              {filtered.length > 12 && (
                <section className="actions">
                  <button disabled={!page} onClick={() => setIndex(page - 1)}>
                    Previous
                  </button>
                  {page + 1}
                  <button
                    disabled={(page + 1) * 12 >= filtered.length}
                    onClick={() => setIndex(page + 1)}
                  >
                    Next
                  </button>
                </section>
              )}
            </footer>
          </>
        )}
      </section>
    </>
  );
}
function Panel({
  name,
  view,
  to,
  limit = 5,
}: {
  name: string;
  view: string;
  to?: string;
  limit?: number;
}) {
  const { go } = useModel();
  const { rows, heads } = useRows(view);
  return (
    <section className="panel">
      <header className="between">
        <h2>{name}</h2>
        <button className="link" onClick={() => go(to || view)}>
          View all
        </button>
      </header>
      <Table heads={heads} rows={rows.slice(0, limit)} view={view} />
    </section>
  );
}
export function Dashboard() {
  const { d, go, open, clinical } = useModel();
  const active = d.admissions.filter((a) => a.status === "ACTIVE").length;
  const occupied = d.beds.filter((b) => b.status === "OCCUPIED").length;
  const available = d.beds.filter((b) => b.status === "AVAILABLE").length;
  const total = d.beds.length;
  const ratio = total ? occupied / total : 0;
  const due = d.bills.reduce((s, b) => s + balance(b), 0);
  const visits = d.appointments.filter(
    (a) => day(a.scheduledAt) === day() && a.status !== "CANCELLED",
  ).length;
  const metrics = [
    ["Registered patients", d.patients.length, "patients"],
    ["Today's appointments", visits, "appointments"],
    ["Active admissions", active, "admissions"],
    ["Outstanding dues", money(due), "billing"],
  ] as const;
  return (
    <>
      <section className="metrics">
        {metrics.slice(0, clinical ? 2 : 4).map(([name, value, to], i) => {
          const Icon = [Users, CalendarDays, Hospital, IndianRupee][i];
          return (
            <button key={name} onClick={() => go(to)}>
              <Icon />
              <section>
                {name}
                <strong>{value}</strong>
              </section>
            </button>
          );
        })}
      </section>
      <section className={clinical ? "" : "overview"}>
        <Panel
          name="Today’s schedule"
          view="schedule"
          to="appointments"
          limit={6}
        />
        {!clinical && (
          <section className="rail">
            <section className="panel">
              <header className="between">
                <h2>Bed occupancy</h2>
                <button className="link" onClick={() => go("beds")}>
                  Manage
                </button>
              </header>
              <section className="occupancy">
                <figure>
                  <svg viewBox="0 0 120 120" aria-hidden>
                    {[total, occupied + available, occupied].map((n, i) => (
                      <circle
                        key={i}
                        cx="60"
                        cy="60"
                        r="50"
                        fill="none"
                        strokeWidth="13"
                        pathLength="100"
                        strokeDasharray={
                          Math.max(0, (n / (total || 1)) * 100 - 1) + " 100"
                        }
                        transform="rotate(-90 60 60)"
                      />
                    ))}
                  </svg>
                  <figcaption>
                    {Math.round(ratio * 100)}%<small>Occupied</small>
                  </figcaption>
                </figure>
                <section>
                  {["Occupied", "Available", "Offline"].map((v, i) => (
                    <p key={v}>
                      {v}
                      <b>
                        {[occupied, available, total - occupied - available][i]}
                      </b>
                    </p>
                  ))}
                </section>
              </section>
            </section>
            <section className="panel quick">
              <h2>Quick actions</h2>
              <button onClick={() => open("admissions")}>
                <BedDouble />
                Admit patient
                <ChevronRight />
              </button>
              <button onClick={() => open("payments")}>
                <ReceiptText />
                Record payment
                <ChevronRight />
              </button>
            </section>
          </section>
        )}
      </section>
      <Panel name="Recent registrations" view="patients" limit={4} />
      {!clinical && (
        <>
          <Panel name="Current inpatients" view="current" to="admissions" />
          <Panel name="Pending payments" view="dues" to="billing" />
        </>
      )}
    </>
  );
}
