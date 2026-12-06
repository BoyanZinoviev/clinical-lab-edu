import { useId, useState } from 'react';
import { VizFrame, ExplainPanel, ValuePill } from '../ui/VizFrame';
import { StepControls, Slider, Segmented, Toggle } from '../ui/Controls';
import { RichText } from '../ui/RichText';
import { useStepper } from '../../hooks/useStepper';
import { useTween } from '../../hooks/useTween';
import { PhotometerBeam, Txt, beamLevel } from './shared';
import { assayProtocols } from '../../data/assays';
import { clamp, fmt } from '../../lib/stats';

/* ═══════════════════ Общ конфигурируем модел на фотометричен анализ ═══════════════════ */

export type TubeKey = 'blank' | 'std' | 'sample' | 'sblank';

export interface AssayVizConfig {
  /** Идентификатор в src/data/assays.ts (протокол, формула, референтни интервали). */
  protocolId: string;
  title: string;
  subtitle: string;
  aria: string;
  /** Дължина на вълната в nm (определя цвета на лъча). */
  wl: number;
  /** Кинетичен метод (фиксирано време) – абсорбцията се променя с времето. */
  kinetic?: boolean;
  colors: { sample: string; reagent: string; product: string };
  tubes: { key: TubeKey; label: string; dose: string }[];
  reagentDose: string;
  incubation: string;
  /** Описание на промяната на цвета за панела „Реакция“. */
  colorNote: string;
  model: {
    /** Абсорбция (или ΔA/min за кинетичен) на единица концентрация в основната единица. */
    s: number;
    cMin: number;
    cMax: number;
    cDef: number;
    step: number;
    cStd: number;
    /** Собствена абсорбция на „празната проба“ (серумен цвят). */
    ownBlank?: number;
    /** Абсорбция на бланка, когато се чете срещу вода (напр. билирубин – EBC). */
    blankReading?: number;
    /** Начална абсорбция на реагента (за кинетичен метод). */
    a0?: number;
  };
  /** Методът изчислява с фиксиран фактор (без стандарт) – стандартната точка не се показва в графиката. */
  noStd?: boolean;
  /** Превръща измерените абсорбции на епруветките в входове на формулата от протокола. */
  inputsFrom: (r: { blank: number; std: number; sample: number; sblank: number }) => Record<string, number>;
  interference?: { label: string; hint: string; apply: (reading: number, c: number) => number };
  stages: { label: string; title: string; body: string[] }[];
  scheme: { left: string; cond: string; right: string }[];
  schemeTitle?: string;
}

/** Цвят на лъча според дължината на вълната (условно кодиране). */
function lightColor(nm: number): string {
  if (nm < 400) return '#8b5cf6';
  if (nm < 450) return '#6366f1';
  if (nm < 495) return '#0ea5e9';
  if (nm < 520) return '#22c55e';
  if (nm < 550) return '#84cc16';
  if (nm < 590) return '#eab308';
  if (nm < 630) return '#f97316';
  return '#ef4444';
}

/** Абсорбция при концентрация c; над линейния обхват нараства по-бавно (илюстративно отклонение от закона). */
function absorbance(s: number, c: number, linMax: number) {
  return c <= linMax ? s * c : s * (linMax + (c - linMax) * 0.35);
}

/** Прост пренос на текст на редове (за SVG, който няма автоматично разчупване). */
function wrap(text: string, max: number): string[] {
  const lines: string[] = [];
  let cur = '';
  for (const w of text.split(' ')) {
    const next = cur ? `${cur} ${w}` : w;
    if (next.length > max && cur) {
      lines.push(cur);
      cur = w;
    } else cur = next;
  }
  if (cur) lines.push(cur);
  return lines;
}

const SCENE_W = 780;
const SCENE_H = 420;

export function AssayDiagram({ cfg }: { cfg: AssayVizConfig }) {
  const uid = useId().replace(/:/g, '');
  const proto = assayProtocols[cfg.protocolId];
  const stepper = useStepper(cfg.stages.length);
  const stage = stepper.step;
  const st = cfg.stages[stage];
  const m = cfg.model;

  const [conc, setConc] = useState(m.cDef);
  const [interf, setInterf] = useState(false);
  const [cuv, setCuv] = useState<TubeKey>('sample');
  const [tSec, setTSec] = useState(90);

  const kin = Boolean(cfg.kinetic);
  const a0 = m.a0 ?? 1.4;
  const ownBlank = m.ownBlank ?? 0.01;
  const bl = m.blankReading ?? 0;
  const hasSb = cfg.tubes.some((t) => t.key === 'sblank');

  /* ───── Показания (чисти абсорбции / ΔA) ───── */
  const rStd = absorbance(m.s, m.cStd, proto.linearMax);
  const rTrue = absorbance(m.s, conc, proto.linearMax);
  const rSample = interf && cfg.interference ? Math.max(0, cfg.interference.apply(rTrue, conc)) : rTrue;
  const readings: Record<TubeKey, number> = { blank: bl, std: rStd + bl, sample: rSample + bl + (hasSb ? ownBlank : 0), sblank: ownBlank };

  const inputs = cfg.inputsFrom(readings);
  const result = Math.max(0, proto.compute(inputs));
  const refFirst = proto.reference[0];
  const overLinear = conc > proto.linearMax;

  /* ───── Мерена кювета ───── */
  const rSel = readings[cuv];
  const aBeam = kin ? Math.max(0.15, a0 - (rSel * clamp(tSec, 0, 120)) / 60) : 0.015 + rSel;
  const T = 10 ** -aBeam;
  const beamOn = stage >= 4;

  /* ───── Цвят на епруветките (фракция на продукта) ───── */
  const aRef = absorbance(m.s, Math.min(proto.linearMax, m.cStd * 2.5), proto.linearMax);
  const frac = (r: number) => Math.pow(clamp(r / aRef, 0, 1), 0.75);
  const developed = stage >= 3;
  const tubeFrac = (k: TubeKey) => (developed ? frac(readings[k]) : 0);

  const keys = cfg.tubes.map((t) => t.key);
  const target = [
    stage === 0 ? 0 : 1, // ниво на реагента
    ...keys.map((k) => tubeFrac(k)),
    stage >= 2 ? 1 : 0, // таймер видим
  ];
  const cur = useTween(target, 3);
  const level = cur[0];

  const N = cfg.tubes.length;
  const tubeW = 46;
  const gap = N === 4 ? 30 : 44;
  const x0 = 34;
  const topY = 92;
  const tubeH = 134;

  const mixColor = (fr: number) => `color-mix(in srgb, ${cfg.colors.product} ${Math.round(fr * 100)}%, ${cfg.colors.reagent})`;

  const cuvTube = cfg.tubes.find((t) => t.key === cuv) ?? cfg.tubes[0];
  const cuvFrac = cur[1 + keys.indexOf(cuvTube.key)] ?? 0;

  const tAxis = { A1: 30, A2: 90 };

  return (
    <VizFrame
      title={cfg.title}
      subtitle={cfg.subtitle}
      icon="flask"
      note="Схематична образователна илюстрация. Цветовете, броят на епруветките, абсорбциите и ефектите на пречещите фактори са илюстративни; обемите, дължината на вълната, формулата и референтните интервали следват листовката на реактива в карта „Работна методика“."
    >
      <div className="space-y-4">
        <div className="overflow-hidden rounded-xl border border-line" style={{ background: 'var(--v-panel)' }}>
          <svg viewBox={`0 0 ${SCENE_W} ${SCENE_H}`} className="viz-svg block h-auto w-full" role="img" aria-label={`${cfg.aria}, етап ${stage + 1}: ${st.title}`}>
            <Txt x={20} y={32} size={15} weight={800}>
              {stage + 1} · {st.label}
            </Txt>
            <Txt x={20} y={52} size={12} color="var(--v-soft)">
              {st.title}
            </Txt>

            {/* ───── Епруветки ───── */}
            {cfg.tubes.map((t, i) => {
              const x = x0 + i * (tubeW + gap);
              const fr = cur[1 + i] ?? 0;
              const liqTop = topY + tubeH - 22 - level * (tubeH - 22 - 30);
              const baseColor = stage === 0 ? (t.key === 'blank' ? 'var(--v-liquid)' : cfg.colors.sample) : cfg.colors.reagent;
              const clipId = `${uid}-tc${i}`;
              return (
                <g key={t.key}>
                  <defs>
                    <clipPath id={clipId}>
                      <path d={`M${x + 3} ${topY} V${topY + tubeH - 21} a${tubeW / 2 - 3} ${tubeW / 2 - 3} 0 0 0 ${tubeW - 6} 0 V${topY} Z`} />
                    </clipPath>
                  </defs>
                  <g clipPath={`url(#${clipId})`}>
                    <rect x={x} y={liqTop} width={tubeW} height={topY + tubeH - liqTop} style={{ fill: baseColor, opacity: stage === 0 ? 0.85 : 0.55 }} />
                    <rect x={x} y={liqTop} width={tubeW} height={topY + tubeH - liqTop} style={{ fill: mixColor(1), opacity: fr * 0.85 }} />
                  </g>
                  <path d={`M${x} ${topY - 10} V${topY + tubeH - 23} a${tubeW / 2} ${tubeW / 2} 0 0 0 ${tubeW} 0 V${topY - 10}`} fill="none" stroke={t.key === cuv && stage >= 4 ? 'var(--accent)' : 'var(--v-glass)'} strokeWidth={t.key === cuv && stage >= 4 ? 3.2 : 2.4} strokeLinecap="round" />
                  <Txt x={x + tubeW / 2} y={topY + tubeH + 22} anchor="middle" size={11} weight={700}>
                    {t.label}
                  </Txt>
                  <Txt x={x + tubeW / 2} y={topY + tubeH + 37} anchor="middle" size={10} color="var(--v-soft)">
                    {t.dose}
                  </Txt>
                </g>
              );
            })}
            <g style={{ opacity: stage >= 1 ? 1 : 0, transition: 'opacity .5s' }}>
              <Txt x={x0 + (N * tubeW + (N - 1) * gap) / 2} y={topY - 22} anchor="middle" size={11} color="var(--v-soft)" weight={600}>
                ↓ {cfg.reagentDose}
              </Txt>
            </g>

            {/* ───── Средна табло: етапна информация ───── */}
            <rect x={338} y={72} width={412} height={158} rx={12} fill="var(--surface)" stroke="var(--line, var(--v-grid))" />
            {stage <= 1 && (
              <g>
                <Txt x={356} y={98} size={12} weight={800}>
                  {stage === 0 ? 'Дозиране на пробите' : 'Добавяне на реактива'}
                </Txt>
                {cfg.tubes.map((t, i) => (
                  <Txt key={t.key} x={356} y={122 + i * 20} size={12} color="var(--v-ink)">
                    {t.label}: {t.dose}
                  </Txt>
                ))}
                <Txt x={356} y={122 + N * 20 + 6} size={12} color="var(--v-soft)">
                  {stage === 0 ? 'Малък точен обем – пипета или автоматична дозираща система.' : cfg.reagentDose}
                </Txt>
              </g>
            )}
            {stage === 2 && (
              <g>
                <circle cx={420} cy={150} r={38} fill="none" stroke="var(--v-grid)" strokeWidth={8} />
                <circle cx={420} cy={150} r={38} fill="none" stroke="var(--accent)" strokeWidth={8} strokeLinecap="round" strokeDasharray={`${2 * Math.PI * 38 * 0.72} ${2 * Math.PI * 38}`} transform="rotate(-90 420 150)" />
                <Txt x={420} y={155} anchor="middle" size={13} weight={800}>
                  {proto.time.split(' (')[0].length > 14 ? '⏱' : proto.time.split(' (')[0]}
                </Txt>
                <Txt x={480} y={132} size={12} weight={800}>
                  Смесване и инкубация
                </Txt>
                {wrap(cfg.incubation, 38).map((ln, i) => (
                  <Txt key={i} x={480} y={154 + i * 15} size={12} color="var(--v-ink)">
                    {ln}
                  </Txt>
                ))}
                <Txt x={480} y={200} size={12} color="var(--v-soft)">
                  Температура: {proto.temperature}
                </Txt>
              </g>
            )}
            {stage === 3 && (
              <g>
                <Txt x={356} y={96} size={12} weight={800}>
                  Развитие на цвета
                </Txt>
                <rect x={356} y={106} width={40} height={38} rx={9} style={{ fill: cfg.colors.reagent, opacity: 0.8 }} stroke="var(--v-glass)" />
                <path d="M406 125 H446" stroke="var(--v-soft)" strokeWidth={2.4} />
                <path d="M440 118 L448 125 L440 132" stroke="var(--v-soft)" strokeWidth={2.4} fill="none" />
                <rect x={458} y={106} width={40} height={38} rx={9} style={{ fill: cfg.colors.product, opacity: 0.9 }} stroke="var(--v-glass)" />
                {wrap(cfg.colorNote, 60).slice(0, 3).map((ln, i) => (
                  <Txt key={i} x={356} y={168 + i * 15} size={12} color="var(--v-ink)">
                    {ln}
                  </Txt>
                ))}
                <Txt x={356} y={220} size={10} color="var(--v-soft)">
                  Реакционната схема е по-долу, под диаграмата.
                </Txt>
              </g>
            )}
            {stage >= 4 && (
              <g>
                <Txt x={356} y={98} size={12} weight={800}>
                  Условия на измерването
                </Txt>
                <Txt x={356} y={122} size={12}>
                  Дължина на вълната: {proto.wavelength}
                </Txt>
                <Txt x={356} y={142} size={12}>
                  Температура: {proto.temperature}
                </Txt>
                <Txt x={356} y={162} size={12}>
                  Оптичен път: 1 cm · {kin ? 'кинетично отчитане' : 'крайна точка'}
                </Txt>
                <Txt x={356} y={190} size={12} color="var(--v-soft)">
                  {kin ? `Чете се промяна на абсорбцията между ${tAxis.A1} s и ${tAxis.A2} s.` : 'Измерва се срещу бланка (нулиране на фотометъра).'}
                </Txt>
                <Txt x={356} y={212} size={11} color="var(--v-soft)">
                  Мерена кювета: {cuvTube.label}
                </Txt>
              </g>
            )}

            {/* ───── Фотометър ───── */}
            <PhotometerBeam uid={uid} T={T} on={beamOn} cuvX={296} cuvW={62} x0={62} x1={520} y={340} color={lightColor(cfg.wl)} />
            <rect x={24} y={318} width={38} height={44} rx={7} fill="var(--v-metal)" />
            <circle cx={62} cy={340} r={7} fill={lightColor(cfg.wl)} opacity={beamOn ? 1 : 0.35} />
            <Txt x={43} y={382} anchor="middle" size={10} color="var(--v-soft)" weight={600}>
              лампа
            </Txt>
            <Txt x={82} y={312} size={11} color={lightColor(cfg.wl)} weight={800}>
              {cfg.wl} nm
            </Txt>
            <g opacity={stage >= 4 ? 1 : 0.25} style={{ transition: 'opacity .5s' }}>
              <rect x={296} y={282} width={62} height={116} rx={8} fill="none" stroke="var(--v-glass)" strokeWidth={2.5} />
              <rect x={299} y={312} width={56} height={83} rx={5} style={{ fill: cfg.colors.reagent, opacity: 0.5 }} />
              <rect x={299} y={312} width={56} height={83} rx={5} style={{ fill: mixColor(1), opacity: cuvFrac * 0.85 }} />
              <Txt x={327} y={414} anchor="middle" size={10} color="var(--v-soft)" weight={600}>
                кювета
              </Txt>
            </g>

            <rect x={520} y={300} width={110} height={80} rx={9} fill="var(--v-detector)" />
            <rect x={516} y={328} width={9} height={24} rx={2} fill="var(--v-light)" opacity={beamOn ? 0.3 + 0.7 * beamLevel(T) : 0.35} />
            <Txt x={575} y={327} anchor="middle" size={11} color="#ffffff" weight={700} mono opacity={stage >= 5 ? 1 : 0}>
              {kin ? `A(${tSec} s)` : 'A'} = {fmt(aBeam, 3)}
            </Txt>
            <Txt x={575} y={347} anchor="middle" size={10} color="#ffffff" weight={600} mono opacity={stage >= 5 ? 1 : 0}>
              {kin ? `ΔA = ${fmt(rSel, 3)}/min` : `I/I₀ = ${fmt(T * 100, 0)} %`}
            </Txt>
            <Txt x={575} y={398} anchor="middle" size={11} weight={600}>
              Спектрофотометър
            </Txt>

            <g opacity={stage === 7 ? 1 : 0} style={{ transition: 'opacity .5s' }}>
              <rect x={646} y={296} width={118} height={88} rx={10} fill="var(--surface)" stroke="var(--accent)" strokeWidth={1.8} />
              <Txt x={655} y={314} size={10} color="var(--v-soft)" weight={700}>
                РЕЗУЛТАТ
              </Txt>
              <Txt x={655} y={342} size={19} weight={800} mono>
                {fmt(result, proto.digits)}
              </Txt>
              <Txt x={655} y={360} size={11} color="var(--v-soft)" weight={700}>
                {proto.unit}
              </Txt>
              {proto.alt && (
                <Txt x={655} y={376} size={10} color="var(--v-soft)" mono>
                  {fmt(result * proto.alt.factor, proto.alt.digits)} {proto.alt.unit}
                </Txt>
              )}
            </g>
          </svg>
        </div>

        <StepControls stepper={stepper} labels={cfg.stages.map((x) => x.label)} />

        <ExplainPanel eyebrow={`Етап ${stage + 1} от ${cfg.stages.length}`} title={st.title}>
          {st.body.map((p, i) => (
            <p key={i} className="!m-0">
              <RichText text={p} />
            </p>
          ))}
        </ExplainPanel>

        {/* ───── Реакционна схема ───── */}
        <div className={`rounded-xl border p-4 transition-colors ${stage >= 3 ? 'border-accent/50 bg-accent-soft/40' : 'border-line bg-surface'}`}>
          <p className="!m-0 text-sm font-bold text-ink">{cfg.schemeTitle ?? 'Реакционна схема'}</p>
          <ol className="m-0 mt-2 list-none space-y-2 p-0">
            {cfg.scheme.map((r, i) => (
              <li key={i} className="grid grid-cols-1 items-center gap-0.5 text-sm sm:grid-cols-[minmax(0,1fr)_10.5rem_minmax(0,1fr)] sm:gap-3">
                <span className="font-medium text-ink sm:text-right">
                  <RichText text={r.left} />
                </span>
                <span className="pl-3 text-xs font-semibold text-muted sm:pl-0 sm:text-center">
                  <span aria-hidden className="sm:hidden">↓ </span>
                  <RichText text={r.cond} />
                  <span aria-hidden className="hidden sm:inline"> →</span>
                </span>
                <span className="font-medium text-ink">
                  <RichText text={r.right} />
                </span>
              </li>
            ))}
          </ol>
        </div>

        {/* ───── Интерактивни контроли ───── */}
        <div className="rounded-xl border border-line bg-surface p-4">
          <Slider
            id={`${uid}-c`}
            label={`Условна концентрация в пробата (${proto.unit})`}
            value={conc}
            min={m.cMin}
            max={m.cMax}
            step={m.step}
            display={`${fmt(conc, proto.digits)} ${proto.unit}`}
            hint="Промени концентрацията – цветът, абсорбцията и резултатът се променят. Над линейния обхват отклонението от закона на Beer-Lambert се вижда в графиката."
            onChange={setConc}
          />
          {kin && (
            <div className="mt-3">
              <Slider id={`${uid}-t`} label="Време след смесване" value={tSec} min={0} max={120} step={5} display={`${tSec} s`} hint={`Отчитанията са при ${tAxis.A1} s (A₁) и ${tAxis.A2} s (A₂).`} onChange={setTSec} />
            </div>
          )}
          <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-3">
            <Segmented label="Мерена кювета" size="sm" value={cuv} onChange={setCuv} options={cfg.tubes.map((t) => ({ value: t.key, label: t.label }))} />
            {cfg.interference && <Toggle id={`${uid}-i`} label={cfg.interference.label} checked={interf} onChange={setInterf} />}
          </div>
          {cfg.interference && interf && <p className="!m-0 mt-2 text-xs text-muted">{cfg.interference.hint}</p>}
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <ValuePill label={kin ? `ΔA в минута (${cuvTube.label})` : `Абсорбция A (${cuvTube.label})`} value={fmt(rSel, 3)} kind="measured" />
            <ValuePill label="Пропусната светлина" value={fmt(T * 100, 0)} unit="%" kind="calculated" />
            <ValuePill label="Резултат по формулата" value={fmt(result, proto.digits)} unit={proto.unit} kind="calculated" />
            <ValuePill label="Спрямо реалната стойност" value={`${fmt(conc === 0 ? 100 : (result / conc) * 100, 0)} %`} kind="neutral" />
          </div>
          {overLinear && (
            <p className="!m-0 mt-3 rounded-md border border-warn/50 bg-warn/10 px-3 py-2 text-sm text-ink" role="status">
              Концентрацията е над линейния обхват ({proto.linearText}). Абсорбцията вече не расте пропорционално, затова изчисленият резултат е <strong>по-нисък от реалния</strong> – пробата се разрежда и измерването се повтаря.
            </p>
          )}
          {!overLinear && refFirst && (
            <p className="!m-0 mt-3 text-xs text-muted">
              Референтен интервал по листовката: <strong className="text-ink">{refFirst.text}</strong>. Образователна илюстрация – не е интерпретация на резултат на пациент.
            </p>
          )}
        </div>

        {/* ───── Изчисление ───── */}
        <div className={`rounded-xl border p-4 transition-colors ${stage >= 6 ? 'border-accent/50 bg-accent-soft/40' : 'border-line bg-surface'}`}>
          <p className="!m-0 text-sm font-bold text-ink">Изчисление по листовката</p>
          <p className="!m-0 mt-1 rounded-md bg-surface2 px-3 py-2 text-sm text-ink" style={{ fontFamily: 'var(--font-mono)' }}>
            {proto.formula}
          </p>
          <ul className="m-0 mt-2 flex list-none flex-wrap gap-2 p-0 text-sm">
            {proto.inputs.map((i) => (
              <li key={i.key} className="rounded-md border border-line bg-surface px-2.5 py-1">
                <span className="text-muted">{i.label.replace(/ \(.*\)$/, '')}: </span>
                <strong className="tabular-nums text-ink">{fmt(inputs[i.key] ?? 0, i.digits ?? 2)}</strong>
              </li>
            ))}
            <li className="rounded-md border border-warn/50 bg-warn/10 px-2.5 py-1">
              <span className="text-muted">Резултат: </span>
              <strong className="tabular-nums text-ink">
                {fmt(result, proto.digits)} {proto.unit}
              </strong>
              {proto.alt && (
                <span className="text-muted">
                  {' '}
                  = {fmt(result * proto.alt.factor, proto.alt.digits)} {proto.alt.unit}
                </span>
              )}
            </li>
          </ul>
        </div>

        {/* ───── График ───── */}
        {kin ? (
          <KineticPlot s={m.s} a0={a0} cStd={m.cStd} rStd={rStd} rSample={rSample} tNow={tSec} />
        ) : (
          <CalibrationPlot s={m.s} cMax={m.cMax} cStd={m.cStd} noStd={Boolean(cfg.noStd)} conc={conc} rSample={rSample} linMax={proto.linearMax} unit={proto.unit} />
        )}
      </div>
    </VizFrame>
  );
}

/* ═══════════════════ Калибрационна права (крайна точка) ═══════════════════ */
function CalibrationPlot({ s, cMax, cStd, noStd, conc, rSample, linMax, unit }: { s: number; cMax: number; cStd: number; noStd: boolean; conc: number; rSample: number; linMax: number; unit: string }) {
  const W = 560;
  const H = 250;
  const L = 52;
  const R = 16;
  const Tp = 16;
  const B = 44;
  const xMax = cMax;
  const aMax = Math.max(absorbance(s, xMax, linMax), 0.1) * 1.08;
  const px = (c: number) => L + (c / xMax) * (W - L - R);
  const py = (a: number) => Tp + (1 - a / aMax) * (H - Tp - B);
  const pts: string[] = [];
  const steps = 60;
  for (let i = 0; i <= steps; i++) {
    const c = (i / steps) * xMax;
    pts.push(`${px(c).toFixed(1)},${py(absorbance(s, c, linMax)).toFixed(1)}`);
  }
  const aStdv = absorbance(s, cStd, linMax);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * xMax);
  return (
    <div className="rounded-xl border border-line bg-surface p-4">
      <p className="!m-0 text-sm font-bold text-ink">{noStd ? 'Пропорционалност и линейност (изчисление с фактор)' : 'Калибрация с един стандарт и линейност'}</p>
      <svg viewBox={`0 0 ${W} ${H}`} className="viz-svg mx-auto mt-1 block h-auto w-full max-w-[640px]" role="img" aria-label="Абсорбция спрямо концентрация: права линия през началото до границата на линейност">
        <rect x={px(0)} y={Tp} width={px(Math.min(linMax, xMax)) - px(0)} height={H - Tp - B} style={{ fill: 'var(--accent)', opacity: 0.07 }} />
        {[0, 0.25, 0.5, 0.75, 1].map((f) => (
          <g key={f}>
            <line x1={L} x2={W - R} y1={py(f * aMax)} y2={py(f * aMax)} stroke="var(--v-grid)" />
            <Txt x={L - 6} y={py(f * aMax) + 4} anchor="end" size={10} color="var(--v-soft)">
              {fmt(f * aMax, 2)}
            </Txt>
          </g>
        ))}
        {ticks.map((c) => (
          <Txt key={c} x={px(c)} y={H - B + 16} anchor="middle" size={10} color="var(--v-soft)">
            {fmt(c, c < 10 ? 1 : 0)}
          </Txt>
        ))}
        <line x1={L} x2={W - R} y1={H - B} y2={H - B} stroke="var(--v-soft)" />
        <line x1={L} x2={L} y1={Tp} y2={H - B} stroke="var(--v-soft)" />
        <polyline points={pts.join(' ')} fill="none" stroke="var(--v-dye-bound)" strokeWidth={2.5} />
        {linMax < xMax && (
          <>
            <line x1={px(linMax)} x2={px(linMax)} y1={Tp} y2={H - B} stroke="var(--warn)" strokeDasharray="4 4" />
            <Txt x={px(linMax) + 4} y={Tp + 12} size={10} color="var(--warn)" weight={700}>
              край на линейността
            </Txt>
          </>
        )}
        {!noStd && (
          <g>
            <line x1={px(cStd)} x2={px(cStd)} y1={py(aStdv)} y2={H - B} stroke="var(--v-soft)" strokeDasharray="3 4" />
            <circle cx={px(cStd)} cy={py(aStdv)} r={5} fill="var(--surface)" stroke="var(--v-dye-bound)" strokeWidth={2.2} />
            <Txt x={px(cStd) + 8} y={py(aStdv) - 6} size={10} color="var(--v-soft)" weight={700} halo>
              стандарт
            </Txt>
          </g>
        )}
        <line x1={px(conc)} x2={px(conc)} y1={py(rSample)} y2={H - B} stroke="var(--accent)" strokeDasharray="4 4" />
        <line x1={L} x2={px(conc)} y1={py(rSample)} y2={py(rSample)} stroke="var(--accent)" strokeDasharray="4 4" />
        <circle cx={px(conc)} cy={py(rSample)} r={6} fill="var(--accent)" stroke="var(--surface)" strokeWidth={2} />
        <Txt x={(L + W - R) / 2} y={H - 8} anchor="middle" size={11} color="var(--v-soft)" weight={600}>
          концентрация ({unit}) – условно
        </Txt>
        <g transform={`rotate(-90 12 ${(Tp + H - B) / 2})`}>
          <Txt x={12} y={(Tp + H - B) / 2} anchor="middle" size={11} color="var(--v-soft)" weight={600}>
            абсорбция A
          </Txt>
        </g>
      </svg>
      <p className="!m-0 mt-1 text-xs text-muted">
        {noStd ? 'Фабричният фактор в листовката предполага, че A е пропорционална на c през началото на координатната система – вярно само в ' : 'С един стандарт се приема, че A е пропорционална на c през началото на координатната система – вярно само в '}
        <strong>линейния обхват</strong>. Над него правата се огъва, затова пробата се разрежда.
      </p>
    </div>
  );
}

/* ═══════════════════ Кинетика: A спрямо t ═══════════════════ */
function KineticPlot({ a0, rStd, rSample, tNow }: { s: number; a0: number; cStd: number; rStd: number; rSample: number; tNow: number }) {
  const W = 560;
  const H = 260;
  const L = 52;
  const R = 16;
  const Tp = 16;
  const B = 44;
  const tMax = 120;
  const aLo = Math.max(0.2, a0 - Math.max(rStd, rSample, 0.1) * 2 - 0.05);
  const aHi = a0 + 0.05;
  const px = (t: number) => L + (t / tMax) * (W - L - R);
  const py = (a: number) => Tp + (1 - (a - aLo) / (aHi - aLo)) * (H - Tp - B);
  const line = (r: number) => `${px(0)},${py(a0)} ${px(tMax)},${py(Math.max(aLo, a0 - r * 2))}`;
  const aAt = (r: number, t: number) => a0 - (r * t) / 60;
  return (
    <div className="rounded-xl border border-line bg-surface p-4">
      <p className="!m-0 text-sm font-bold text-ink">Кинетика: промяна на абсорбцията във времето</p>
      <svg viewBox={`0 0 ${W} ${H}`} className="viz-svg mx-auto mt-1 block h-auto w-full max-w-[640px]" role="img" aria-label="Абсорбция спрямо време – намаляваща права за стандарта и пробата с отчитания при 30 и 90 секунди">
        <rect x={px(30)} y={Tp} width={px(90) - px(30)} height={H - Tp - B} style={{ fill: 'var(--accent)', opacity: 0.08 }} />
        {[0, 0.25, 0.5, 0.75, 1].map((f) => {
          const a = aLo + f * (aHi - aLo);
          return (
            <g key={f}>
              <line x1={L} x2={W - R} y1={py(a)} y2={py(a)} stroke="var(--v-grid)" />
              <Txt x={L - 6} y={py(a) + 4} anchor="end" size={10} color="var(--v-soft)">
                {fmt(a, 2)}
              </Txt>
            </g>
          );
        })}
        {[0, 30, 60, 90, 120].map((t) => (
          <Txt key={t} x={px(t)} y={H - B + 16} anchor="middle" size={10} color="var(--v-soft)">
            {t}
          </Txt>
        ))}
        <line x1={L} x2={W - R} y1={H - B} y2={H - B} stroke="var(--v-soft)" />
        <line x1={L} x2={L} y1={Tp} y2={H - B} stroke="var(--v-soft)" />
        <polyline points={`${px(0)},${py(a0)} ${px(tMax)},${py(a0)}`} fill="none" stroke="var(--v-soft)" strokeWidth={2} strokeDasharray="5 4" />
        <polyline points={line(rStd)} fill="none" stroke="var(--v-hapten)" strokeWidth={2.4} />
        <polyline points={line(rSample)} fill="none" stroke="var(--v-dye-bound)" strokeWidth={2.6} />
        {[30, 90].map((t, i) => (
          <g key={t}>
            <line x1={px(t)} x2={px(t)} y1={Tp} y2={H - B} stroke="var(--v-soft)" strokeDasharray="3 4" />
            <Txt x={px(t)} y={Tp + 10} anchor="middle" size={10} color="var(--v-soft)" weight={700} halo>
              A{i === 0 ? '₁' : '₂'}
            </Txt>
            <circle cx={px(t)} cy={py(aAt(rSample, t))} r={4.5} fill="var(--v-dye-bound)" stroke="var(--surface)" strokeWidth={1.6} />
            <circle cx={px(t)} cy={py(aAt(rStd, t))} r={4.5} fill="var(--v-hapten)" stroke="var(--surface)" strokeWidth={1.6} />
          </g>
        ))}
        <line x1={px(tNow)} x2={px(tNow)} y1={Tp} y2={H - B} stroke="var(--accent)" strokeWidth={2} />
        <Txt x={L + 10} y={H - B - 42} size={10} color="var(--v-soft)" weight={700} halo>
          бланк (пунктир)
        </Txt>
        <Txt x={L + 10} y={H - B - 28} size={10} color="var(--v-hapten)" weight={700} halo>
          стандарт
        </Txt>
        <Txt x={L + 10} y={H - B - 14} size={10} color="var(--v-dye-bound)" weight={700} halo>
          проба
        </Txt>
        <Txt x={(L + W - R) / 2} y={H - 8} anchor="middle" size={11} color="var(--v-soft)" weight={600}>
          време след смесване (s)
        </Txt>
        <g transform={`rotate(-90 12 ${(Tp + H - B) / 2})`}>
          <Txt x={12} y={(Tp + H - B) / 2} anchor="middle" size={11} color="var(--v-soft)" weight={600}>
            абсорбция A (340 nm)
          </Txt>
        </g>
      </svg>
      <p className="!m-0 mt-1 text-xs text-muted">
        Колкото повече урея в пробата, толкова по-бързо се изразходва NADH и толкова по-голям е спадът <strong>A₁ − A₂</strong> между двете отчитания. Резултатът се получава от съотношението на спадовете на пробата и на стандарта.
      </p>
    </div>
  );
}
