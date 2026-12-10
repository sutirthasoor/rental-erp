"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { deleteDoc, doc, getDoc, updateDoc, arrayUnion, increment } from "@/lib/fs";
import { db } from "@/lib/firebase";
import { useAuth } from "@/context/auth-context";
import { Link, useRouter } from "@/i18n/navigation";
import { inr, isSA, load } from "@/lib/data";
import { Card, Empty, Pill, Table, Td, btn, btn2, inp } from "./kit";

const TITLE: any = { vehicles: "Vehicles", bookings: "Bookings", customers: "Customers", companies: "Companies", maintenance: "Services", ledger: "Ledger" };
const HIDE = ["id", "companyId", "vehicleCompanyId", "vehicleId", "customerId", "payments", "createdAt"];
const OWNER_ONLY = ["odometer", "pucExpiry", "insuranceExpiry", "chassisNo", "engineNo", "permitExpiry", "taxExpiry", "notes"];
const MONEY = ["rate", "amount", "total", "paid", "cost", "tax", "discount", "deposit", "commission"];
// related lists shown under each record: [collection, field that points back]
const RELATED: any = { vehicles: [["bookings", "vehicleId"], ["maintenance", "vehicleId"]], customers: [["bookings", "customerId"]], companies: [["vehicles", "companyId"], ["bookings", "vehicleCompanyId"], ["customers", "companyId"]] };
const nameOf = (c: string, r: any) => (c === "vehicles" ? `${r.make} ${r.model} (${r.plate})` : c === "bookings" ? `${r.invoiceNo || "Booking"} · ${r.customer}` : c === "maintenance" ? `${r.type} · ${r.vehicle}` : c === "ledger" ? `${r.category} · ${r.date}` : r.name);
const label = (k: string) => k.replace(/([A-Z])/g, " $1").replace(/^./, (x) => x.toUpperCase());

export default function Record({ col }: { col: string }) {
  const { id } = useParams<{ id: string }>(), { profile } = useAuth(), router = useRouter(), sa = isSA(profile), cid = profile?.companyId;
  const [r, setR] = useState<any>(undefined), [rel, setRel] = useState<[string, any[]][]>([]), [pay, setPay] = useState(""), [err, setErr] = useState("");
  const mine = (x: any) => sa || x.companyId === cid || x.vehicleCompanyId === cid;
  const refresh = async () => {
    try {
      const s = await getDoc(doc(db, col, id)), x = s.exists() ? { id, ...s.data() } : null;
      // other companies' vehicles stay visible (network booking); everything else is private
      setR(x && (col === "vehicles" || mine(x) || (col === "companies" && id === cid)) ? x : null);
      if (x) setRel(await Promise.all((RELATED[col] || []).map(async ([c, k]: string[]) => [c, (await load(c, sa ? id : cid, sa ? k : c === "bookings" ? "vehicleCompanyId" : "companyId").catch(() => [])).filter((y) => y[k] === id)] as [string, any[]])));
    } catch (e: any) { setErr(e.message); setR(null); }
  };
  useEffect(() => { if (profile) refresh(); }, [id, profile]); // eslint-disable-line
  if (r === undefined) return <p className="text-gray-500">Loading…</p>;
  if (!r) return <Card title="Record not found" desc={err || "It was deleted or belongs to another company."}><Link className={btn} href="/">Back to overview</Link></Card>;

  const list = col === "companies" ? "/companies" : col === "vehicles" && sa ? "/fleet" : "/" + col;
  const own = sa || r.companyId === cid, balance = Math.max(0, (r.total ?? 0) - (r.paid || 0));
  const act = async (d: any) => { try { await updateDoc(doc(db, col, id), d); await refresh(); } catch (e: any) { setErr(e.message); } };
  const remove = async () => { if (!window.confirm("Delete this record?")) return; try { await deleteDoc(doc(db, col, id)); router.push(list); } catch (e: any) { setErr(e.message); } };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold text-gray-800 dark:text-white/90">{nameOf(col, r)}</h1>
        <nav className="text-sm text-gray-500"><Link href="/">Home</Link> / <Link href={list}>{TITLE[col]}</Link> / Details</nav>
      </div>
      {err && <p role="alert" className="text-sm text-error-500">{err}</p>}
      <Card title="Details" action={<div className="flex gap-2">
        {col === "bookings" && <Link className={btn2} href={`/invoice/${id}`}>Invoice</Link>}
        {own && col !== "companies" && col !== "bookings" && <button className={btn2} onClick={remove}>Delete</button>}
      </div>}>
        <dl className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
          {Object.entries<any>(r).filter(([k, v]) => !HIDE.includes(k) && v !== "" && typeof v !== "object" && (own || !OWNER_ONLY.includes(k))).map(([k, v]) => (
            <div key={k}><dt className="text-gray-500">{label(k)}</dt><dd className="font-medium text-gray-800 dark:text-white/90">{k === "status" ? <Pill s={v} /> : MONEY.includes(k) ? inr(v) : String(v)}</dd></div>))}
        </dl>
        <div className="mt-4 flex gap-4 text-sm text-brand-500">
          {r.vehicleId && <Link href={`/vehicles/${r.vehicleId}`}>View vehicle</Link>}
          {r.customerId && <Link href={`/customers/${r.customerId}`}>View customer</Link>}
        </div>
      </Card>
      {col === "bookings" && own && r.status !== "Cancelled" && (
        <Card title="Manage booking" desc={`Balance due ${inr(balance)}`}>
          <div className="flex flex-wrap gap-2">
            {r.status === "Confirmed" && <button className={btn} onClick={() => act({ status: "Active" })}>Hand over vehicle</button>}
            {r.status === "Active" && <button className={btn} onClick={() => act({ status: "Completed" })}>Mark returned</button>}
            {r.status === "Confirmed" && <button className={btn2 + " !h-10"} onClick={() => act({ status: "Cancelled" })}>Cancel booking</button>}
            {balance > 0 && <>
              <input className={inp + " !h-10 !w-40"} type="number" aria-label="Payment amount" placeholder="Amount" value={pay} onChange={(e) => setPay(e.target.value)} />
              <button className={btn} disabled={!(+pay > 0 && +pay <= balance)} onClick={() => { act({ paid: increment(+pay), payments: arrayUnion({ amount: +pay, mode: "Cash", at: Date.now() }) }); setPay(""); }}>Record cash payment</button>
            </>}
          </div>
        </Card>)}
      {rel.map(([c, rows]) => (
        <Card key={c} title={TITLE[c]}>
          {!rows.length ? <Empty t={`No ${TITLE[c].toLowerCase()} yet.`} /> : <Table head={["Record", "Status", "Amount"]}>
            {rows.map((x) => <tr key={x.id}><Td><Link className="text-brand-500" href={`/${c}/${x.id}`}>{nameOf(c, x)}</Link></Td><Td>{x.status || x.date || "—"}</Td><Td>{x.total || x.cost || x.rate ? inr(x.total || x.cost || x.rate) : "—"}</Td></tr>)}
          </Table>}
        </Card>))}
    </div>
  );
}
