/**
 * Работни протоколи на фотометричните методи – данните са от листовките (инструкциите) на реактивите,
 * използвани в лабораторията (BioSystems; Gesan, дистрибутор APR OOD). Текстовете са преразказани със собствени думи.
 * Стойностите на абсорбциите в изчислителите са УСЛОВНИ (за упражнение); обемите, дължините на вълната,
 * формулите, коефициентите и референтните интервали следват листовките. Листовката на конкретната партида е водеща.
 */

export interface CalcInput {
  key: string;
  label: string;
  def: number;
  min: number;
  max: number;
  step: number;
  /** Брой знаци след запетаята при показване. */
  digits?: number;
  hint?: string;
  /** Показва се като превключвател (0 / 1) вместо плъзгач. */
  toggle?: boolean;
}

export interface ProtocolVariant {
  name: string;
  columns: string[];
  rows: { label: string; cells: string[] }[];
  steps: string[];
}

export interface RefRow {
  label: string;
  low: number;
  high: number;
  /** Текст на интервала с единици, както е в листовката. */
  text: string;
}

export interface AssayProtocol {
  id: string;
  heading: string;
  product: string;
  kind: 'end-point' | 'kinetic';
  wavelength: string;
  temperature: string;
  time: string;
  variants: ProtocolVariant[];
  /** Формула, както се чете в листовката. */
  formula: string;
  inputs: CalcInput[];
  compute: (v: Record<string, number>) => number;
  /** Основна единица на резултата (като в листовката). */
  unit: string;
  digits: number;
  alt?: { unit: string; factor: number; digits: number };
  reference: RefRow[];
  /** Горна граница на линейност в основната единица. */
  linearMax: number;
  linearText: string;
  /** Допълнителни данни от листовката (чувствителност, стабилност, интерференции …). */
  facts: { label: string; value: string }[];
  note?: string;
}

const NOTE_VOLUMES =
  'Обемите са по печатната листовка. Лабораторията може да работи с адаптирани (напр. намалени) обеми за своя фотометър – вж. вътрешната процедура.';

/* ───────────────────────── Желязо – Ferrozine (BioSystems, Ref 11509) ───────────────────────── */
const iron: AssayProtocol = {
  id: 'zhelyazo',
  heading: 'Желязо – ферозин (BioSystems)',
  product: 'BioSystems · Желязо-Ферозин · Ref 11509 (4 × 50 mL)',
  kind: 'end-point',
  wavelength: '560 ± 20 nm',
  temperature: 'стайна температура',
  time: '5 min',
  variants: [
    {
      name: 'Ръчна процедура',
      columns: ['Бланк на реактива', 'Празна проба', 'Проба', 'Стандарт'],
      rows: [
        { label: 'Дестилирана вода', cells: ['200 µL', '–', '–', '–'] },
        { label: 'Проба', cells: ['–', '200 µL', '200 µL', '–'] },
        { label: 'Стандарт за желязо (S)', cells: ['–', '–', '–', '200 µL'] },
        { label: 'Реактив A', cells: ['–', '1,0 mL', '–', '–'] },
        { label: 'Работен реактив (A + B)', cells: ['1,0 mL', '–', '1,0 mL', '1,0 mL'] },
      ],
      steps: [
        'Доведете реактива до стайна температура.',
        'Дозирайте по таблицата във всяка епруветка.',
        'Разбъркайте добре и оставете епруветките 5 min при стайна температура.',
        'Отчетете абсорбцията на „празната проба“ при 560 nm срещу дестилирана вода.',
        'Отчетете абсорбцията на пробата и на стандарта при 560 nm срещу бланка на реактива.',
      ],
    },
  ],
  formula: 'C(проба) = (A проба − A празна проба) / A стандарт × C стандарт',
  inputs: [
    { key: 'aSample', label: 'A проба', def: 0.15, min: 0, max: 1.2, step: 0.005, digits: 3 },
    { key: 'aBlankSample', label: 'A празна проба', def: 0.01, min: 0, max: 0.2, step: 0.005, digits: 3, hint: 'Собствен цвят на серума – без ферозин.' },
    { key: 'aStd', label: 'A стандарт', def: 0.175, min: 0.05, max: 0.6, step: 0.005, digits: 3 },
  ],
  compute: (v) => ((v.aSample - v.aBlankSample) / v.aStd) * 200,
  unit: 'µg/dL',
  digits: 0,
  alt: { unit: 'µmol/L', factor: 0.1791, digits: 1 },
  reference: [
    { label: 'Мъже', low: 65, high: 175, text: '65–175 µg/dL (11,6–31,3 µmol/L)' },
    { label: 'Жени', low: 50, high: 170, text: '50–170 µg/dL (9,0–30,4 µmol/L)' },
  ],
  linearMax: 1000,
  linearText: 'до 1000 µg/dL (179 µmol/L); при по-високи стойности – разреждане 1:2 с дестилирана вода и умножаване по 2',
  facts: [
    { label: 'Стандарт', value: '200 µg/dL (35,8 µmol/L), воден' },
    { label: 'Граница на откриване', value: '4 µg/dL (0,71 µmol/L)' },
    { label: 'Чувствителност', value: '88 mA·dL/mg = 4,86 mA·L/µmol' },
    { label: 'Стабилност на пробата', value: 'желязото в серума е стабилно 7 дни при 2–8 °C' },
    { label: 'Работен реактив', value: 'стабилен 6 месеца при 2–8 °C' },
    { label: 'Влошаване на реактива', value: 'частици/помътняване; A на празна проба над 0,050 при 560 nm' },
  ],
  note: NOTE_VOLUMES,
};

/* ───────────────────────── Калций – Arsenazo III (BioSystems, Ref 11570/11571) ───────────────────────── */
const calcium: AssayProtocol = {
  id: 'kaltsii',
  heading: 'Калций – арсеназо III (BioSystems)',
  product: 'BioSystems · Калций-Арсеназо III · Ref 11570 / 11571',
  kind: 'end-point',
  wavelength: '650 ± 20 nm',
  temperature: 'стайна температура',
  time: '2 min',
  variants: [
    {
      name: 'Ръчна процедура',
      columns: ['Празна проба', 'Стандарт', 'Проба'],
      rows: [
        { label: 'Стандарт за калций (S)', cells: ['–', '15 µL', '–'] },
        { label: 'Проба', cells: ['–', '–', '15 µL'] },
        { label: 'Реактив (A)', cells: ['1,0 mL', '1,0 mL', '1,0 mL'] },
      ],
      steps: [
        'Доведете реактива до стайна температура.',
        'Дозирайте по таблицата.',
        'Разбъркайте добре и оставете епруветките 2 min при стайна температура.',
        'Отчетете абсорбцията на стандарта и на пробата при 650 nm срещу празната проба. Цветът е стабилен поне 1 час.',
      ],
    },
  ],
  formula: 'C(проба) = A проба / A стандарт × C стандарт × фактор на разреждане',
  inputs: [
    { key: 'aSample', label: 'A проба', def: 0.52, min: 0, max: 1.6, step: 0.005, digits: 3 },
    { key: 'aStd', label: 'A стандарт', def: 0.56, min: 0.1, max: 1.2, step: 0.005, digits: 3 },
    { key: 'dil', label: 'Фактор на разреждане', def: 1, min: 1, max: 2, step: 1, digits: 0, hint: '1 – серум/плазма; 2 – урина, разредена 1:2.' },
  ],
  compute: (v) => (v.aSample / v.aStd) * 10 * v.dil,
  unit: 'mg/dL',
  digits: 2,
  alt: { unit: 'mmol/L', factor: 0.2495, digits: 2 },
  reference: [
    { label: 'Серум/плазма', low: 8.6, high: 10.3, text: '8,6–10,3 mg/dL (2,15–2,58 mmol/L)' },
  ],
  linearMax: 18,
  linearText: 'до 18 mg/dL (4,5 mmol/L); при по-високи стойности – разреждане 1:2 с дестилирана вода',
  facts: [
    { label: 'Стандарт', value: 'калций 10 mg/dL (2,5 mmol/L) + магнезий 2 mg/dL, воден' },
    { label: 'Със стандарта от комплекта', value: 'серум/плазма: A проба / A стандарт × 10 = mg/dL (× 2,5 = mmol/L); урина (1:2): × 20 mg/dL или × 5 mmol/L' },
    { label: 'Урина (24 h)', value: 'референтно 100–300 mg/24 h (2,5–7,5 mmol/24 h); пробата е подкиселена и разредена 1:2' },
    { label: 'Граница на откриване', value: '0,2 mg/dL (0,05 mmol/L)' },
    { label: 'Чувствителност', value: '56 mA·dL/mg = 224 mA·L/mmol' },
    { label: 'Влошаване на реактива', value: 'частици/помътняване; A на празна проба над 0,550 при 650 nm' },
  ],
  note: NOTE_VOLUMES,
};

/* ───────────────────────── Общ билирубин – Jendrassik–Gróf (Gesan, Ref 1600550) ───────────────────────── */
const bilirubin: AssayProtocol = {
  id: 'bilirubin',
  heading: 'Общ билирубин – Jendrassik–Gróf (Gesan)',
  product: 'Gesan · Total Bilirubin LR liquid reagent · Ref 1600550 (дистрибутор APR OOD)',
  kind: 'end-point',
  wavelength: '570 (550–580) nm',
  temperature: '37 °C',
  time: '5 min (при биреактивната процедура – 2 × 5 min)',
  variants: [
    {
      name: 'Моно-реактив („sample starter“)',
      columns: ['Бланк (EBC)', 'Проба (EC)'],
      rows: [
        { label: 'Работен реактив (R1 + R2)', cells: ['1500 µL', '1500 µL'] },
        { label: 'Дестилирана вода', cells: ['100 µL', '–'] },
        { label: 'Проба', cells: ['–', '100 µL'] },
      ],
      steps: [
        'Пригответе моно-реактива: съдържанието на R2 се прибавя към R1 (за малки количества – 1 mL R2 към 4 mL R1).',
        'Дозирайте по таблицата, разбъркайте и инкубирайте 5 min при 37 °C.',
        'Измерете абсорбцията на пробата (EC) и на бланка (EBC) при 570 nm срещу дестилирана вода.',
      ],
    },
    {
      name: 'Биреактив („substrate starter“)',
      columns: ['Бланк (EBC)', 'Проба (EC)'],
      rows: [
        { label: 'Реактив R1', cells: ['1200 µL', '1200 µL'] },
        { label: 'Дестилирана вода', cells: ['100 µL', '–'] },
        { label: 'Проба', cells: ['–', '100 µL'] },
        { label: 'След 5 min при 37 °C – реактив R2', cells: ['300 µL', '300 µL'] },
      ],
      steps: [
        'Дозирайте R1 и пробата (или водата за бланка), разбъркайте и инкубирайте 5 min при 37 °C.',
        'Добавете R2, разбъркайте и инкубирайте още 5 min при 37 °C.',
        'Измерете EC и EBC при 570 nm срещу дестилирана вода.',
      ],
    },
  ],
  formula: 'Общ билирубин [mg/dL] = (EC − EBC) × 14,5      [µmol/L] = (EC − EBC) × 248',
  inputs: [
    { key: 'ec', label: 'A проба (EC)', def: 0.062, min: 0, max: 1.8, step: 0.002, digits: 3 },
    { key: 'ebc', label: 'A бланк (EBC)', def: 0.004, min: 0, max: 0.1, step: 0.001, digits: 3 },
  ],
  compute: (v) => (v.ec - v.ebc) * 14.5,
  unit: 'mg/dL',
  digits: 2,
  alt: { unit: 'µmol/L', factor: 17.1, digits: 1 },
  reference: [{ label: 'Възрастни', low: 0.3, high: 1.2, text: '0,3–1,2 mg/dL (5,1–17,1 µmol/L)' }],
  linearMax: 25,
  linearText: 'до 25 mg/dL; при по-високи стойности – разреждане с физиологичен разтвор и умножаване по фактора',
  facts: [
    { label: 'Преобразуване', value: 'mg/dL × 17,1 = µmol/L' },
    { label: 'Чувствителност (праг)', value: '0,04 mg/dL' },
    { label: 'Проба', value: 'серум или EDTA-Na₂ плазма; без хемолиза и липемия; да се пази от светлина и топлина' },
    { label: 'Интерференции (без влияние)', value: 'триглицериди < 200 mg/dL и хемоглобин < 500 mg/dL' },
    { label: 'Реактиви', value: 'съхранение 15–25 °C; след отваряне R1 и R2 са стабилни 90 дни; работният реактив – 14 дни' },
    { label: 'Сравнение с друг метод', value: 'r = 0,99; y = 1,0077x + 0,034' },
  ],
  note: NOTE_VOLUMES,
};

/* ───────────────────────── Магнезий – Xylidyl Blue (Ref E11797) ───────────────────────── */
const magnesium: AssayProtocol = {
  id: 'magnezii',
  heading: 'Магнезий – ксилидилово синьо',
  product: 'Magnesium LR liquid reagent · Ref E11797 (произв. BioSystems, дистрибутор APR OOD)',
  kind: 'end-point',
  wavelength: '520 (500–550) nm',
  temperature: '37 °C (работна); инкубация по таблицата – стайна температура',
  time: '2 min',
  variants: [
    {
      name: 'Моно-реактив („sample starter“)',
      columns: ['Бланк', 'Стандарт', 'Проба'],
      rows: [
        { label: 'Работен реактив (R1 + R2)', cells: ['1000 µL', '1000 µL', '1000 µL'] },
        { label: 'Дестилирана вода', cells: ['10 µL', '–', '–'] },
        { label: 'Проба', cells: ['–', '–', '10 µL'] },
        { label: 'Стандарт', cells: ['–', '10 µL', '–'] },
      ],
      steps: [
        'Пригответе работния реактив (R1 + R2).',
        'Дозирайте по таблицата, разбъркайте и инкубирайте 2 min.',
        'Измерете абсорбцията на пробата и на стандарта срещу бланка. Оцветяването е стабилно поне 1 час.',
      ],
    },
  ],
  formula: 'Mg = A проба / A стандарт × C стандарт',
  inputs: [
    { key: 'aSample', label: 'A проба', def: 0.28, min: 0, max: 1.2, step: 0.005, digits: 3 },
    { key: 'aStd', label: 'A стандарт', def: 0.3, min: 0.05, max: 1.2, step: 0.005, digits: 3 },
  ],
  compute: (v) => (v.aSample / v.aStd) * 2,
  unit: 'mg/dL',
  digits: 2,
  alt: { unit: 'mmol/L', factor: 0.41, digits: 2 },
  reference: [
    { label: 'Серум/плазма', low: 1.7, high: 2.4, text: '1,7–2,4 mg/dL (0,70–0,98 mmol/L)' },
  ],
  linearMax: 4,
  linearText: 'до 4 mg/dL; при по-високи стойности – разреждане с физиологичен разтвор и умножаване по фактора',
  facts: [
    { label: 'Стандарт', value: 'общ за Ca/Mg: калций 10 mg/dL, магнезий 2 mg/dL' },
    { label: 'Урина (24 h)', value: 'референтно 73–122 mg/24 h; пробата се разрежда 1:4' },
    { label: 'Аналитична чувствителност', value: '0,11 mg/dL' },
    { label: 'Интерференции (без влияние)', value: 'билирубин < 20 mg/dL, триглицериди < 375 mg/dL, хемоглобин < 50 mg/dL' },
    { label: 'Антикоагулант', value: 'EDTA не се използва; магнезият в пробата е стабилен 10 дни при 2–8 °C' },
    { label: 'Реактиви', value: 'съхранение 2–8 °C; след отваряне – 90 дни; R1 + R2 – 15 дни; влошаване: A над 0,575 при 520 nm' },
  ],
  note: NOTE_VOLUMES,
};

/* ───────────────────────── Фосфор – молибдат, UV (Ref 11508) ───────────────────────── */
const phosphorus: AssayProtocol = {
  id: 'fosfor',
  heading: 'Неорганичен фосфор – молибдат, UV',
  product: 'Phosphorous LR liquid reagent · Ref 11508 (произв. BioSystems, дистрибутор APR OOD)',
  kind: 'end-point',
  wavelength: '340 (320–360) nm',
  temperature: '37 °C',
  time: '5 min',
  variants: [
    {
      name: 'Моно-реактив („sample starter“)',
      columns: ['R бланк', 'Стандарт', 'Проба', 'S бланк'],
      rows: [
        { label: 'Работен реактив (R1 + R2)', cells: ['1,0 mL', '1,0 mL', '1,0 mL', '–'] },
        { label: 'Дестилирана вода', cells: ['10 µL', '–', '–', '–'] },
        { label: 'Проба', cells: ['–', '–', '10 µL', '10 µL'] },
        { label: 'Реактив R1', cells: ['–', '–', '–', '1,0 mL'] },
        { label: 'Стандарт', cells: ['–', '10 µL', '–', '–'] },
      ],
      steps: [
        'Дозирайте по таблицата и разбъркайте.',
        'Инкубирайте 5 min при 37 °C.',
        'Измерете абсорбцията на S бланка, на пробата и на стандарта срещу реагентния бланк (R бланк).',
      ],
    },
  ],
  formula: 'P = (A проба − A S бланк) / A стандарт × C стандарт',
  inputs: [
    { key: 'aSample', label: 'A проба', def: 0.21, min: 0, max: 1.6, step: 0.005, digits: 3 },
    { key: 'aSblank', label: 'A S бланк', def: 0.02, min: 0, max: 0.3, step: 0.005, digits: 3, hint: 'Собствено поглъщане на пробата в R1 – без молибдат.' },
    { key: 'aStd', label: 'A стандарт', def: 0.24, min: 0.05, max: 1, step: 0.005, digits: 3 },
  ],
  compute: (v) => ((v.aSample - v.aSblank) / v.aStd) * 5,
  unit: 'mg/dL',
  digits: 2,
  alt: { unit: 'mmol/L', factor: 0.3229, digits: 2 },
  reference: [
    { label: 'Възрастни', low: 2.5, high: 4.5, text: '2,5–4,5 mg/dL' },
    { label: 'Деца', low: 4.0, high: 7.0, text: '4,0–7,0 mg/dL' },
  ],
  linearMax: 20,
  linearText: 'до 20 mg/dL; при по-високи стойности – разреждане с физиологичен разтвор и умножаване по фактора',
  facts: [
    { label: 'Стандарт', value: '5 mg/dL (1,61 mmol/L)' },
    { label: 'Преобразуване', value: 'mg/dL × 0,32 = mmol/L' },
    { label: 'Чувствителност', value: '48 mA·dL/mg = 149 mA·L/mmol' },
    { label: 'Граница на откриване', value: '0,13 mg/dL = 0,042 mmol/L' },
    { label: 'Проба', value: 'нехемолизиран серум, хепаринова плазма или урина; стабилна 7 дни при 2–8 °C' },
    { label: 'Интерференции (без влияние)', value: 'билирубин < 20 mg/dL, триглицериди < 10 g/L, хемоглобин < 10 g/L' },
    { label: 'Реактиви', value: 'съхранение 15–25 °C; R1 + R2 (7 mL + 3 mL) – 12 месеца; влошаване: A над 0,500 при 340 nm' },
  ],
  note: NOTE_VOLUMES,
};

/* ───────────────────────── Глюкоза – GOD-POD (BioSystems, Ref 11503) ───────────────────────── */
const glucose: AssayProtocol = {
  id: 'glyukoza',
  heading: 'Глюкоза – GOD-POD (BioSystems)',
  product: 'BioSystems · Глюкоза (глюкозо-оксидаза/пероксидаза) · Ref 11503 и др.',
  kind: 'end-point',
  wavelength: '500 ± 20 nm',
  temperature: '37 °C',
  time: '10 min',
  variants: [
    {
      name: 'Ръчна процедура',
      columns: ['Празна проба', 'Стандарт', 'Проба'],
      rows: [
        { label: 'Стандарт за глюкоза (S)', cells: ['–', '10 µL', '–'] },
        { label: 'Проба', cells: ['–', '–', '10 µL'] },
        { label: 'Реактив (A)', cells: ['1,0 mL', '1,0 mL', '1,0 mL'] },
      ],
      steps: [
        'Доведете реактива до стайна температура.',
        'Дозирайте по таблицата.',
        'Разбъркайте добре и инкубирайте 10 min при 37 °C.',
        'Отчетете абсорбцията на стандарта и на пробата при 500 nm срещу празната проба. Цветът е стабилен поне 2 часа.',
      ],
    },
  ],
  formula: 'C(проба) = A проба / A стандарт × C стандарт',
  inputs: [
    { key: 'aSample', label: 'A проба', def: 0.36, min: 0, max: 2, step: 0.005, digits: 3 },
    { key: 'aStd', label: 'A стандарт', def: 0.4, min: 0.05, max: 1.2, step: 0.005, digits: 3 },
  ],
  compute: (v) => (v.aSample / v.aStd) * 100,
  unit: 'mg/dL',
  digits: 0,
  alt: { unit: 'mmol/L', factor: 0.0555, digits: 2 },
  reference: [
    { label: 'Деца и възрастни (серум/плазма)', low: 70, high: 105, text: '70–105 mg/dL (3,89–5,83 mmol/L)' },
    { label: 'Доносени новородени', low: 30, high: 90, text: '30–90 mg/dL (1,67–5,00 mmol/L)' },
    { label: 'Недоносени новородени', low: 25, high: 80, text: '25–80 mg/dL (1,39–4,44 mmol/L)' },
  ],
  linearMax: 500,
  linearText: 'до 500 mg/dL (27,5 mmol/L); при по-високи стойности – разреждане 1:4 с дестилирана вода',
  facts: [
    { label: 'Стандарт', value: 'общ за глюкоза/урея/креатинин: глюкоза 100 mg/dL (5,55 mmol/L)' },
    { label: 'Със стандарта от комплекта', value: 'A проба / A стандарт × 100 = mg/dL; × 5,55 = mmol/L' },
    { label: 'Чувствителност', value: '4 mA·dL/mg = 0,22 mA·L/mmol' },
    { label: 'Граница на откриване', value: '0,23 mg/dL (0,0126 mmol/L)' },
    { label: 'Проба', value: 'серум/плазма, бързо отделени от еритроцитите; стабилна 5 дни при 2–8 °C' },
    { label: 'Възможно влияние', value: 'хемоглобин > 3 g/L, липемия (триглицериди > 1,25 g/L), билирубин около 10 mg/dL' },
  ],
  note: NOTE_VOLUMES,
};

/* ───────────────────────── Общ белтък – биурет (Gesan, Ref 4500650) ───────────────────────── */
const totalProtein: AssayProtocol = {
  id: 'obsht-beltak',
  heading: 'Общ белтък – биурет (Gesan)',
  product: 'Gesan · Total Protein LR liquid reagent · Ref 4500650 / 4506100 (дистрибутор APR OOD)',
  kind: 'end-point',
  wavelength: '540 (530–570) nm',
  temperature: '37 °C (или 15–25 °C)',
  time: '10 min',
  variants: [
    {
      name: 'Ръчна процедура',
      columns: ['Бланк', 'Стандарт', 'Проба'],
      rows: [
        { label: 'Реактив R1', cells: ['1000 µL', '1000 µL', '1000 µL'] },
        { label: 'Дестилирана вода', cells: ['10 µL', '–', '–'] },
        { label: 'Проба', cells: ['–', '–', '10 µL'] },
        { label: 'Стандарт', cells: ['–', '10 µL', '–'] },
      ],
      steps: [
        'Дозирайте по таблицата и разбъркайте.',
        'Инкубирайте 10 min при 37 °C (или при 15–25 °C).',
        'Отчетете абсорбцията на пробата и на стандарта срещу бланка при 540 nm.',
      ],
    },
  ],
  formula: 'Общ белтък [g/dL] = A проба / A стандарт × C стандарт',
  inputs: [
    { key: 'aSample', label: 'A проба', def: 0.28, min: 0, max: 0.9, step: 0.005, digits: 3 },
    { key: 'aStd', label: 'A стандарт', def: 0.2, min: 0.05, max: 0.8, step: 0.005, digits: 3 },
    { key: 'cStd', label: 'C стандарт (g/dL)', def: 5, min: 2, max: 10, step: 0.1, digits: 1, hint: 'Взема се от етикета/сертификата на стандарта.' },
  ],
  compute: (v) => (v.aSample / v.aStd) * v.cStd,
  unit: 'g/dL',
  digits: 1,
  alt: { unit: 'g/L', factor: 10, digits: 0 },
  reference: [{ label: 'Серум/плазма', low: 6.6, high: 8.3, text: '6,6–8,3 g/dL (66–83 g/L)' }],
  linearMax: 10,
  linearText: 'до 10 g/dL; при по-високи стойности – разреждане с физиологичен разтвор и умножаване по фактора',
  facts: [
    { label: 'Праг на чувствителност', value: '0,5 g/dL' },
    { label: 'Проба', value: 'серум или хепаринова плазма, без хемолиза и липемия; стабилна 7 дни при 15–25 °C или 30 дни при 2–8 °C' },
    { label: 'Интерференции (без влияние)', value: 'билирубин < 30 mg/dL, хемоглобин < 500 mg/dL' },
    { label: 'Реактив', value: 'течен, готов; съхранение 15–25 °C; стабилен до срока на годност, ако не се замърсява' },
    { label: 'Сравнение с друг метод', value: 'r = 0,94; y = 0,9445x + 0,755' },
  ],
  note: NOTE_VOLUMES,
};

/* ───────────────────────── Пикочна киселина – Uricase-POD-PAP (Ref 11521) ───────────────────────── */
const uricAcid: AssayProtocol = {
  id: 'pikochna-kiselina',
  heading: 'Пикочна киселина – уриказа/пероксидаза',
  product: 'Uric Acid LR liquid reagent · Ref 11521 / 11821 (произв. BioSystems, дистрибутор APR OOD)',
  kind: 'end-point',
  wavelength: '520 nm',
  temperature: '37 °C',
  time: '5 min',
  variants: [
    {
      name: 'Ръчна процедура',
      columns: ['Бланк', 'Стандарт', 'Проба'],
      rows: [
        { label: 'Работен реактив', cells: ['1000 µL', '1000 µL', '1000 µL'] },
        { label: 'Дестилирана вода', cells: ['25 µL', '–', '–'] },
        { label: 'Проба', cells: ['–', '–', '25 µL'] },
        { label: 'Стандарт', cells: ['–', '25 µL', '–'] },
      ],
      steps: [
        'Темперирайте реактива до 15–25 °C преди употреба.',
        'Дозирайте по таблицата, разбъркайте и инкубирайте 5 min при 37 °C.',
        'Измерете абсорбцията на пробата и на стандарта срещу бланка при 520 nm.',
      ],
    },
  ],
  formula: 'Пикочна киселина = A проба / A стандарт × C стандарт',
  inputs: [
    { key: 'aSample', label: 'A проба', def: 0.15, min: 0, max: 1, step: 0.005, digits: 3 },
    { key: 'aStd', label: 'A стандарт', def: 0.2, min: 0.05, max: 0.8, step: 0.005, digits: 3 },
    { key: 'dil', label: 'Фактор на разреждане', def: 1, min: 1, max: 10, step: 1, digits: 0, hint: '1 – серум/плазма; 10 – урина, разредена 1:10.' },
  ],
  compute: (v) => (v.aSample / v.aStd) * 6 * v.dil,
  unit: 'mg/dL',
  digits: 1,
  alt: { unit: 'µmol/L', factor: 59.48, digits: 0 },
  reference: [
    { label: 'Жени', low: 2.6, high: 6.0, text: '2,6–6,0 mg/dL (143–357 µmol/L)' },
    { label: 'Мъже', low: 3.5, high: 7.2, text: '3,5–7,2 mg/dL (208–428 µmol/L)' },
  ],
  linearMax: 25,
  linearText: 'до 25 mg/dL (1487 µmol/L); при по-високи стойности – разреждане с дестилирана вода и умножаване по фактора',
  facts: [
    { label: 'Стандарт', value: '357 µmol/L (= 6 mg/dL)' },
    { label: 'Урина (24 h)', value: 'референтно 250–750 mg/24 h (1,49–4,46 mmol/24 h); пробата се разрежда 1:10' },
    { label: 'Чувствителност', value: '33,3 mA·dL/mg = 0,56 mA·L/µmol' },
    { label: 'Граница на откриване', value: '0,02 mg/dL = 1,19 µmol/L' },
    { label: 'Проба', value: 'серум или хепаринова плазма без хемолиза; стабилна 7 дни при 2–8 °C и 6 месеца при −20 °C' },
    { label: 'Интерференции (без влияние)', value: 'билирубин < 25 mg/dL, триглицериди < 800 mg/dL, хемоглобин < 20 mg/dL; липемичните проби завишават резултата' },
    { label: 'Реактив', value: 'съхранение 2–8 °C; влошаване: A на реактива над 0,200 при 520 nm' },
  ],
  note: NOTE_VOLUMES,
};

/* ───────────────────────── Креатинин – Jaffé, кинетичен (BioSystems, Ref 11502) ───────────────────────── */
const creatinine: AssayProtocol = {
  id: 'kreatinin',
  heading: 'Креатинин – Jaffé, кинетичен (BioSystems)',
  product: 'BioSystems · Креатинин (Яфе) · Ref 11502 и др.',
  kind: 'kinetic',
  wavelength: '500 ± 20 nm',
  temperature: '37 °C',
  time: 'A₁ след 30 s, A₂ след 90 s',
  variants: [
    {
      name: 'Ръчна процедура',
      columns: ['Стандарт', 'Проба'],
      rows: [
        { label: 'Работен реактив (A + B)', cells: ['1,0 mL', '1,0 mL'] },
        { label: 'Стандарт (S) или проба', cells: ['0,1 mL', '0,1 mL'] },
      ],
      steps: [
        'Доведете работния реактив и фотометъра до 37 °C.',
        'Дозирайте реактива в кюветата и добавете стандарта или пробата.',
        'Разбъркайте, поставете кюветата във фотометъра и пуснете хронометър.',
        'Запишете абсорбцията при 500 nm след 30 s (A₁) и след 90 s (A₂).',
      ],
    },
  ],
  formula: 'C(проба) = (A₂ − A₁) проба / (A₂ − A₁) стандарт × C стандарт × фактор на разреждане − корекция (компенсиран Jaffé)',
  inputs: [
    { key: 'dSample', label: 'ΔA проба (A₂ − A₁)', def: 0.05, min: 0, max: 0.6, step: 0.001, digits: 3 },
    { key: 'dStd', label: 'ΔA стандарт (A₂ − A₁)', def: 0.1, min: 0.02, max: 0.4, step: 0.001, digits: 3 },
    { key: 'comp', label: 'Компенсиран Jaffé (изважда се корекция 0,37 mg/dL)', def: 0, min: 0, max: 1, step: 1, toggle: true },
  ],
  compute: (v) => (v.dSample / v.dStd) * 2 - (v.comp >= 0.5 ? 0.37 : 0),
  unit: 'mg/dL',
  digits: 2,
  alt: { unit: 'µmol/L', factor: 88.4, digits: 0 },
  reference: [
    { label: 'Мъже (некомпенсиран)', low: 0.9, high: 1.3, text: '0,9–1,3 mg/dL (80–115 µmol/L)' },
    { label: 'Жени (некомпенсиран)', low: 0.6, high: 1.1, text: '0,6–1,1 mg/dL (53–97 µmol/L)' },
    { label: 'Мъже (компенсиран)', low: 0.7, high: 1.2, text: '0,7–1,2 mg/dL (62–106 µmol/L)' },
    { label: 'Жени (компенсиран)', low: 0.5, high: 0.9, text: '0,5–0,9 mg/dL (44–80 µmol/L)' },
  ],
  linearMax: 20,
  linearText: 'до 20 mg/dL (1768 µmol/L); при по-високи стойности – разреждане 1:2 с дестилирана вода',
  facts: [
    { label: 'Стандарт', value: 'креатинин 2 mg/dL (177 µmol/L), воден (общ с глюкоза и урея)' },
    { label: 'Със стандарта от комплекта', value: 'серум/плазма: × 2 = mg/dL (некомпенсиран); × 2 − 0,37 = mg/dL (компенсиран)' },
    { label: 'Урина', value: 'разрежда се 1:50 с дестилирана вода; референтно 14–26 mg/kg/24 h (мъже) и 11–20 mg/kg/24 h (жени)' },
    { label: 'Граница на откриване', value: '0,03 mg/dL (2,65 µmol/L)' },
    { label: 'Работен реактив', value: 'равни обеми A и B; стабилен 1 месец при 2–8 °C' },
    { label: 'Влияние', value: 'хемоглобин (10 g/L), билирубин (10 mg/dL), кетони, липемия – вж. листовката' },
  ],
  note: NOTE_VOLUMES,
};

/* ───────────────────────── Урея – UV, уреаза/GLDH (Ref 11516) ───────────────────────── */
const urea: AssayProtocol = {
  id: 'ureya',
  heading: 'Урея – кинетичен UV метод (уреаза/GLDH)',
  product: 'Urea UV LR liquid reagent · Ref 11516 / 11517 (произв. BioSystems, дистрибутор APR OOD)',
  kind: 'kinetic',
  wavelength: '340 nm',
  temperature: '37 °C',
  time: 'A₁ след 30 s, A₂ след 90 s (моно-реактив)',
  variants: [
    {
      name: 'Моно-реактив („sample starter“)',
      columns: ['Бланк', 'Стандарт', 'Проба'],
      rows: [
        { label: 'Работен реактив (R1 + R2)', cells: ['1500 µL', '1500 µL', '1500 µL'] },
        { label: 'Дестилирана вода', cells: ['10 µL', '–', '–'] },
        { label: 'Проба', cells: ['–', '–', '10 µL'] },
        { label: 'Стандарт', cells: ['–', '10 µL', '–'] },
      ],
      steps: [
        'Пригответе моно-реактива: цялото съдържание на R2 в шишето с R1, разбъркайте поне 15 min (за малки количества – 1 mL R2 към 4 mL R1).',
        'Темперирайте реактивите до 15–25 °C, дозирайте по таблицата и разбъркайте.',
        'Инкубирайте при 37 °C и отчетете абсорбциите на пробата и стандарта срещу бланк след 30 s (A₁) и след 90 s (A₂).',
      ],
    },
    {
      name: 'Биреактив („substrate starter“)',
      columns: ['Бланк', 'Стандарт', 'Проба'],
      rows: [
        { label: 'Реактив R1', cells: ['800 µL', '800 µL', '800 µL'] },
        { label: 'Дестилирана вода', cells: ['10 µL', '–', '–'] },
        { label: 'Проба', cells: ['–', '–', '10 µL'] },
        { label: 'Стандарт', cells: ['–', '10 µL', '–'] },
        { label: 'След 1 min при 37 °C – реактив R2', cells: ['200 µL', '200 µL', '200 µL'] },
      ],
      steps: [
        'Дозирайте R1 и пробата (стандарта, водата), разбъркайте и инкубирайте 1 min при 37 °C.',
        'Добавете R2 и разбъркайте.',
        'Отчетете първата абсорбция след 30 s, втората – след 60 s от добавянето на R2.',
      ],
    },
  ],
  formula: 'Урея = (A₁ − A₂) проба / (A₁ − A₂) стандарт × C стандарт',
  inputs: [
    { key: 'dSample', label: 'ΔA проба (A₁ − A₂)', def: 0.1, min: 0, max: 1.2, step: 0.002, digits: 3 },
    { key: 'dStd', label: 'ΔA стандарт (A₁ − A₂)', def: 0.21, min: 0.04, max: 0.6, step: 0.002, digits: 3 },
    { key: 'dil', label: 'Фактор на разреждане', def: 1, min: 1, max: 50, step: 1, digits: 0, hint: '1 – серум/плазма; 50 – урина, разредена 1:50.' },
  ],
  compute: (v) => (v.dSample / v.dStd) * 50 * v.dil,
  unit: 'mg/dL',
  digits: 1,
  alt: { unit: 'mmol/L', factor: 0.1665, digits: 2 },
  reference: [{ label: 'Серум/плазма', low: 10, high: 50, text: '10–50 mg/dL (1,67–8,32 mmol/L)' }],
  linearMax: 300,
  linearText: 'от 4,9 до 300 mg/dL (0,81–49,95 mmol/L); при по-високи стойности – разреждане с физиологичен разтвор и умножаване по фактора',
  facts: [
    { label: 'Стандарт', value: 'урея 50 mg/dL (общ с глюкоза 100 mg/dL и креатинин 2 mg/dL)' },
    { label: 'Урина (24 h)', value: 'референтно 20–35 g/24 h (333–583 mmol/24 h); пробата се разрежда 1:50' },
    { label: 'Праг на чувствителност', value: '2,5 mg/dL (0,42 mmol/L)' },
    { label: 'Проба', value: 'серум и плазма без хемолиза; не се използват амониев хепарин и флуорид; стабилна 7 дни при 2–8 °C и 3 месеца при −20 °C' },
    { label: 'Интерференции (без влияние)', value: 'билирубин < 20 mg/dL, триглицериди < 1000 mg/dL, хемоглобин < 100 mg/dL' },
    { label: 'Реактив', value: 'съхранение 2–8 °C; моно-реактивът е стабилен 60 дни; да не се използва, ако A на реактива е под 1,1 при 340 nm' },
  ],
  note: NOTE_VOLUMES,
};

export const assayProtocols: Record<string, AssayProtocol> = {
  zhelyazo: iron,
  kaltsii: calcium,
  bilirubin,
  magnezii: magnesium,
  fosfor: phosphorus,
  glyukoza: glucose,
  'obsht-beltak': totalProtein,
  'pikochna-kiselina': uricAcid,
  kreatinin: creatinine,
  ureya: urea,
};
