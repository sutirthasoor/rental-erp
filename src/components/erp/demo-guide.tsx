"use client";
import { useEffect, useState } from "react";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { demoRole, endDemo, Role, startDemo } from "@/lib/demo";
import { btn, btn2 } from "./kit";

const FLOWS: Record<Role, [string, string][]> = {
  admin: [["/", "Start on the overview: revenue, dues and fleet status."], ["/vehicles/v3", "Open a car to see its bookings and services."], ["/customers/c3", "Open a customer and their rental history."], ["/bookings", "Create a booking for a free car, if you like."], ["/bookings/b3", "Hand over the car, record payment, then mark it returned."], ["/invoice/b3", "Check the invoice, then use your browser's Back button."], ["/maintenance/m0", "Review a service record."], ["/finance", "See how it all adds up in Finance."]],
  superadmin: [["/", "Start on the platform overview."], ["/companies/co1", "Open a company: cars, bookings and customers."], ["/fleet", "Browse every car in the network."], ["/vehicles/v4", "Open a car from a partner company."], ["/bookings", "Create a commission booking."], ["/finance", "Check platform finance."]],
};

export default function DemoGuide() {
  const [role, setRole] = useState<Role | null>(null), [i, setI] = useState(0);
  const router = useRouter(), path = usePathname();
  useEffect(() => { setRole(demoRole()); setI(+(sessionStorage.getItem("demo-step") || 0)); }, []);
  if (!role) return null;
  const steps = FLOWS[role], n = Math.min(i, steps.length - 1), [href, text] = steps[n];
  const go = (k: number) => { setI(k); sessionStorage.setItem("demo-step", String(k)); router.push(steps[k][0]); };
  return (
    <div className="mb-4 flex flex-wrap items-center gap-3 rounded-2xl border border-brand-300 bg-brand-50 p-4 text-sm text-gray-800 dark:bg-white/5 dark:text-white/90">
      <p className="min-w-60 flex-1"><strong>Demo step {n + 1} of {steps.length}.</strong> {text} {path !== href && <Link className="text-brand-500 underline" href={href}>Go there</Link>}</p>
      <button className={btn2} disabled={!n} onClick={() => go(n - 1)}>Back</button>
      {n < steps.length - 1 ? <button className={btn} onClick={() => go(n + 1)}>Next step</button> : <button className={btn} onClick={() => { sessionStorage.removeItem("demo-step"); startDemo(role); }}>Restart demo</button>}
      <button className={btn2} onClick={() => { endDemo(); sessionStorage.removeItem("demo-step"); window.location.assign("/signin"); }}>Exit demo</button>
    </div>
  );
}
