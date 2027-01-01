import { useRef, useState } from "react";
import type { Payment, Plan } from "@/lib/mortgage";
import { csv, ledger } from "./ledger";
import { yuan } from "./model";

function download(plan: Plan, yearly: boolean) {
  const url = URL.createObjectURL(new Blob([csv(plan, yearly)], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `房贷还款明细-${yearly ? "按年" : "按期"}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const perPage = 12;
export default function Details({ plan, bullet }: { plan: Plan; bullet: boolean }) {
  const [yearly, setYearly] = useState(!bullet);
  const heading = useRef<HTMLElement>(null);
  const [page, setPage] = useState(0);
  const { rows, labels, period, amounts, rate, rates } = ledger(plan, yearly);
  const count = Math.ceil(rows.length / perPage);
  const index = Math.min(page, count - 1);
  const start = index * perPage;

  function navigate(next: number) {
    setPage(next);
    heading.current?.scrollIntoView({ block: "start" });
  }

  function renderRow(row: Payment | Plan) {
    return (
      <tr key={"month" in row ? row.month : "total"}>
        <th scope="row">{"month" in row ? period(row) : "合计"}</th>
        {amounts(row).map((fen, i) => <td key={i} data-label={labels[i + 1]}>{yuan(fen)}</td>)}
        {rates && <td data-label={labels[5]}>{"month" in row ? rate(row) : "—"}</td>}
      </tr>
    );
  }

  return (
    <section className="loan-detail" ref={heading} aria-labelledby="loan-detail-title">
      <div className="loan-toolbar">
        <h2 id="loan-detail-title"><span className="loan-mark">还款明细</span></h2>
        <div role="group" aria-label="明细粒度" className="loan-switch">
          <button aria-pressed={yearly} onClick={() => { setYearly(true); setPage(0); }}>按年</button>
          <button aria-pressed={!yearly} onClick={() => { setYearly(false); setPage(0); }}>{bullet ? "按期" : "按月"}</button>
        </div>
        <button className="loan-outline loan-download" onClick={() => download(plan, yearly)}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5" /></svg>
          导出 CSV
        </button>
      </div>
      <div className="loan-table">
        <table aria-label={`还款明细（单位为元，${yearly ? "按贷款年度" : "按扣款期数"}）`}>
          <thead>
            <tr>{labels.map((label, i) => <th key={label} scope="col">{label}{i > 0 && i < 5 && "（元）"}</th>)}</tr>
          </thead>
          <tbody>{rows.slice(start, start + perPage).map(renderRow)}</tbody>
          <tfoot>{renderRow(plan)}</tfoot>
        </table>
      </div>
      {count > 1 && (
        <nav className="loan-pages" aria-label="还款明细翻页">
          <button className="loan-outline" disabled={!index} onClick={() => navigate(index - 1)}>上一页</button>
          <span className="notebook-select">
            <select value={index} aria-label="跳转到还款区间" onChange={e => navigate(Number(e.target.value))}>
              {Array.from({ length: count }, (_, i) => {
                const first = i * perPage;
                const last = Math.min(rows.length - 1, first + perPage - 1);
                return <option key={first} value={i}>{period(rows[first])}{first < last && " – " + period(rows[last])}</option>;
              })}
            </select>
          </span>
          <button className="loan-outline" disabled={index === count - 1} onClick={() => navigate(index + 1)}>下一页</button>
        </nav>
      )}
    </section>
  );
}
