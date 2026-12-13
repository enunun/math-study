import type { MacroModule } from '../types';

/** 引数を2つ取るマクロの，引数の数． */
const TWO_ARGUMENTS = 2;

/**
 * 代数のマクロ．多項式環R[x]は\polynomialring{R}{x}と書く．
 * 数の集合の命令は省略可能な引数をとるので，\Integers[x]と書くと[x]が引数として読まれる．
 * 定義はnumbersetsパッケージのIssue #17で勧めたものと同じである．
 */
const algebra: MacroModule = {
  macros: {
    polynomialring: [String.raw`#1\mathopen{}\left[#2\right]\mathclose{}`, TWO_ARGUMENTS],
  },
};

export default algebra;
