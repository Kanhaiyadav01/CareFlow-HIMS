import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { Trash2, Plus } from "lucide-react";
import {
  actions,
  type DialogState,
  type Kind,
  locationOf,
  lookup,
  useModel,
} from "./model";
import { paise, balance, money, day, dateTime, label } from "@/lib/format";
import { Clearance } from "./Detail";
type Options = (string | [string, string])[];
const currency = (n: number) => String(n / 100);
function Picker({
  name,
  title,
  list,
  value,
  change,
  optional = false,
  disabled = false,
  placeholder = "Select…",
}: {
  name: string;
  title: string;
  list: Options;
  value?: string;
  change?: (v: string) => void;
  optional?: boolean;
  disabled?: boolean;
  placeholder?: string;
}) {
  return (
    <label>
      {title}
      <select
        name={name}
        required={!optional}
        disabled={disabled}
        defaultValue={change ? undefined : (value ?? "")}
        value={change ? value : undefined}
        onChange={change ? (e) => change(e.target.value) : undefined}
      >
        <option value="">{placeholder}</option>
        {list.map((v) => {
          const [key, text] = typeof v === "string" ? [v, v] : v;
          return (
            <option value={key} key={key}>
              {text}
            </option>
          );
        })}
      </select>
    </label>
  );
}
export function Form({
  modal: { kind, id, patientId, refId },
}: {
  modal: DialogState;
}) {
  const { d, save, busy, open, close } = useModel();
  const [patient, setPatient] = useState(patientId || ""),
    [dept, setDept] = useState(""),
    [ward, setWard] = useState(""),
    [room, setRoom] = useState("");
  const [ref, setRef] = useState(refId || ""),
    [confirm, setConfirm] = useState(false);
  const [lines, setLines] = useState<number[]>(kind === "billing" ? [0] : []);
  const [total, setTotal] = useState(0);
  const counter = useRef(0),
    request = useRef("");
  const isBill = kind === "billing",
    isStay = kind === "admissions";
  const current =
    id && kind !== "cancel"
      ? (d[kind as Kind].find((x) => x.id === id) as Record<string, unknown>)
      : undefined;
  const bills = d.bills.filter((b) => b.admissionId === ref);
  const blocked =
    kind === "discharges" &&
    (!bills.length || bills.some((b) => balance(b) > 0));
  const invoice = lookup(d.bills, ref);
  const amount = invoice ? balance(invoice) : 0;
  function field(
    name: string,
    title: string,
    type = "text",
    value?: string,
    optional = false,
  ) {
    const cash = type === "cash",
      quantity = type === "quantity";
    return (
      <label>
        {title}
        <input
          name={name}
          required={!optional}
          type={cash || quantity ? "number" : type}
          inputMode={cash ? "decimal" : undefined}
          min={
            quantity
              ? 1
              : cash
                ? name === "amount" || name.startsWith("unitPrice")
                  ? 0.01
                  : 0
                : type === "date"
                  ? "1900-01-01"
                  : undefined
          }
          max={
            quantity
              ? 1000
              : cash
                ? 9999999.99
                : type === "date"
                  ? day()
                  : undefined
          }
          step={cash ? "0.01" : undefined}
          minLength={name === "fullName" ? 2 : undefined}
          maxLength={100}
          pattern={type === "tel" ? "[+]?[0-9]{7,15}" : undefined}
          title={type === "tel" ? "Enter 7 to 15 digits" : undefined}
          defaultValue={value ?? String(current?.[name] ?? "")}
        />
      </label>
    );
  }
  const area = (name: string, title: string) => (
    <label className="wide">
      {title}
      <textarea
        rows={2}
        name={name}
        required
        maxLength={1000}
        defaultValue={String(current?.[name] ?? "")}
      />
    </label>
  );
  const pick = (name: string, title: string, list: Options, value?: string) => (
    <Picker
      name={name}
      title={title}
      list={list}
      value={value ?? String(current?.[name] ?? "")}
    />
  );
  const depts: Options = d.departments.map((a) => [a.id, a.name]);
  const wards: Options = d.wards.map((a) => [a.id, a.name]);
  const wardPicker = (
    <Picker
      name="wardId"
      title="Ward"
      list={wards}
      value={ward}
      change={(v) => {
        setWard(v);
        setRoom("");
      }}
    />
  );
  const roomPicker = (
    <Picker
      name="roomId"
      title="Room"
      list={d.rooms
        .filter((a) => a.wardId === ward)
        .map((a) => [a.id, a.roomNumber])}
      value={room}
      change={setRoom}
    />
  );
  const selector = (
    <Picker
      name="patientId"
      title="Patient"
      value={patient}
      change={(v) => {
        setPatient(v);
        setRef("");
      }}
      list={d.patients.map((a) => [a.id, a.fullName + " • " + a.uhid])}
    />
  );
  const lineItems = (data: FormData) =>
    lines.map((i) => ({
      category: String(data.get("category" + i)),
      description: String(data.get("description" + i)),
      quantity: Number(data.get("quantity" + i)),
      unitPrice: String(data.get("unitPrice" + i) || "0"),
    }));
  function calculate(form: HTMLFormElement, omit?: number) {
    if (!isBill) return;
    const data = new FormData(form);
    setTotal(
      lineItems(data).reduce(
        (s, v, i) =>
          s + (lines[i] === omit ? 0 : v.quantity * paise(v.unitPrice)),
        0,
      ) -
        paise(String(data.get("discount") || 0)) +
        paise(String(data.get("tax") || 0)),
    );
  }
  const items = (
    <section className="wide items">
      <h3>{isBill ? "Bill items" : "Prescription"}</h3>
      {lines.map((i, n) => (
        <fieldset key={isBill && i === 0 ? "first-" + ref : i}>
          <legend>
            {isBill ? "Charge" : "Medicine"} {n + 1}
          </legend>
          {isBill ? (
            <>
              {pick(
                "category" + i,
                "Category",
                [
                  "CONSULTATION",
                  "ROOM_BED",
                  "PROCEDURE",
                  "LAB",
                  "PHARMACY",
                  "OTHER",
                ].map((c) => [c, label(c)]),
                n ? "OTHER" : ref ? "ROOM_BED" : "CONSULTATION",
              )}
              {field(
                "description" + i,
                "Description",
                "text",
                !n && ref ? "Bed charge" : "",
              )}
              {field("quantity" + i, "Quantity", "quantity", "1")}
              {field(
                "unitPrice" + i,
                "Unit price (₹)",
                "cash",
                !n && ref
                  ? currency(
                      lookup(d.beds, lookup(d.admissions, ref).bedId).dailyRate,
                    )
                  : "",
              )}
            </>
          ) : (
            <>
              {field("medicine" + i, "Medicine name")}
              {field("dosage" + i, "Dosage")}
              {field("frequency" + i, "Frequency")}
              {field("duration" + i, "Duration")}
              {field(
                "instructions" + i,
                "Instructions (optional)",
                "text",
                "",
                true,
              )}
            </>
          )}
          {(!isBill || lines.length > 1) && (
            <button
              type="button"
              onClick={(e) => {
                calculate(e.currentTarget.form!, i);
                setLines(lines.filter((l) => l !== i));
              }}
            >
              <Trash2 />
              Remove
            </button>
          )}
        </fieldset>
      ))}
      <button
        type="button"
        onClick={() => setLines([...lines, ++counter.current])}
      >
        <Plus />
        {isBill ? "Add charge" : "Add medicine"}
      </button>
    </section>
  );
  let fields: ReactNode;
  switch (kind) {
    case "patients":
      fields = (
        <>
          {field("fullName", "Full name")}
          {field(
            "dateOfBirth",
            "Date of birth",
            "date",
            String(current?.dateOfBirth || "").slice(0, 10),
          )}
          {pick("gender", "Gender", ["Female", "Male", "Other"])}
          {field("phone", "Phone", "tel")}
          {area("address", "Address")}
          {field("emergencyContactName", "Emergency contact")}
          {field("emergencyContactPhone", "Emergency phone", "tel")}
        </>
      );
      break;
    case "doctors":
      fields = (
        <>
          {field("name", "Doctor name")}
          {pick("departmentId", "Department", depts)}
          {field("speciality", "Speciality")}
          {field("availability", "Availability")}
          {field(
            "consultationFee",
            "Consultation fee (₹)",
            "cash",
            currency(Number(current?.consultationFee ?? 50000)),
          )}
          {pick(
            "active",
            "Status",
            [
              ["true", "Active"],
              ["false", "Inactive"],
            ],
            String(current?.active ?? true),
          )}
        </>
      );
      break;
    case "wards":
      fields = (
        <>
          {field("name", "Ward name")}
          {field("type", "Type")}
          {area("description", "Description")}
        </>
      );
      break;
    case "rooms":
      fields = (
        <>
          {!id && wardPicker}
          {field("roomNumber", "Room number")}
          {field("type", "Type")}
        </>
      );
      break;
    case "beds":
      fields = (
        <>
          {!id && (
            <>
              {wardPicker}
              {roomPicker}
            </>
          )}
          {field("bedNumber", "Bed number")}
          {field(
            "dailyRate",
            "Daily rate (₹)",
            "cash",
            currency(Number(current?.dailyRate ?? 200000)),
          )}
          {pick(
            "status",
            "Status",
            ["AVAILABLE", "CLEANING", "MAINTENANCE"].map((s) => [s, label(s)]),
            String(current?.status || "AVAILABLE"),
          )}
        </>
      );
      break;
    case "appointments":
    case "admissions":
      fields = (
        <>
          {selector}
          <Picker
            title="Department"
            name="departmentId"
            list={depts}
            value={dept}
            change={setDept}
          />
          <Picker
            key={dept}
            title={isStay ? "Attending doctor" : "Doctor"}
            name="doctorId"
            list={d.doctors
              .filter((a) => a.active && a.departmentId === dept)
              .map((a) => [a.id, a.name + " • " + a.availability])}
          />
          {isStay ? (
            field(
              "admissionAt",
              "Admission time (IST)",
              "datetime-local",
              dateTime(),
            )
          ) : (
            <>
              <label>
                Appointment date
                <input name="date" type="date" required defaultValue={day()} />
              </label>
              {field("time", "Time slot (IST)", "time")}
            </>
          )}
          {area("reason", isStay ? "Admission reason" : "Visit reason")}
          {isStay && (
            <>
              {wardPicker}
              {roomPicker}
              <Picker
                key={room}
                name="bedId"
                title="Available bed"
                placeholder={
                  room &&
                  !d.beds.some(
                    (a) => a.roomId === room && a.status === "AVAILABLE",
                  )
                    ? "No beds available"
                    : "Select…"
                }
                list={d.beds
                  .filter((a) => a.roomId === room && a.status === "AVAILABLE")
                  .map((a) => [
                    a.id,
                    a.bedNumber + " • " + money(a.dailyRate) + "/day",
                  ])}
              />
            </>
          )}
        </>
      );
      break;
    case "consultations":
      fields = (
        <>
          <h3 className="wide">{lookup(d.patients, patient).fullName}</h3>
          {area("symptoms", "Symptoms")}
          {area("diagnosis", "Diagnosis")}
          {area("notes", "Visit notes")}
          {area("advice", "Advice")}
          {items}
        </>
      );
      break;
    case "billing":
      fields = (
        <>
          {selector}
          <Picker
            name="admissionId"
            title="Admission"
            value={ref}
            change={setRef}
            optional
            placeholder="Outpatient"
            list={d.admissions
              .filter((a) => a.patientId === patient && a.status === "ACTIVE")
              .map((a) => [a.id, locationOf(d, a.bedId)])}
          />
          {items}
          {field("discount", "Discount (₹)", "cash", "0")}
          {field("tax", "Tax (₹)", "cash", "0")}
          <h3 className="wide">Grand total {money(total)}</h3>
        </>
      );
      break;
    case "payments":
      fields = (
        <>
          <Picker
            name="billId"
            title="Outstanding bill"
            value={ref}
            change={setRef}
            list={d.bills
              .filter((b) => balance(b) > 0)
              .map((b) => [
                b.id,
                b.billNumber +
                  " • " +
                  lookup(d.patients, b.patientId).fullName +
                  " • " +
                  money(balance(b)),
              ])}
          />
          <section key={ref}>
            {field("amount", "Amount (₹)", "cash", currency(amount))}
          </section>
          {pick(
            "mode",
            "Payment mode",
            ["CASH", "CARD", "UPI", "BANK_TRANSFER"].map((c) => [c, label(c)]),
            "CASH",
          )}
          {field("reference", "Reference (optional)", "text", "", true)}
          <p className="wide">Outstanding {money(amount)}</p>
        </>
      );
      break;
    case "discharges":
      fields = (
        <>
          <section className="wide items">
            <Clearance id={ref} />
          </section>
          {!blocked && (
            <>
              {field(
                "dischargeAt",
                "Discharge time (IST)",
                "datetime-local",
                dateTime(),
              )}
              {field("finalStatus", "Final condition")}
              {area("diagnosis", "Final diagnosis")}
              {area("summary", "Discharge summary")}
              {area("advice", "Advice")}
              {area("followUp", "Follow-up")}
            </>
          )}
        </>
      );
      break;
    case "cancel":
      fields = (
        <p className="wide">
          Cancel this appointment and release its time slot?
        </p>
      );
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (blocked || busy) return;
    if (
      [
        "discharges",
        "payments",
        "consultations",
        "billing",
        "admissions",
      ].includes(kind) &&
      !confirm
    ) {
      setConfirm(true);
      return;
    }
    const data = new FormData(e.currentTarget);
    const raw: Record<string, unknown> = Object.fromEntries(data);
    const at = (s: unknown) => s + ":00+05:30";
    const path = kind + (id ? "/" + id : "");
    if (kind === "cancel")
      return save("appointments/" + id, { status: "CANCELLED" }, true, () =>
        open("visit", id),
      );
    if (kind === "doctors") raw.active = raw.active === "true";
    if (kind === "appointments")
      raw.scheduledAt = at(raw.date + "T" + raw.time);
    if (isStay) raw.admissionAt = at(raw.admissionAt);
    if (kind === "consultations")
      return save(
        kind,
        {
          ...raw,
          appointmentId: ref,
          prescription: lines.map((i) =>
            Object.fromEntries(
              [
                "medicine",
                "dosage",
                "frequency",
                "duration",
                "instructions",
              ].map((k) => [k, raw[k + i]]),
            ),
          ),
        },
        false,
        () => open("visit", ref),
      );
    if (isBill)
      return save(
        "bills",
        { ...raw, admissionId: ref || null, items: lineItems(data) },
        false,
        (r) => open("invoice", r.id),
      );
    if (kind === "payments") {
      request.current ||= crypto.randomUUID();
      return save(
        "bills/" + ref + "/payments",
        { ...raw, requestId: request.current },
        false,
        () => open("invoice", ref),
      );
    }
    if (kind === "discharges")
      return save(
        kind,
        { ...raw, admissionId: ref, dischargeAt: at(raw.dischargeAt) },
        false,
        (r) => open("summary", r.id),
      );
    const next = (
      {
        patients: "profile",
        appointments: "visit",
        admissions: "stay",
      } as Record<string, string>
    )[kind];
    return save(path, raw, !!id, next ? (r) => open(next, r.id) : undefined);
  }
  return (
    <form
      className="fields"
      onSubmit={submit}
      ref={(node) => {
        if (node && isBill) calculate(node);
      }}
      onChange={(e) => {
        setConfirm(false);
        calculate(e.currentTarget);
      }}
    >
      {fields}
      <footer className="wide actions">
        <button type="button" disabled={busy} onClick={close}>
          {kind === "cancel" ? "Keep appointment" : "Close"}
        </button>
        {!blocked && (
          <button
            className="primary"
            disabled={busy || (kind === "payments" && !amount)}
          >
            {busy
              ? "Saving…"
              : confirm
                ? "Confirm " + actions[kind].toLowerCase()
                : id && kind !== "cancel"
                  ? "Save changes"
                  : actions[kind]}
          </button>
        )}
      </footer>
    </form>
  );
}
