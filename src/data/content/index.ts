import type { ModuleContent } from '../../types';
import { turbidimetryContent } from './turbidimetry';
import { magnesiumContent } from './magnesium';
import { phosphorusContent } from './phosphorus';
import { glucoseContent } from './glucose';
import { creatinineContent } from './creatinine';
import { ironContent } from './iron';
import { calciumContent } from './calcium';
import { bilirubinContent } from './bilirubin';
import { totalProteinContent } from './totalProtein';
import { uricAcidContent } from './uricAcid';
import { ureaContent } from './urea';
import { proteinFractionationContent } from './protein-fractionation';
import { iseContent } from './ise';
import { bloodGasContent } from './bloodGas';
import { hplcContent } from './hplc';
import { calibrationContent } from './calibration';
import { qualityControlContent } from './qualityControl';

/** Регистър на съдържанието по идентификатор на темата (вж. src/data/topics.ts). */
export const contentById: Record<string, ModuleContent> = {
  turbidimetriya: turbidimetryContent,
  magnezii: magnesiumContent,
  fosfor: phosphorusContent,
  glyukoza: glucoseContent,
  kreatinin: creatinineContent,
  'zhelyazo': ironContent,
  'kaltsii': calciumContent,
  'bilirubin': bilirubinContent,
  'obsht-beltak': totalProteinContent,
  'pikochna-kiselina': uricAcidContent,
  'ureya': ureaContent,
  'fraktsionirane-belteci': proteinFractionationContent,
  ise: iseContent,
  'kravno-gazov': bloodGasContent,
  hplc: hplcContent,
  kalibraciya: calibrationContent,
  'kachestven-kontrol': qualityControlContent,
};
