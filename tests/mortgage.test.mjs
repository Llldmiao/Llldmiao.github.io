// Run with node --experimental-strip-types --test tests/mortgage.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { calculate } from "../src/lib/mortgage.ts";
import { initial, readForm } from "../src/components/mortgage/model.ts";
import { csv } from "../src/components/mortgage/ledger.ts";

function simulate(patch) {
  const { terms, errors } = readForm({ ...initial, ...patch });
  assert.deepEqual(errors, {});
  return calculate(terms);
}

// Reference examples from https://fin.paas.cmbchina.com/fininfo/calloanper
test("30 years at 3% matches both repayment schedules to the fen", () => {
  const equal = simulate();
  assert.deepEqual(equal.rows[0], {
    month: 1, payment: 421604, interest: 250000, principal: 171604, balance: 99828396
  });
  assert.equal(equal.rows.at(-1).payment, 421640);
  assert.equal(equal.interest, 51777476);
  const principal = simulate({ method: "principal" });
  assert.equal(principal.rows[0].payment, 527778);
  assert.equal(principal.rows.at(-1).payment, 278392);
  assert.equal(principal.interest, 45124966);
  assert.equal(simulate({ rate: "3.5" }).payment, 161656007);
});

test("CSV includes all periods, exact totals, rates and dates independent of pagination", () => {
  const plan = simulate({ discounted: true });
  const monthly = csv(plan, false).split("\r\n");
  assert.equal(monthly.length, 362);
  assert.ok(monthly[0].startsWith("\uFEFF期数,还款金额（元）"));
  assert.ok(monthly[12].endsWith(",2.7%"));
  assert.ok(monthly[13].endsWith(",3%"));
  assert.ok(monthly[360].endsWith(",0.00,3%"));
  assert.equal(csv(simulate(), true).split("\r\n").at(-1), "合计,1517774.76,1000000.00,517774.76,0.00");
  const bullet = simulate({ method: "bullet", date: "2026-09-30", months: "4", interval: "quarterly" });
  assert.match(csv(bullet, false), /2027-01-30,1002500.00,1000000.00,2500.00,0.00/);
});

test("discount expires after the last discounted month and recalculates the instalment", () => {
  assert.equal(simulate({ discounted: true, percent: "100" }).payment, simulate().payment);
  const plan = simulate({ discounted: true, duration: "3", months: "12" });
  assert.equal(plan.rows[2].payment, 8455710);
  assert.equal(plan.rows[3].payment, 8466228);
  assert.equal(plan.interest, 1563187);
  const principal = simulate({ method: "principal", discounted: true, duration: "1", months: "2" });
  assert.equal(principal.rows[0].interest, 225000);
  assert.equal(principal.rows[1].interest, 125000);
});

test("short terms and a fully discounted rate have no hidden interest", () => {
  const free = simulate({ months: "3", discounted: true, duration: "3", percent: "0" });
  assert.deepEqual(free.rows.map(row => row.payment), [33333333, 33333333, 33333334]);
  assert.equal(free.interest, 0);
  assert.equal(simulate({ months: "1" }).payment, 100250000);
});

test("bullet payment includes the partial quarter, and dates stay anchored across leap days", () => {
  const terms = { method: "bullet", months: "10", date: "2027-01-01" };
  const quarter = simulate({ ...terms, interval: "quarterly" });
  assert.deepEqual(quarter.rows.map(row => row.interest), [750000, 750000, 750000, 250000]);
  assert.equal(quarter.rows.at(-1).date, "2027-11-01");
  assert.equal(quarter.rows.at(-1).payment, 100250000);
  const monthly = simulate({ ...terms, date: "2028-01-31" });
  assert.equal(monthly.rows[0].date, "2028-02-29");
  assert.equal(monthly.rows[1].date, "2028-03-31");
  assert.equal(monthly.rows[8].principal, 0);
  const end = simulate({ ...terms, interval: "end" });
  assert.equal(end.rows.length, 1);
  assert.equal(end.payment, 102500000);
});

test("price and down payment feed into two separately rounded loan components", () => {
  const both = simulate({ kind: "both", byPrice: true, price: "200", down: "25" });
  const business = simulate({ amount: "90" });
  const fund = simulate({ kind: "fund", amount: "60" });
  assert.equal(both.principal, 150000000);
  both.rows.forEach((row, i) => {
    for (const key of ["payment", "balance", "interest", "principal"]) {
      assert.equal(row[key], business.rows[i][key] + fund.rows[i][key]);
    }
  });
});

test("monthly and yearly sums agree through zero interest, short years and rounding", () => {
  for (const method of ["principal", "equal", "bullet"]) {
    for (const months of ["1", "7", "13", "360"]) {
      for (const rate of ["0", "0.0001", "2.75", "4.1"]) {
        const plan = simulate({ method, months, date: "2027-08-31", rate, amount: "100.001234" });
        if (rate === "0") assert.equal(plan.interest, 0);
        for (const rows of [plan.rows, plan.years]) {
          let remaining = plan.principal;
          let total = 0;
          for (const row of rows) {
            assert.ok(row.principal >= 0 && row.interest >= 0);
            assert.equal(row.payment, row.principal + row.interest);
            total += row.payment;
            remaining -= row.principal;
            assert.equal(row.balance, remaining);
          }
          assert.equal(remaining, 0);
          assert.equal(total, plan.payment);
        }
      }
    }
  }
});

test("invalid values never produce a plan and hidden fields do not block it", () => {
  for (const patch of [
    { kind: "both", fund: "100" }, { byPrice: true, down: "100" }, { amount: "0" },
    { months: "361" }, { months: "0" }, { months: "1.5" }, { rate: "" }, { rate: "-1" },
    { rate: "1e3" }, { amount: "abc" }, { discounted: true, duration: "361" },
    { method: "bullet", date: "2026-02-29" }
  ]) assert.equal(readForm({ ...initial, ...patch }).terms, null);
  assert.deepEqual(simulate({ fund: "", duration: "", price: "" }), simulate());
});
