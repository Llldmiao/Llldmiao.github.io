import type { Loan, Terms } from "@/lib/mortgage";

export const kinds = { business: "商业贷款", fund: "公积金贷款", both: "组合贷款" };
export const methods = { equal: "等额本息", principal: "等额本金", bullet: "到期还本" };
export const intervals = { monthly: "按月还息", quarterly: "按季还息", end: "到期还息" };
export const WAN = 1_000_000; // fen
export const MAX_WAN = 100000;

export interface FormState {
  kind: keyof typeof kinds;
  method: keyof typeof methods;
  interval: keyof typeof intervals;
  byPrice: boolean;
  price: string;
  down: string;
  amount: string;
  fund: string;
  months: string;
  rate: string;
  fundRate: string;
  discounted: boolean;
  duration: string;
  percent: string;
  date: string;
}

export const initial: FormState = {
  kind: "business", method: "equal", interval: "monthly",
  amount: "100", byPrice: false, price: "125", down: "20", fund: "60",
  months: "360", rate: "3.00", fundRate: "2.60",
  discounted: false, duration: "12", percent: "90", date: ""
};

export type Errors = Partial<Record<keyof FormState, string>>;
export type Update = (patch: Partial<FormState>) => void;

export function today() {
  const now = new Date();
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()]
    .map(n => String(n).padStart(2, "0")).join("-");
}

export function readForm(form: FormState) {
  const errors: Errors = {};
  function field(key: keyof FormState, min: number, max: number, places: number, message: string) {
    const raw = String(form[key]).trim();
    const number = Number(raw);
    const digits = raw.split(".")[1]?.length ?? 0;
    if (!/^(?:\d+\.?\d*|\.\d+)$/.test(raw) || number < min || number > max) {
      errors[key] = message;
    } else if (digits > places || (!places && raw.includes("."))) {
      errors[key] = places ? `最多保留 ${places} 位小数` : "请输入整数";
    }
    return errors[key] ? 0 : number;
  }
  const money = (key: "price" | "amount" | "fund") =>
    Math.round(field(key, 1 / WAN, MAX_WAN, 6, "请输入大于 0 且不超过 10 万的数值（万元）") * WAN);
  const rate = (key: "rate" | "fundRate") => field(key, 0, 100, 4, "请输入 0 至 100 的年利率");
  const price = form.byPrice ? money("price") : 0;
  const down = form.byPrice ? field("down", 0, 99.99, 2, "首付比例应在 0% 至 99.99% 之间") : 0;
  const deposit = Math.round(price * Math.round(down * 100) / 10000);
  const amount = form.byPrice ? price - deposit : money("amount");
  if (price && !amount) errors.down = "首付后贷款金额不足 0.01 元";
  const fund = form.kind === "both" ? money("fund") : form.kind === "fund" ? amount : 0;
  if (form.kind === "both" && amount && fund >= amount) errors.fund = "公积金部分应小于贷款总额";
  const loans: Loan[] = [];
  if (form.kind !== "fund") loans.push({ amount: amount - fund, rate: rate("rate") });
  if (form.kind !== "business") loans.push({ amount: fund, rate: rate("fundRate") });
  const months = field("months", 1, 360, 0, "期限为 1 至 360 个月");
  let terms: Terms;
  if (form.method === "bullet") {
    if (!/^\d{4}-\d\d-\d\d$/.test(form.date) || form.date < "1000-01-01" || form.date > "9969-12-31"
        || !Number.isFinite(Date.parse(form.date)) || new Date(form.date).toISOString().slice(0, 10) !== form.date) {
      errors.date = "请选择有效的放款日期";
    }
    const interval = { monthly: 1, quarterly: 3, end: "end" } as const;
    terms = { loans, months, method: "bullet", date: form.date, interval: interval[form.interval] };
  } else {
    terms = { loans, months, method: form.method };
    if (form.discounted) {
      terms.discount = {
        months: field("duration", 1, months || 360, 0, "请输入 1 至贷款总期数之间的整数"),
        percent: field("percent", 0, 100, 2, "折扣比例应在 0% 至 100% 之间")
      };
    }
  }
  return { errors, amount, deposit, fund, terms: Object.keys(errors).length ? null : terms };
}

export type Input = ReturnType<typeof readForm>;

const currency = new Intl.NumberFormat("zh-CN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const yuan = (fen: number) => currency.format(fen / 100);
export const wan = (fen: number) => String(fen / WAN);
export const money = (fen: number) => Math.abs(fen) >= WAN
  ? currency.format(fen / WAN) + " 万元"
  : yuan(fen) + " 元";
export const rateText = (rate: number) => Number(rate.toFixed(8)) + "%";
