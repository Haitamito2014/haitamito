import { addDays, moroccoDay } from "@/lib/dates";
import { db } from "./db";

export async function salesStats(days = 30) {
  const today = moroccoDay();
  const first = addDays(today, -(days - 1));
  const [all, recent, toCheck] = await Promise.all([
    db.order.aggregate({ where: { status: "PAID" }, _sum: { amount: true }, _count: true }),
    // Marge d'un jour, puis regroupement par jour marocain.
    db.order.findMany({
      where: { status: "PAID", paidAt: { gte: new Date(`${addDays(first, -1)}T00:00:00Z`) } }, select: { paidAt: true, amount: true },
    }),
    db.order.count({ where: { status: "PAYMENT_DECLARED" } }),
  ]);
  const byDay = Array.from({ length: days }, (_, i) => ({ day: addDays(first, i), count: 0, amount: 0 }));
  const index = new Map(byDay.map((d) => [d.day, d]));
  for (const o of recent) {
    const d = index.get(moroccoDay(o.paidAt!));
    if (d) { d.count++; d.amount += o.amount; }
  }
  return {
    byDay, toCheck, totalCount: all._count, totalAmount: all._sum.amount ?? 0,
    periodCount: byDay.reduce((n, d) => n + d.count, 0), periodAmount: byDay.reduce((n, d) => n + d.amount, 0),
  };
}
