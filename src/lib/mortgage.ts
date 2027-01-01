// All money is in integer fen. Rates and discounts are percentages, e.g. 3 and 90.
export type Loan = { amount: number; rate: number };
export type Terms = {
  loans: Loan[];
  months: number;
} & (
  | { method: "equal" | "principal"; discount?: { months: number; percent: number } }
  | { method: "bullet"; date: string; interval: 1 | 3 | "end" }
);

export interface Payment {
  month: number;
  principal: number;
  interest: number;
  payment: number;
  balance: number;
  date?: string;
  rates?: number[];
}

export interface Plan {
  rows: Payment[];
  years: Payment[];
  principal: number;
  interest: number;
  payment: number;
}

function round(value: number) {
  return Math.round(value + Number.EPSILON * value);
}

function instalment(balance: number, monthly: number, months: number) {
  // Stable even for a rate close to zero.
  if (!monthly) return round(balance / months);
  return round(balance * monthly / -Math.expm1(-months * Math.log1p(monthly)));
}

// Anchor every due date to the original day, including after a short February.
function dueDate(start: string, offset: number) {
  const [year, month, day] = start.split("-").map(Number);
  const end = new Date(Date.UTC(year, month + offset, 0));
  end.setUTCDate(Math.min(day, end.getUTCDate()));
  return end.toISOString().slice(0, 10);
}

function schedule(terms: Terms, principal: number): Payment[] {
  const { months, loans } = terms;
  const rows: Payment[] = [];
  if (terms.method === "bullet") {
    const step = terms.interval === "end" ? months : terms.interval;
    for (let from = 0; from < months; from += step) {
      const month = Math.min(from + step, months);
      const interest = loans.reduce((sum, loan) =>
        sum + round(loan.amount * loan.rate * (month - from) / 1200), 0);
      const repaid = month === months ? principal : 0;
      rows.push({
        month, date: dueDate(terms.date, month), interest, principal: repaid,
        payment: repaid + interest, balance: principal - repaid
      });
    }
    return rows;
  }

  const { discount } = terms;
  // Calculate and round each loan independently before summing the payments.
  const parts = loans.map(({ amount, rate }) => ({
    balance: amount, rate, fixed: round(amount / months), payment: 0
  }));
  for (let month = 1; month <= months; month++) {
    const factor = discount && month <= discount.months ? discount.percent / 100 : 1;
    const row: Payment = { month, principal: 0, interest: 0, payment: 0, balance: 0 };
    if (discount) row.rates = parts.map(part => part.rate * factor);
    for (const part of parts) {
      const monthly = part.rate * factor / 1200;
      if (month === 1 || (discount && discount.percent !== 100 && month === discount.months + 1)) {
        part.payment = instalment(part.balance, monthly, months - month + 1);
      }
      const interest = round(part.balance * monthly);
      const due = terms.method === "equal" ? part.payment - interest : part.fixed;
      // Clear rounding differences on the last payment, never overpay principal.
      const repaid = month === months ? part.balance : Math.min(part.balance, Math.max(0, due));
      part.balance -= repaid;
      row.principal += repaid;
      row.interest += interest;
      row.balance += part.balance;
    }
    row.payment = row.principal + row.interest;
    rows.push(row);
  }
  return rows;
}

export function calculate(terms: Terms): Plan {
  const principal = terms.loans.reduce((sum, loan) => sum + loan.amount, 0);
  const rows = schedule(terms, principal);
  const years: Payment[] = [];
  let interest = 0;
  for (const row of rows) {
    interest += row.interest;
    const year = Math.ceil(row.month / 12);
    if (years.at(-1)?.month !== year) {
      years.push({ month: year, payment: 0, principal: 0, interest: 0, balance: 0 });
    }
    const bucket = years[years.length - 1];
    bucket.payment += row.payment;
    bucket.principal += row.principal;
    bucket.interest += row.interest;
    bucket.balance = row.balance;
  }
  return { rows, years, principal, interest, payment: principal + interest };
}
