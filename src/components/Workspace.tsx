"use client";
import { useEffect, useRef, useState } from "react";
import {
  LayoutDashboard,
  PanelLeftClose,
  PanelLeftOpen,
  Users,
  CalendarDays,
  Stethoscope,
  ClipboardPlus,
  BedDouble,
  Hospital,
  ReceiptText,
  LogOut,
  ChartColumn,
  ClipboardCheck,
  Search,
  Menu,
  ChevronRight,
  Plus,
  X,
  RefreshCw,
} from "lucide-react";
import type { Actor } from "@/lib/auth";
import type { RecordsData } from "@/services/records";
import { ThemeToggle } from "./ThemeToggle";
import { Brand } from "./Brand";
import {
  context,
  titles,
  actions,
  type DialogState,
  type Model,
} from "./model";
import { Dashboard, Listing } from "./Records";
import { Form } from "./Form";
import { Detail } from "./Detail";
import { label } from "@/lib/format";
const icons = [
  LayoutDashboard,
  Users,
  CalendarDays,
  Stethoscope,
  ClipboardPlus,
  Hospital,
  BedDouble,
  ReceiptText,
  ClipboardCheck,
  ChartColumn,
];
const headers = { "Content-Type": "application/json" };
export default function Workspace({
  initial,
  user,
  page,
}: {
  initial: RecordsData;
  user: Actor;
  page: string;
}) {
  const [compact, setCompact] = useState(false);
  const [d, setData] = useState(initial),
    [view, setView] = useState(page),
    [menu, setMenu] = useState(false),
    [search, setSearch] = useState(""),
    [query, setQuery] = useState("");
  const [modal, setModal] = useState<DialogState>(),
    [error, setError] = useState(""),
    [toast, setToast] = useState(""),
    [busy, setBusy] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null),
    global = useRef<HTMLInputElement>(null);
  const admin = user.role === "ADMIN",
    clinical = user.role === "DOCTOR";
  function close() {
    setModal(undefined);
    setError("");
  }
  function open(kind: string, id?: string, patientId?: string, refId?: string) {
    setModal({ kind, id, patientId, refId });
    setError("");
    setSearch("");
    setMenu(false);
  }
  function go(name: string, q = "") {
    close();
    setView(name);
    setQuery(q);
    setSearch("");
    setMenu(false);
    window.history.pushState(null, "", "/" + name);
    window.scrollTo(0, 0);
  }
  useEffect(() => {
    const resize = () => {
      if (innerWidth > 1100) setMenu(false);
    };
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);
  useEffect(() => {
    const pop = () => {
      close();
      setQuery("");
      setView(location.pathname.slice(1) || "dashboard");
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenu(false);
        setSearch("");
      }
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        global.current?.focus();
      }
    };
    window.addEventListener("popstate", pop);
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("popstate", pop);
      window.removeEventListener("keydown", key);
    };
  }, []);
  useEffect(() => {
    if (modal) {
      dialog.current?.showModal();
      dialog.current?.scrollTo(0, 0);
    }
  }, [modal]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 4000);
    return () => clearTimeout(t);
  }, [toast]);
  async function refresh() {
    const r = await fetch("/api/dashboard", { cache: "no-store" });
    if (r.status === 401) location.replace("/login");
    if (!r.ok) throw Error("Unable to refresh. Reload before retrying.");
    setData(await r.json());
  }
  const save: Model["save"] = async (path, body, edit, next) => {
    if (busy) return;
    setBusy(true);
    setError("");
    let saved = false;
    try {
      if (path) {
        const r = await fetch("/api/" + path, {
          method: edit ? "PATCH" : "POST",
          headers,
          body: JSON.stringify(body),
        });
        if (r.status === 401) location.replace("/login");
        const result = await r.json();
        if (!r.ok) throw Error(result.error);
        if (path === "auth/logout") {
          location.replace("/login");
          return;
        }
        saved = true;
        await refresh();
        close();
        setToast(
          result.uhid ? "Patient saved • " + result.uhid : "Changes saved",
        );
        next?.(result);
      } else await refresh();
    } catch (e) {
      if (saved) close();
      setError(
        saved
          ? "Saved. Reload the page for updated records."
          : e instanceof Error
            ? e.message
            : "Request failed",
      );
    } finally {
      setBusy(false);
    }
  };
  const allowed = Object.keys(titles).filter(
    (k) =>
      !clinical ||
      ["dashboard", "patients", "appointments", "consultations"].includes(k),
  );
  const matches = d.patients
    .filter((p) =>
      [p.fullName, p.phone, p.uhid]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase()),
    )
    .slice(0, 6);
  const primary =
    !clinical &&
    [
      "patients",
      "appointments",
      "admissions",
      "billing",
      ...(admin ? ["doctors", "beds"] : []),
    ].includes(view);
  const alert = error && (
    <p role="alert" className="error">
      {error}
    </p>
  );
  return (
    <context.Provider
      value={{ d, user, admin, clinical, open, go, save, busy, close }}
    >
      <section className={compact ? "shell compact" : "shell"}>
        {menu && (
          <button
            className="scrim"
            aria-label="Close menu"
            onClick={() => setMenu(false)}
          />
        )}
        <aside className={menu ? "expanded" : ""}>
          <Brand />
          {[
            [
              "Workspace",
              [
                "dashboard",
                "patients",
                "appointments",
                "doctors",
                "consultations",
              ],
            ],
            ["Inpatient care", ["admissions", "beds", "discharges"]],
            ["Finance & insights", ["billing", "reports"]],
          ].map(([group, keys]) => {
            const routes = (keys as string[]).filter((k) =>
              allowed.includes(k),
            );
            return routes.length ? (
              <nav key={String(group)} aria-label={String(group)}>
                <small>{group}</small>
                {routes.map((k) => {
                  const Icon = icons[Object.keys(titles).indexOf(k)];
                  return (
                    <button
                      key={k}
                      title={titles[k]}
                      aria-label={titles[k]}
                      aria-current={view === k ? "page" : undefined}
                      onClick={() => go(k)}
                    >
                      <Icon />
                      <span>{titles[k]}</span>
                    </button>
                  );
                })}
              </nav>
            ) : null;
          })}
          <footer>
            <section className="identity">
              <b className="avatar">
                {user.name
                  .replace("Dr. ", "")
                  .split(" ")
                  .map((n) => n[0])
                  .join("")}
              </b>
              <section>
                {user.name}
                <small>{label(user.role)}</small>
              </section>
            </section>
            <button
              aria-label="Sign out"
              title="Sign out"
              disabled={busy}
              onClick={() => save("auth/logout", {})}
            >
              <LogOut />
              <span>Sign out</span>
            </button>
          </footer>
        </aside>
        <section className="content" inert={menu}>
          <header className="top">
            <button
              className="plain menu"
              aria-label="Open menu"
              onClick={() => setMenu(true)}
            >
              <Menu />
            </button>
            <button
              className="plain collapseNav"
              aria-label={compact ? "Expand sidebar" : "Collapse sidebar"}
              onClick={() => setCompact(!compact)}
            >
              {compact ? <PanelLeftOpen /> : <PanelLeftClose />}
            </button>
            <section className="crumb">
              Workspace <ChevronRight />
              {titles[view]}
            </section>
            <section className="finder inputIcon">
              <Search />
              <input
                aria-label="Find patient"
                ref={global}
                placeholder="Search patients…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && matches[0])
                    open("profile", matches[0].id);
                }}
              />
              {search ? (
                <button
                  className="plain"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                >
                  <X />
                </button>
              ) : (
                <kbd>Ctrl K</kbd>
              )}
              {search && (
                <section className="matches">
                  {matches.length ? (
                    matches.map((p) => (
                      <button key={p.id} onClick={() => open("profile", p.id)}>
                        {p.fullName}
                        <small>{p.uhid}</small>
                      </button>
                    ))
                  ) : (
                    <small>No matching patients</small>
                  )}
                </section>
              )}
            </section>
            <button
              className="plain"
              disabled={busy}
              onClick={() => save("", {})}
              aria-label="Refresh records"
            >
              <RefreshCw className={busy ? "spin" : ""} />
            </button>
            <ThemeToggle />
            <small className="environment">Fictional data only</small>
          </header>
          <main className="page">
            <header className="heading">
              <section>
                <h1>{titles[view]}</h1>
                {view === "dashboard" && (
                  <p>
                    {new Date().toLocaleDateString("en-GB", {
                      dateStyle: "full",
                      timeZone: "Asia/Kolkata",
                    })}
                  </p>
                )}
              </section>
              {primary && (
                <button className="primary" onClick={() => open(view)}>
                  <Plus />
                  {actions[view]}
                </button>
              )}
              {view === "dashboard" && !clinical && (
                <section className="actions">
                  <button onClick={() => open("appointments")}>
                    <CalendarDays />
                    Book appointment
                  </button>
                  <button className="primary" onClick={() => open("patients")}>
                    <Plus />
                    Register patient
                  </button>
                </section>
              )}
            </header>
            {!modal && alert}
            {view === "dashboard" ? (
              <Dashboard />
            ) : (
              <Listing key={view + query} view={view} query={query} />
            )}
          </main>
        </section>
      </section>
      {modal && (
        <dialog
          ref={dialog}
          aria-labelledby="modalTitle"
          onCancel={(e) => {
            e.preventDefault();
            if (!busy) close();
          }}
        >
          <header className="between">
            <h2 id="modalTitle">
              {modal.id &&
              ["patients", "doctors", "beds", "rooms", "wards"].includes(
                modal.kind,
              )
                ? "Edit " + modal.kind.slice(0, -1)
                : actions[modal.kind] ||
                  (
                    {
                      profile: "Patient profile",
                      visit: "Appointment",
                      stay: "Admission details",
                      invoice: "Invoice",
                      summary: "Discharge summary",
                      note: "Consultation",
                    } as Record<string, string>
                  )[modal.kind]}
            </h2>
            <button
              className="plain"
              disabled={busy}
              aria-label="Close"
              onClick={close}
            >
              <X />
            </button>
          </header>
          <article key={JSON.stringify(modal)}>
            {actions[modal.kind] ? (
              <Form modal={modal} />
            ) : (
              <Detail modal={modal} />
            )}
          </article>
          {alert}
        </dialog>
      )}
      {toast && <output role="status">{toast}</output>}
    </context.Provider>
  );
}
