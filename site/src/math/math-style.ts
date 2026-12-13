/**
 * 文字の書体の規則(TeX入力の`mathStyle`)．数式を組むMathJaxのすべて(`worker.ts`，`calculator/mathjax.ts`，`figure/label-svg.ts`)で使う．
 * `ISO`では，ラテン文字とギリシャ文字を，大文字も小文字も斜体にする．`\mathrm{\Gamma}`のように書体を指定すれば，その指定に従う．
 */
const MATH_STYLE = 'ISO';

export { MATH_STYLE };
