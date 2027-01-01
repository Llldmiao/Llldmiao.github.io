import { useState } from "react";
import { InkProvider } from "@/lib/ink/react";
import { calculate } from "@/lib/mortgage";
import Fields from "./Fields";
import Results, { paymentSummary } from "./Results";
import Details from "./Details";
import { initial, readForm, type Update } from "./model";

export default function Calculator() {
  const [form, setForm] = useState(initial);
  const [revision, setRevision] = useState(0);
  const update: Update = patch => setForm(previous => ({ ...previous, ...patch }));
  const input = readForm(form);
  const plan = input.terms && calculate(input.terms);
  const { heroLabel, value } = paymentSummary(input.terms, plan);

  return (
    <InkProvider>
      <div className="loan-title">
        <h1><span className="loan-mark">房贷计算器</span>
          <svg viewBox="0 0 32 32" aria-hidden="true">
            <path d="M2 15 16 3l14 12M5 13v16h22V13M13 29v-9h6v9" />
          </svg>
        </h1>
        <button onClick={() => { setForm(initial); setRevision(revision + 1); }}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M3 10a9 9 0 1 1 0 5m0-10v5h5" />
          </svg>
          重置
        </button>
      </div>
      <div className="loan-workspace" key={revision}>
        <div className="loan-controls">
          <a className="loan-mobile" href="#loan-result">
            <span>{heroLabel}（元）</span><strong className={value.length > 12 ? "is-long" : ""}>{value}</strong>
            <span>查看结果 <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v18m-7-7 7 7 7-7" /></svg></span>
          </a>
          <Fields form={form} input={input} update={update} />
        </div>
        <Results terms={input.terms} plan={plan} />
      </div>
      {plan && <Details key={revision + (form.method === "bullet" ? "-bullet" : "-standard")}
        plan={plan} bullet={form.method === "bullet"} />}
    </InkProvider>
  );
}
