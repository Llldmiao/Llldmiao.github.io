import { useState } from "react";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  intervals, kinds, methods, money, rateText, today, wan, WAN,
  type FormState, type Input, type Update
} from "./model";

type Props = { form: FormState; input: Input; update: Update };

function NumberBox({ label, value, unit, onChange, error, integer, id }: {
  label: string; value: string; unit: string; onChange: (value: string) => void;
  error?: string; integer?: boolean; id: string;
}) {
  return (
    <label className="loan-box" htmlFor={id}>
      <input id={id} type="text" inputMode={integer ? "numeric" : "decimal"} autoComplete="off"
        aria-label={label} aria-invalid={!!error} aria-describedby={error ? id + "-error" : undefined}
        maxLength={18} value={value} onFocus={event => event.currentTarget.select()}
        onChange={event => onChange(event.target.value.normalize("NFKC").replace(/[,\s]/g, ""))} />
      <span>{unit}</span>
    </label>
  );
}

function ErrorText({ name, input }: { name: keyof FormState; input: Input }) {
  const error = input.errors[name];
  return error && <p id={name + "-error"} className="loan-error" role="alert">{error}</p>;
}

function AmountFields({ form, input, update }: Props) {
  const { errors, amount, deposit, fund } = input;
  function changeSource() {
    if (form.byPrice) {
      update({ byPrice: false, ...(amount && !errors.down ? { amount: wan(amount) } : {}) });
    } else {
      const ratio = 1 - Number(form.down) / 100;
      const estimate = amount / (ratio * WAN);
      update({ byPrice: true, ...(estimate > 0 && Number.isFinite(estimate)
        ? { price: String(Number(estimate.toFixed(6))) } : {}) });
    }
  }
  const byPrice = form.byPrice;
  const field = byPrice ? "price" : "amount";
  const title = byPrice ? "房屋总价" : "贷款金额";
  return (
    <div className="loan-amount">
      <div className="loan-line">
        <label htmlFor={field}>{title}</label>
        <button className="loan-link" onClick={changeSource}>{byPrice ? "直接填贷款金额" : "按房价算"}</button>
      </div>
      <div className={byPrice ? "loan-pair" : undefined}>
        <div>
          <NumberBox id={field} label={title} value={form[field]} unit="万元" error={errors[field]}
            onChange={value => update({ [field]: value })} />
          <ErrorText name={field} input={input} />
        </div>
        {byPrice && <div>
          <div className="loan-inline">
            <label htmlFor="down">首付</label>
            <NumberBox id="down" label="首付比例" unit="%" value={form.down} error={errors.down}
              onChange={down => update({ down })} />
          </div>
          <ErrorText name="down" input={input} />
        </div>}
      </div>
      {byPrice && !errors.price && !errors.down && (
        <p className="loan-hint">首付 {money(deposit)}，贷款 {wan(amount)} 万元</p>
      )}
      {form.kind === "both" && <>
        <div className="loan-line loan-split">
          <label htmlFor="fund">其中公积金</label>
          <NumberBox id="fund" label="公积金贷款金额" value={form.fund} unit="万元" error={errors.fund}
            onChange={fund => update({ fund })} />
          {!errors.fund && amount > fund && <span>商贷 {wan(amount - fund)} 万元</span>}
        </div>
        <ErrorText name="fund" input={input} />
      </>}
    </div>
  );
}

function TermField({ form, input, update }: Props) {
  const years = input.errors.months ? 0 : Number(form.months) / 12;
  const full = years >= 1 && Number.isInteger(years);
  const setYears = (years: number) => update({ months: String(years * 12) });
  return (
    <div className="loan-term">
      <div className="loan-line">
        <label htmlFor="years">贷款期限</label>
        <div className="loan-inline">
          <span className="loan-years">
            <select id="years" value={full ? years : ""} onChange={event => setYears(Number(event.target.value))}>
              {!full && <option value="" disabled>自定义</option>}
              {Array.from({ length: 30 }, (_, i) => <option key={i} value={i + 1}>{i + 1} 年</option>)}
            </select>
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="m3 5.5 5 5 5-5" />
            </svg>
          </span>
          <NumberBox id="months" label="贷款期数（月）" integer value={form.months} unit="期"
            error={input.errors.months} onChange={months => update({ months })} />
        </div>
      </div>
      <ErrorText name="months" input={input} />
      <div className="loan-track">
        <input type="range" aria-label="调整贷款年限" min="1" max="30" value={Math.max(1, Math.round(years))}
          style={{ backgroundSize: `${(Math.max(1, Math.round(years)) - 1) / 29 * 100}% 5px` }}
          onChange={event => setYears(Number(event.target.value))} />
        <div>{[1, 10, 20, 30].map(year =>
          <button key={year} onClick={() => setYears(year)}>{year}年</button>
        )}</div>
      </div>
    </div>
  );
}

function RateField({ form, input, update, field, label }: Props & { field: "rate" | "fundRate"; label: string }) {
  const value = Number(form[field]);
  function adjust(step: number) {
    const next = Math.max(0, Math.min(100, (Number.isFinite(value) ? value : 0) + step));
    update({ [field]: next.toFixed(4).replace(/(\.\d\d)0{1,2}$/, "$1") });
  }
  return (
    <div>
      <div className="loan-line loan-rate">
        <label htmlFor={field}>{label}</label>
        <NumberBox id={field} label={label} value={form[field]} unit="%" error={input.errors[field]}
          onChange={value => update({ [field]: value })} />
        <span className="loan-inline">
          <button className="loan-outline" aria-label={"降低" + label} disabled={value === 0} onClick={() => adjust(-0.05)}>−</button>
          <button className="loan-outline" aria-label={"提高" + label} disabled={value === 100} onClick={() => adjust(0.05)}>+</button>
        </span>
      </div>
      <ErrorText name={field} input={input} />
    </div>
  );
}

function DiscountFields({ form, input, update }: Props) {
  const [help, setHelp] = useState(false);
  const { terms } = input;
  const discount = terms && terms.method !== "bullet" && terms.discount;
  return (
    <div>
      <div className="loan-discount">
        <label><input type="checkbox" checked={form.discounted}
          onChange={event => update({
            discounted: event.target.checked,
            duration: input.terms && Number(form.duration) > input.terms.months ? form.months : form.duration
          })} />首段利率折扣</label>
        <button aria-label="说明首段利率折扣" aria-expanded={help} onClick={() => setHelp(!help)}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5" />
            <path d="M9 9a3 3 0 1 1 4.6 2.55c-1.1.67-1.6 1.05-1.6 2.45m0 3h.01" /></svg>
        </button>
      </div>
      {help && <p className="loan-hint">例如，前 12 期打九折，折扣填 90%。优惠结束后，按剩余本金、剩余期限和原利率计算。组合贷两部分同时打折。</p>}
      {form.discounted && <>
        <div className="loan-pair">
          <div>
            <label htmlFor="duration">优惠期限</label>
            <NumberBox id="duration" label="优惠期限" integer value={form.duration} unit="期"
              error={input.errors.duration} onChange={duration => update({ duration })} />
            <ErrorText name="duration" input={input} />
          </div>
          <div>
            <label htmlFor="percent">利率折扣</label>
            <NumberBox id="percent" label="利率折扣" value={form.percent} unit="%"
              error={input.errors.percent} onChange={percent => update({ percent })} />
            <ErrorText name="percent" input={input} />
          </div>
        </div>
        {discount && <p className="loan-hint">前 {discount.months} 期年利率为 {terms.loans.map(
          loan => rateText(loan.rate * discount.percent / 100)).join(" / ")}
          {terms.months > discount.months && "，之后恢复原利率"}</p>}
      </>}
    </div>
  );
}

export default function Fields(props: Props) {
  const { form, input, update } = props;
  return (
    <section className="loan-fields" aria-label="贷款参数">
      <div className="loan-types" role="group" aria-label="贷款类型">
        {(Object.keys(kinds) as Array<keyof typeof kinds>).map(kind => (
          <button key={kind} aria-pressed={form.kind === kind} onClick={() => {
            if (form.kind === kind) return;
            const split = kind === "both" && input.amount && Number(form.fund) * WAN >= input.amount;
            update({ kind, ...(split ? { fund: wan(Math.floor(input.amount / 2)) } : {}) });
          }}>{kinds[kind]}</button>
        ))}
      </div>
      <AmountFields {...props} />
      <TermField {...props} />
      {form.kind !== "fund" && <RateField {...props} field="rate" label={form.kind === "both" ? "商贷年利率" : "贷款年利率"} />}
      {form.kind !== "business" && <RateField {...props} field="fundRate" label={form.kind === "both" ? "公积金年利率" : "贷款年利率"} />}
      <div className="loan-line loan-method">
        <span>还款方式</span>
        <ToggleGroup type="single" aria-label="还款方式" variant="outline" tone="marker" spacing={2}
          value={form.method} onValueChange={method => {
            if (method) update({ method: method as FormState["method"], date: form.date || today() });
          }}>
          {Object.entries(methods).map(([value, label]) => <ToggleGroupItem value={value} key={value}>{label}</ToggleGroupItem>)}
        </ToggleGroup>
      </div>
      {form.method === "bullet" ? (
        <div className="loan-pair">
          <div>
            <label htmlFor="date">放款日期</label>
            <input type="date" id="date" value={form.date} aria-invalid={!!input.errors.date}
              onChange={event => update({ date: event.target.value })} />
            <ErrorText name="date" input={input} />
          </div>
          <div>
            <label htmlFor="interval">还息方式</label>
            <select id="interval" value={form.interval} onChange={event => update({ interval: event.target.value as FormState["interval"] })}>
              {Object.entries(intervals).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select>
          </div>
        </div>
      ) : <DiscountFields {...props} />}
    </section>
  );
}
