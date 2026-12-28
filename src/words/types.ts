/** The words under a calculator that its script never needs: the formula, the rule drawn, the questions. They are read only
 * when the page is built, so none of it is sent as script, and every figure in them is asked of the page's own `compute`. */
import type { Result, Source, Spec, Values } from '../kit/types';
import type { Visual } from './visuals';

export interface Case { v: Values; r: Result; /** The answer as printed. */ main: string; /** One of the figures beside the answer, by the start of its name. */ fig: (label: string) => string }
export interface Ctx extends Case { spec: Spec; /** The same page with some boxes changed. */ at: (set: Values) => Case; /** Another calculator, at its opening case with some boxes changed. */ of: (slug: string, set?: Values) => Case }
export interface QA { q: string; /** 30 to 50 words, the answer in its first sentence. May hold links. */ a: string }
export interface Words {
  /** The formula as it is read aloud on paper, one line each; HTML, for a superior or a fraction. */
  formula: string[];
  /** Each symbol or name in it, and what it stands for. */
  where: [string, string][];
  /** The formula with the opening case put into it. */
  proof: (c: Ctx) => string;
  rule: (c: Ctx) => Visual;
  faqs: (c: Ctx) => QA[];
  /** Documents the words lean on beyond the ones the sum itself cites. */
  law?: Source[];
}
