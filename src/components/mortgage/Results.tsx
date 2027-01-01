import { useState } from "react";
import { Paper } from "@/components/ui/paper";
import { calculate, type Plan, type Terms } from "@/lib/mortgage";
import { methods, money, yuan } from "./model";

function Breakdown({ terms, plan }: { terms: Terms; plan: Plan }) {
  const [hovered, setHovered] = useState<number | null>(null);
  const annual = terms.months > 12 && plan.years.length > 1;
  const rows = annual ? plan.years : plan.rows;
  const item = hovered === null ? null : rows[hovered];
  const unit = annual ? "年" : terms.method === "bullet" ? "期" : "月";
  const count = rows.length;
  const spacing = count > 18 ? 5 : count > 9 ? 3 : count > 5 ? 2 : 1;
  const ticks = (n: number) => n === 1 || n === count || (n % spacing === 0 && n < count - spacing / 2);
  const heading = count === 1 ? "还款构成" : "每" + unit + "还款构成";
  return (
    <div className="loan-chart">
      <div className="loan-line">
        <h3>{heading}</h3>
        <div className="loan-key"><span className="loan-blue" />本金<span className="loan-orange" />利息</div>
      </div>
      <div className="loan-plot">
        <div className="loan-axis" aria-hidden="true">
          {[100, 80, 60, 40, 20, 0].map(value => <span key={value}>{value}%</span>)}
        </div>
        <div className="loan-bars" role="group" aria-label={heading}
          onPointerLeave={() => setHovered(null)} onBlur={() => setHovered(null)}>
          {rows.map((row, index) => {
            const n = index + 1;
            const ratio = row.payment ? row.interest / row.payment : 0;
            const period = row.date ?? `第${n}${unit}`;
            return (
              <button key={index} type="button" tabIndex={index === 0 ? 0 : -1}
                aria-label={`${period}，本金 ${yuan(row.principal)} 元，利息 ${yuan(row.interest)} 元`}
                data-active={hovered === index} onPointerEnter={() => setHovered(index)}
                onFocus={() => setHovered(index)} onClick={() => setHovered(index)}
                onKeyDown={event => {
                  if (event.key === "Escape") setHovered(null);
                  if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
                  const neighbor = event.key === "ArrowLeft" ? event.currentTarget.previousElementSibling
                    : event.currentTarget.nextElementSibling;
                  if (neighbor instanceof HTMLButtonElement) neighbor.focus();
                }}>
                <span className="loan-bar loan-blue" style={{ visibility: row.payment ? "visible" : "hidden" }}>
                  <span className="loan-orange" style={{ height: ratio * 100 + "%" }} />
                </span>
                {ticks(n) && <span className="loan-tick">{n}{unit}</span>}
              </button>
            );
          })}
          {item && hovered !== null &&
            <div className="loan-tooltip" aria-hidden="true" style={{ left: `clamp(min(50%, 6rem), ${(hovered + 0.5) / count * 100}%, max(50%, 100% - 6rem))` }}>
              <b>{item.date ?? `第 ${hovered + 1} ${unit}`}</b>
              <span>本金 {yuan(item.principal)} 元</span>
              <span>利息 {yuan(item.interest)} 元</span>
            </div>}
        </div>
      </div>
    </div>
  );
}

function Comparison({ terms, plan }: { terms: Terms; plan: Plan }) {
  const last = plan.rows[plan.rows.length - 1];
  if (terms.method === "bullet") {
    return <p className="loan-comment">
      {plan.rows.length > 1 && <>每{terms.interval === 1 ? "月" : "季"}还息 <mark>{yuan(plan.rows[0].interest)}</mark> 元，</>}
      {last.date} 归还本金 {money(plan.principal)} 和最后一期利息 {yuan(last.interest)} 元。
    </p>;
  }
  const other = terms.method === "equal" ? "principal" : "equal";
  const alternative = calculate({ ...terms, method: other });
  const diff = plan.rows[0].payment - alternative.rows[0].payment;
  const interest = plan.interest - alternative.interest;
  const reset = terms.discount && plan.rows[terms.discount.months];
  return <p className="loan-comment">
    {terms.method === "principal" && plan.rows.length > 1 && <>末月还款 {yuan(last.payment)} 元。 </>}
    {reset && <>第 {reset.month} 期恢复原利率，当期还款 {yuan(reset.payment)} 元。 </>}
    {diff === 0 && interest === 0 ? "两种等额方式的首月还款和总利息相同。" : <>
      比{methods[other]}首月{diff === 0 ? "还款相同" : <>{diff < 0 ? "少还" : "多还"} <mark>{yuan(Math.abs(diff))}</mark> 元</>}，
      总利息{interest === 0 ? "相同" : <>{interest < 0 ? "少" : "多"} <mark>{money(Math.abs(interest))}</mark></>}。
    </>}
  </p>;
}

const paperEdge = { bottom: "torn" } as const;

export function paymentSummary(terms: Terms | null, plan: Plan | null) {
  const heroLabel = terms?.method === "bullet" ? "到期还款"
    : terms?.method === "principal" || terms?.discount ? "首月还款" : "每月还款";
  const amount = plan && (terms?.method === "bullet" ? plan.rows[plan.rows.length - 1] : plan.rows[0]).payment;
  const value = amount === null ? "—" : yuan(amount);
  return { heroLabel, value };
}

export default function Results({ terms, plan }: { terms: Terms | null; plan: Plan | null }) {
  const { heroLabel, value } = paymentSummary(terms, plan);
  return (
    <Paper as="section" id="loan-result" aria-label="试算结果" stock="graph" edge={paperEdge}
      className="loan-paper" shadow="none" tilt={false}>
      <div className="loan-holes" aria-hidden="true" />
      <div className="loan-summary" aria-live="polite" aria-atomic="true">
        <div>
          <h2>{heroLabel}（元）</h2>
          <strong className={value.length > 12 ? "is-wide" : value.length > 9 ? "is-long" : ""}>{value}</strong>
        </div>
        <dl>
          <div><dt>还款总额</dt><dd title={plan ? yuan(plan.payment) + " 元" : ""}>{plan ? money(plan.payment) : "—"}</dd></div>
          <div><dt>利息总额</dt><dd title={plan ? yuan(plan.interest) + " 元" : ""}>{plan ? money(plan.interest) : "—"}</dd></div>
        </dl>
      </div>
      {plan && terms ? (
        <>
          <Breakdown terms={terms} plan={plan} />
          <Comparison terms={terms} plan={plan} />
        </>
      ) : <p className="loan-empty">请检查标红的贷款参数，填写正确后会自动更新试算结果。</p>}
    </Paper>
  );
}
