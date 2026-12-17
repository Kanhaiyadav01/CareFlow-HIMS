import { type DialogState, lookup, useModel, locationOf } from "./model";
import {
  day,
  date,
  time,
  money,
  balance,
  paid,
  label,
  transitions,
  blocked,
} from "@/lib/format";
import { Status, History } from "./Records";
export function Facts({
  values,
}: {
  values: Record<string, string | number | undefined | null>;
}) {
  return (
    <dl>
      {Object.entries(values).map(([k, v]) => (
        <section key={k}>
          <dt>{k}</dt>
          <dd>{v || "—"}</dd>
        </section>
      ))}
    </dl>
  );
}
export function Detail({ modal: { kind, id } }: { modal: DialogState }) {
  const { d, clinical, open, admin, busy, save } = useModel();
  const admission = (ref: string) => lookup(d.admissions, ref);
  const name = (ref: string) => lookup(d.patients, ref).fullName;
  const doc = (ref: string) => lookup(d.doctors, ref).name;
  const person = (ref: string) => (
    <button className="link" onClick={() => open("profile", ref)}>
      {name(ref)}
    </button>
  );
  const print = <button onClick={() => window.print()}>Print</button>;
  const direct = (patientId: string) => (
    <section className="actions">
      <button onClick={() => open("appointments", undefined, patientId)}>
        Book appointment
      </button>
      <button onClick={() => open("admissions", undefined, patientId)}>
        Admit patient
      </button>
    </section>
  );
  if (kind === "profile") {
    const p = lookup(d.patients, id);
    return (
      <>
        <header className="between">
          <h2>
            {p.fullName}
            <small>{p.uhid}</small>
          </h2>
          {!clinical && (
            <button onClick={() => open("patients", p.id)}>Edit patient</button>
          )}
        </header>
        <Facts
          values={{
            "Date of birth": p.dateOfBirth.slice(0, 10),
            Gender: p.gender,
            Phone: p.phone,
            Address: p.address,
            "Emergency contact": p.emergencyContactName,
            "Emergency phone": p.emergencyContactPhone,
          }}
        />
        {!clinical && direct(p.id)}
        <History id={p.id} />
      </>
    );
  }
  if (kind === "visit") {
    const a = lookup(d.appointments, id),
      note = d.consultations.find((c) => c.appointmentId === a.id);
    return (
      <>
        <header className="between">
          {person(a.patientId)}
          <Status value={a.status} />
        </header>
        <Facts
          values={{
            Doctor: doc(a.doctorId),
            Appointment: date(a.scheduledAt) + " " + time(a.scheduledAt),
            Reason: a.reason,
          }}
        />
        <section className="actions">
          {!clinical &&
            transitions[a.status]?.map((status) => (
              <button
                key={status}
                disabled={busy}
                onClick={() =>
                  status === "CANCELLED"
                    ? open("cancel", a.id)
                    : save("appointments/" + a.id, { status }, true, () =>
                        open("visit", a.id),
                      )
                }
              >
                {status === "CANCELLED"
                  ? "Cancel appointment"
                  : status === "CONFIRMED"
                    ? "Confirm appointment"
                    : "Check in"}
              </button>
            ))}
          {note && (
            <button onClick={() => open("note", note.id)}>
              View consultation
            </button>
          )}
          {(admin || clinical) && transitions[a.status] && (
            <button
              className="primary"
              onClick={() =>
                open("consultations", undefined, a.patientId, a.id)
              }
            >
              Start consultation
            </button>
          )}
        </section>
        {note && !clinical && direct(a.patientId)}
      </>
    );
  }
  if (kind === "note") {
    const c = lookup(d.consultations, id);
    return (
      <>
        {person(c.patientId)}
        <Facts
          values={{
            Doctor: doc(c.doctorId),
            Symptoms: c.symptoms,
            Diagnosis: c.diagnosis,
            Notes: c.notes,
            Advice: c.advice,
          }}
        />
        <h3>Prescription</h3>
        {(c.prescription as Record<string, string>[]).map((item, i) => (
          <Facts key={i} values={item} />
        ))}
        {!clinical && direct(c.patientId)}
      </>
    );
  }
  if (kind === "stay") {
    const a = admission(id!),
      bills = d.bills.filter((b) => b.admissionId === id),
      due = bills.reduce((s, b) => s + balance(b), 0);
    return (
      <>
        <header className="between">
          {person(a.patientId)}
          <Status value={a.status} />
        </header>
        <Facts
          values={{
            "Ward / room / bed": locationOf(d, a.bedId),
            Doctor: doc(a.doctorId),
            Admitted: date(a.admissionAt) + " " + time(a.admissionAt),
            Reason: a.reason,
            "Bed status":
              a.status === "ACTIVE"
                ? label(lookup(d.beds, a.bedId).status)
                : "Released",
            Outstanding: money(due),
          }}
        />
        <h3>Admission bills</h3>
        {bills.map((b) => (
          <button
            className="between"
            key={b.id}
            onClick={() => open("invoice", b.id)}
          >
            {b.billNumber} • {money(b.grandTotal)}
            <Status value={b.paymentStatus} />
          </button>
        ))}
        {a.status === "ACTIVE" ? (
          <section className="actions">
            <button
              onClick={() => open("billing", undefined, a.patientId, a.id)}
            >
              Create bill
            </button>
            <button
              className="primary"
              onClick={() => open("discharges", undefined, a.patientId, a.id)}
            >
              Initiate discharge
            </button>
          </section>
        ) : (
          <button
            onClick={() =>
              open(
                "summary",
                d.discharges.find((s) => s.admissionId === id)?.id,
              )
            }
          >
            Discharge summary
          </button>
        )}
      </>
    );
  }
  if (kind === "invoice") {
    const b = lookup(d.bills, id);
    return (
      <>
        <header className="between">
          <h2>{b.billNumber}</h2>
          <Status value={b.paymentStatus} />
        </header>
        <Facts
          values={{
            Patient: name(b.patientId),
            UHID: lookup(d.patients, b.patientId).uhid,
            Issued: date(b.createdAt),
            Admission: b.admissionId
              ? locationOf(d, admission(b.admissionId).bedId)
              : "Outpatient",
          }}
        />
        <section className="scroll">
          <table>
            <thead>
              <tr>
                <th>Charge</th>
                <th>Qty</th>
                <th>Rate</th>
                <th>Amount</th>
              </tr>
            </thead>
            <tbody>
              {b.items.map((i) => (
                <tr key={i.id}>
                  <td>
                    {i.description}
                    <small>{label(i.category)}</small>
                  </td>
                  <td>{i.quantity}</td>
                  <td>{money(i.unitPrice)}</td>
                  <td>{money(i.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <Facts
          values={{
            Subtotal: money(b.subtotal),
            Discount: money(b.discount),
            Tax: money(b.tax),
            "Grand total": money(b.grandTotal),
            Paid: money(paid(b)),
            Outstanding: money(balance(b)),
          }}
        />
        <h3>Payment history</h3>
        {!b.payments.length && <small>No payments yet</small>}
        {b.payments.map((p) => (
          <p key={p.id}>
            {date(p.paidAt)} • {label(p.mode)} {p.reference} • {money(p.amount)}
          </p>
        ))}
        <section className="actions">
          {print}
          {b.admissionId && (
            <button onClick={() => open("stay", b.admissionId!)}>
              View admission
            </button>
          )}
          {balance(b) > 0 && (
            <button
              className="primary"
              onClick={() => open("payments", undefined, b.patientId, b.id)}
            >
              Record payment
            </button>
          )}
          {b.admissionId && admission(b.admissionId).status === "ACTIVE" && (
            <button
              onClick={() =>
                open("discharges", undefined, b.patientId, b.admissionId!)
              }
            >
              Initiate discharge
            </button>
          )}
        </section>
      </>
    );
  }
  const s = lookup(d.discharges, id),
    a = admission(s.admissionId);
  return (
    <>
      <h2>{name(a.patientId)}</h2>
      <Status value={a.status} />
      <Facts
        values={{
          UHID: lookup(d.patients, a.patientId).uhid,
          Doctor: doc(a.doctorId),
          Admitted: day(a.admissionAt),
          Discharged: date(s.dischargeAt) + " " + time(s.dischargeAt),
          Diagnosis: s.diagnosis,
          Summary: s.summary,
          Advice: s.advice,
          "Follow-up": s.followUp,
          Condition: s.finalStatus,
          "Bed released": locationOf(d, a.bedId),
        }}
      />
      <section className="actions">
        {print}
        <button onClick={() => open("profile", a.patientId)}>
          Patient profile
        </button>
      </section>
    </>
  );
}
export function Clearance({ id }: { id: string }) {
  const { d, open } = useModel();
  const bills = d.bills.filter((b) => b.admissionId === id);
  const due = bills.reduce((s, b) => s + balance(b), 0);
  const a = lookup(d.admissions, id);
  return (
    <>
      <Facts
        values={{
          Patient: lookup(d.patients, a.patientId).fullName,
          Bed: locationOf(d, a.bedId),
          "Final charges": money(bills.reduce((s, b) => s + b.grandTotal, 0)),
          Outstanding: money(due),
        }}
      />
      {due > 0 && (
        <p role="alert" className="error">
          {blocked}
        </p>
      )}
      {!bills.length && (
        <>
          <p>Create a final bill before discharge.</p>
          <button
            type="button"
            onClick={() => open("billing", undefined, a.patientId, id)}
          >
            Create bill
          </button>
        </>
      )}
      {bills.map((b) => (
        <button type="button" key={b.id} onClick={() => open("invoice", b.id)}>
          View bill {b.billNumber} • {money(b.grandTotal)}{" "}
          <Status value={b.paymentStatus} />
        </button>
      ))}
    </>
  );
}
