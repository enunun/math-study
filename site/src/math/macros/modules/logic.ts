import type { MacroModule } from '../types';

/** 引数を2つ取るマクロの，引数の数． */
const TWO_ARGUMENTS = 2;

/**
 * 数理論理学のマクロ．記法は，著書『0から始める数理論理学入門』に合わせる．
 * 対象言語の記号はタイプライタ体で組み，超言語の記号と区別する．対象言語の等号は≡である．
 * 対象言語の記号を組む`\obj{+}`は，記号の種類を保つ必要があり，マクロでは書けないので，`math/object-language.ts`で定義する．
 */
const logic: MacroModule = {
  macros: {
    objeq: String.raw`\mathrel{\equiv}`,
    provable: String.raw`\mathrel{\vdash}`,
    notprovable: String.raw`\mathrel{\nvdash}`,
    satisfy: String.raw`\mathrel{\vDash}`,
    notsatisfy: String.raw`\mathrel{\nvDash}`,
    // 理論の名前(CRingなど)．
    theory: [String.raw`\mathsf{#1}`, 1],
    // 構造による記号の解釈．\interpretation{M}{f}でf^Mになる．
    interpretation: [String.raw`{#2}^{#1}`, TWO_ARGUMENTS],
    equivclass: [String.raw`\left[#1\right]`, 1],
    Diag: String.raw`\operatorname{Diag}`,
    eDiag: String.raw`\operatorname{eDiag}`,
  },
};

export default logic;
