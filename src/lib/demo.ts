const day = (n: number) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
export type Role = "superadmin" | "admin";
export const demoRole = () => (typeof window === "undefined" ? null : (sessionStorage.getItem("demo-role") as Role | null));
export const startDemo = (r: Role) => { localStorage.removeItem("demo-db"); sessionStorage.setItem("demo-role", r); window.location.assign("/"); };
export const endDemo = () => { sessionStorage.removeItem("demo-role"); localStorage.removeItem("demo-db"); };
export function seed() {
  const db: any = { companies: {}, vehicles: {}, customers: {}, bookings: {}, maintenance: {}, ledger: {}, financials: {}, users: {} };
  const now = Date.now();
  const put = (c: string, id: string, d: any) => (db[c][id] = { createdAt: now, ...d });
  ["Utkal Wheels", "Kalinga Rentals"].forEach((name, i) => put("companies", "co" + (i + 1), { name, status: "Active", commissionPct: 10, city: i ? "Cuttack" : "Bhubaneswar", phone: "900000000" + i }));
  [["Swift", "Hatchback", 1500], ["Dzire", "Sedan", 1800], ["City", "Sedan", 2400], ["Creta", "SUV", 3000], ["Ertiga", "MUV", 2800], ["Thar", "SUV", 3500]].forEach(([model, category, rate], i) =>
    put("vehicles", "v" + i, { companyId: i < 4 ? "co1" : "co2", plate: `OD02AB${1001 + i}`, make: i === 2 ? "Honda" : i === 3 ? "Hyundai" : i === 5 ? "Mahindra" : "Maruti", model, category, rate, year: 2024, fuel: "Petrol", seats: i === 4 ? 7 : 5, status: "Available", insuranceExpiry: day(200 - i * 30), pucExpiry: day(120) }));
  ["Amit Das", "Priya Sahu", "Rakesh Nayak", "Sneha Rao", "Vikram Jena"].forEach((name, i) => put("customers", "c" + i, { companyId: i < 4 ? "co1" : "co2", name, phone: "98765432" + (10 + i), status: "Active" }));
  [[0, 0, -40, 3, "Completed"], [1, 1, -20, 2, "Completed"], [2, 2, -1, 4, "Active"], [3, 3, 3, 2, "Confirmed"], [4, 4, -10, 5, "Completed"], [0, 1, 8, 2, "Confirmed"]].forEach(([v, c, from, n, status]: any, i) => {
    const veh = db.vehicles["v" + v], cu = db.customers["c" + c], total = veh.rate * n, paid = status === "Completed" ? total : veh.rate;
    put("bookings", "b" + i, { companyId: veh.companyId, vehicleCompanyId: veh.companyId, type: "own", vehicleId: "v" + v, vehicle: veh.plate, customerId: "c" + c, customer: cu.name, customerPhone: cu.phone, start: day(from), end: day(from + n - 1), days: n, rate: veh.rate, amount: total, total, paid, payments: [{ amount: paid, mode: "UPI", at: now }], status, invoiceNo: "INV-" + (1001 + i), createdAt: now + from * 864e5 });
  });
  put("bookings", "p0", { ...db.bookings.b5, companyId: "platform", type: "commission", commissionPct: 10, commission: 360, invoiceNo: "INV-2001" });
  [[0, "Service", -15, 3200], [2, "Tyres", -50, 14000], [4, "Repair", -5, 5400]].forEach(([v, type, d, cost]: any, i) => put("maintenance", "m" + i, { companyId: db.vehicles["v" + v].companyId, vehicleId: "v" + v, vehicle: db.vehicles["v" + v].plate, type, date: day(d), cost, nextDue: day(d + 90) }));
  [["Expense", "Salary", 40000], ["Expense", "Rent", 15000], ["Income", "Other", 5000]].forEach(([kind, category, amount], i) => put("ledger", "l" + i, { companyId: "co1", kind, category, amount, date: day(-i * 7) }));
  return db;
}
