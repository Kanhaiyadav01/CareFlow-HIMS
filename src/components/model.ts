import { createContext, useContext } from "react";
import type { Actor } from "@/lib/auth";
import type { RecordsData } from "@/services/records";
export { titles } from "@/lib/navigation";
export const actions: Record<string, string> = {
  patients: "Register patient",
  appointments: "Book appointment",
  admissions: "Admit patient",
  doctors: "Add doctor",
  beds: "Add bed",
  rooms: "Add room",
  wards: "Add ward",
  billing: "Create bill",
  payments: "Record payment",
  consultations: "Complete consultation",
  discharges: "Complete discharge",
  cancel: "Cancel appointment",
};
export type Kind = keyof RecordsData;
export type DialogState = {
  kind: string;
  id?: string;
  patientId?: string;
  refId?: string;
};
export type Result = { id: string; patientId?: string; uhid?: string };
export type Model = {
  d: RecordsData;
  user: Actor;
  admin: boolean;
  clinical: boolean;
  go: (page: string, search?: string) => void;
  open: (kind: string, id?: string, patientId?: string, refId?: string) => void;
  save: (
    path: string,
    body: unknown,
    edit?: boolean,
    next?: (result: Result) => void,
  ) => Promise<void>;
  busy: boolean;
  close: () => void;
};
export const context = createContext<Model | null>(null);
export function useModel() {
  return useContext(context)!;
}
export function lookup<T extends { id: string }>(list: T[], id?: string) {
  return list.find((x) => x.id === id)!;
}
export function locationOf(d: RecordsData, id: string) {
  const b = lookup(d.beds, id),
    r = lookup(d.rooms, b.roomId);
  return (
    lookup(d.wards, r.wardId).name + " / " + r.roomNumber + " / " + b.bedNumber
  );
}
