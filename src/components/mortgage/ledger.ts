import type { Payment, Plan } from "@/lib/mortgage";
import { rateText } from "./model.ts";

export function ledger(plan: Plan, yearly: boolean) {
  const rows = yearly ? plan.years : plan.rows;
  const dates = !!rows[0].date;
  const rates = !!rows[0].rates;
  const labels = [dates ? "扣款日期" : "期数", "还款金额", "偿还本金", "支付利息", "剩余本金"];
  if (rates) labels.push(rows[0].rates!.length === 1 ? "年利率" : "年利率（商贷 / 公积金）");
  const period = (row: Payment) => row.date ?? `第${row.month}${yearly ? "年" : "期"}`;
  const amounts = (row: Payment | Plan) => [row.payment, row.principal, row.interest, "balance" in row ? row.balance : 0];
  const rate = (row: Payment) => row.rates?.map(rateText).join(" / ") ?? "";
  return { rows, labels, period, amounts, rate, rates };
}

export function csv(plan: Plan, yearly: boolean) {
  const { rows, labels, period, amounts, rate, rates } = ledger(plan, yearly);
  const values = (row: Payment | Plan) => amounts(row).map(fen => (fen / 100).toFixed(2));
  const data = [
    labels.map((label, i) => i >= 1 && i <= 4 ? label + "（元）" : label),
    ...rows.map(row => [period(row), ...values(row), ...(rates ? [rate(row)] : [])]),
    ["合计", ...values(plan), ...(rates ? [""] : [])]
  ];
  return "\uFEFF" + data.map(row => row.join(",")).join("\r\n");
}
