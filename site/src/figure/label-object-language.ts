import { Configuration } from '@mathjax/src/js/input/tex/Configuration.js';
import TexParser from '@mathjax/src/js/input/tex/TexParser.js';
import { CommandMap } from '@mathjax/src/js/input/tex/TokenMap.js';

import { registerObjectLanguage } from '@/math/object-language';

/**
 * 図のラベルを組むMathJax(`label-svg.ts`)に，`\obj`を定義するパッケージを登録する．読み込むと登録される．
 * ページの数式のMathJaxはバンドルの部品で登録し(`math/worker.ts`)，ここではESモジュールの部品で登録する．
 */
registerObjectLanguage({ Configuration, CommandMap, TexParser });

export { OBJECT_LANGUAGE_PACKAGE } from '@/math/object-language';
