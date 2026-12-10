// Firestore in normal use; a browser-only copy of it during a demo session.
import * as F from "firebase/firestore";
import { demoRole, seed } from "./demo";
const read = () => JSON.parse(localStorage.getItem("demo-db") || "null") || seed();
const write = (d: any) => localStorage.setItem("demo-db", JSON.stringify(d));
const uid = () => "d" + Math.random().toString(36).slice(2, 10);
const f = F as any;
export const collection: any = (db: any, c: string) => (demoRole() ? { c } : f.collection(db, c));
export const doc: any = (...a: any[]) => (!demoRole() ? f.doc(...a) : a[0]?.c ? { c: a[0].c, id: a[1] || uid() } : { c: a[1], id: a[2] || uid() });
export const where: any = (k: string, op: string, v: any) => (demoRole() ? { k, v } : f.where(k, op, v));
export const query: any = (ref: any, ...w: any[]) => (demoRole() ? { ...ref, w } : f.query(ref, ...w));
export const increment: any = (n: number) => (demoRole() ? { inc: n } : f.increment(n));
export const arrayUnion: any = (...v: any[]) => (demoRole() ? { union: v } : f.arrayUnion(...v));
function put(ref: any, data: any, merge: boolean) {
  const db = read(), t = (db[ref.c] ||= {}), out: any = merge ? { ...t[ref.id] } : {};
  for (const [k, v] of Object.entries<any>(data)) out[k] = v?.inc !== undefined ? (out[k] || 0) + v.inc : v?.union ? [...(out[k] || []), ...v.union] : v;
  t[ref.id] = out; write(db);
}
const snap = (id: string, d: any) => ({ id, exists: () => !!d, data: () => d });
export const getDocs: any = async (q: any) => !demoRole() ? f.getDocs(q) : { docs: Object.entries<any>(read()[q.c] || {}).filter(([, d]) => (q.w || []).every((w: any) => d[w.k] === w.v)).map(([id, d]) => snap(id, d)) };
export const getDoc: any = async (r: any) => (demoRole() ? snap(r.id, read()[r.c]?.[r.id]) : f.getDoc(r));
export const setDoc: any = async (r: any, d: any, o?: any) => (demoRole() ? put(r, d, !!o?.merge) : o ? f.setDoc(r, d, o) : f.setDoc(r, d));
export const updateDoc: any = async (r: any, d: any) => (demoRole() ? put(r, d, true) : f.updateDoc(r, d));
export const addDoc: any = async (c: any, d: any) => { if (!demoRole()) return f.addDoc(c, d); const r = { c: c.c, id: uid() }; put(r, d, false); return r; };
export const deleteDoc: any = async (r: any) => { if (!demoRole()) return f.deleteDoc(r); const db = read(); delete db[r.c]?.[r.id]; write(db); };
export const writeBatch: any = (db: any) => {
  if (!demoRole()) return f.writeBatch(db);
  const ops: (() => Promise<any>)[] = [];
  return { set: (r: any, d: any, o?: any) => ops.push(() => setDoc(r, d, o)), update: (r: any, d: any) => ops.push(() => updateDoc(r, d)), delete: (r: any) => ops.push(() => deleteDoc(r)), commit: async () => { for (const op of ops) await op(); } };
};
