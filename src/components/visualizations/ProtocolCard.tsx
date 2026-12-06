import { useId, useState } from 'react';
import { Segmented, Slider, Toggle } from '../ui/Controls';
import { ValuePill } from '../ui/VizFrame';
import { Icon } from '../ui/Icon';
import { assayProtocols } from '../../data/assays';
import { fmt } from '../../lib/stats';

/**
 * Работна методика по листовката на реактива (обеми, условия, формула, референтни интервали)
 * + изчислител с УСЛОВНИ абсорбции. Данните са в src/data/assays.ts.
 */
export function ProtocolCard({ id }: { id: string }) {
  const p = assayProtocols[id];
  const uid = useId().replace(/:/g, '');
  const [vi, setVi] = useState(0);
  const [refIdx, setRefIdx] = useState(0);
  const [vals, setVals] = useState<Record<string, number>>(() => Object.fromEntries((p?.inputs ?? []).map((i) => [i.key, i.def])));
  if (!p) return null;
  const variant = p.variants[Math.min(vi, p.variants.length - 1)];
  const ref = p.reference[Math.min(refIdx, p.reference.length - 1)];

  const result = p.compute(vals);
  const safe = Number.isFinite(result) ? Math.max(0, result) : 0;
  const status = safe < ref.low ? 'below' : safe > ref.high ? 'above' : 'in';
  const over = safe > p.linearMax;
  const statusText = status === 'in' ? 'в интервала' : status === 'below' ? 'под интервала' : 'над интервала';

  return (
    <section className="card my-6 overflow-hidden" aria-labelledby={`${uid}-h`}>
      <div className="flex items-start gap-3 border-b border-line bg-surface2/60 px-4 py-3 sm:px-5">
        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand text-brand-ink">
          <Icon name="list" size={18} />
        </span>
        <div className="min-w-0">
          <h3 id={`${uid}-h`} className="!m-0 text-base font-bold text-ink">
            Работна методика по листовката
          </h3>
          <p className="!m-0 mt-0.5 text-sm text-muted">{p.heading}</p>
          <p className="!m-0 text-xs text-muted">{p.product}</p>
        </div>
      </div>

      <div className="space-y-5 p-3 sm:p-5">
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label="Условия на измерването">
          {[
            ['Принцип на отчитане', p.kind === 'kinetic' ? 'кинетичен (фиксирано време)' : 'крайна точка'],
            ['Дължина на вълната', p.wavelength],
            ['Температура', p.temperature],
            ['Време', p.time],
          ].map(([k, v]) => (
            <li key={k} className="rounded-lg border border-line bg-surface2 px-3 py-2">
              <span className="block text-xs font-semibold text-muted">{k}</span>
              <span className="block text-sm font-bold text-ink">{v}</span>
            </li>
          ))}
        </ul>

        {p.variants.length > 1 && (
          <Segmented label="Вариант на процедурата" size="sm" value={String(vi)} onChange={(v) => setVi(Number(v))} options={p.variants.map((v, i) => ({ value: String(i), label: v.name }))} />
        )}

        <div>
          <p className="!m-0 mb-2 text-sm font-bold text-ink">Дозиране (таблица от листовката)</p>
          <div className="overflow-x-auto rounded-lg border border-line">
            <table className="w-full min-w-[420px] border-collapse text-sm">
              <caption className="sr-only">Дозиране на проба, стандарт и реактив – {variant.name}</caption>
              <thead>
                <tr className="bg-surface2 text-left">
                  <th scope="col" className="px-3 py-2 font-semibold text-muted">
                    Компонент
                  </th>
                  {variant.columns.map((c) => (
                    <th key={c} scope="col" className="px-3 py-2 text-center font-semibold text-ink">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {variant.rows.map((r) => (
                  <tr key={r.label} className="border-t border-line">
                    <th scope="row" className="px-3 py-2 text-left font-medium text-ink">
                      {r.label}
                    </th>
                    {r.cells.map((c, i) => (
                      <td key={i} className="px-3 py-2 text-center tabular-nums text-ink/90">
                        {c}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm leading-relaxed text-ink/90">
            {variant.steps.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ol>
        </div>

        <div className="rounded-xl border border-line bg-surface p-4">
          <p className="!m-0 text-sm font-bold text-ink">Изчислител (условни абсорбции)</p>
          <p className="!m-0 mb-3 mt-1 rounded-md bg-surface2 px-3 py-2 text-sm text-ink" style={{ fontFamily: 'var(--font-mono)' }}>
            {p.formula}
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            {p.inputs.map((inp) =>
              inp.toggle ? (
                <div key={inp.key} className="sm:col-span-2">
                  <Toggle id={`${uid}-${inp.key}`} label={inp.label} checked={vals[inp.key] >= 0.5} onChange={(c) => setVals((v) => ({ ...v, [inp.key]: c ? 1 : 0 }))} />
                </div>
              ) : (
                <Slider
                  key={inp.key}
                  id={`${uid}-${inp.key}`}
                  label={inp.label}
                  value={vals[inp.key]}
                  min={inp.min}
                  max={inp.max}
                  step={inp.step}
                  display={fmt(vals[inp.key], inp.digits ?? 2)}
                  hint={inp.hint}
                  onChange={(x) => setVals((v) => ({ ...v, [inp.key]: x }))}
                />
              ),
            )}
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <ValuePill label="Резултат" value={fmt(safe, p.digits)} unit={p.unit} kind="calculated" />
            {p.alt && <ValuePill label="В други единици" value={fmt(safe * p.alt.factor, p.alt.digits)} unit={p.alt.unit} kind="calculated" />}
            <ValuePill label="Спрямо избрания интервал" value={statusText} kind="neutral" />
            <ValuePill label="Линейност" value={over ? 'надвишена' : 'в обхвата'} kind="neutral" />
          </div>

          {p.reference.length > 1 && (
            <div className="mt-3">
              <Segmented label="Референтен интервал за сравнение" size="sm" value={String(refIdx)} onChange={(v) => setRefIdx(Number(v))} options={p.reference.map((r, i) => ({ value: String(i), label: r.label }))} />
            </div>
          )}
          <p className="!m-0 mt-3 text-xs leading-relaxed text-muted">
            Референтен интервал по листовката: <strong className="text-ink">{ref.text}</strong>. Всяка лаборатория установява и валидира свои интервали; платформата не тълкува резултати на пациенти.
          </p>
          {over && (
            <p className="!m-0 mt-2 rounded-md border border-warn/50 bg-warn/10 px-3 py-2 text-sm text-ink" role="status">
              Резултатът е над горната граница на линейност ({p.linearText}). Проба с такава концентрация се разрежда и измерването се повтаря.
            </p>
          )}
        </div>

        <div>
          <p className="!m-0 mb-2 text-sm font-bold text-ink">Още данни от листовката</p>
          <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
            <div className="sm:col-span-2">
              <dt className="text-xs font-semibold text-muted">Линейност</dt>
              <dd className="m-0 text-ink/90">{p.linearText}</dd>
            </div>
            {p.facts.map((f) => (
              <div key={f.label}>
                <dt className="text-xs font-semibold text-muted">{f.label}</dt>
                <dd className="m-0 text-ink/90">{f.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        {p.note && (
          <p className="!m-0 flex gap-2 rounded-lg border border-line bg-surface2/60 px-3 py-2 text-xs leading-relaxed text-muted">
            <Icon name="info" size={14} className="mt-0.5 shrink-0" />
            <span>{p.note} Абсорбциите в изчислителя са условни.</span>
          </p>
        )}
      </div>
    </section>
  );
}
