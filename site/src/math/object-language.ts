/**
 * 対象言語の記号を組む`\obj`の定義．数式を組むMathJaxのすべてに登録する．
 * ビルド時の描画(`worker.ts`)とブラウザでの描画(`calculator/mathjax.ts`)はバンドルの`MathJax._`から，
 * 図のラベルのSVG(`figure/label-object-language.ts`)はESモジュールから，TeX入力の部品を渡す．
 * `worker.ts`はViteを通さずNode.jsが直接読むので，このファイルは型だけをimportする．型のimportは，実行時には消える．
 */
import type { Configuration } from '@mathjax/src/js/input/tex/Configuration.js';
import type TexParser from '@mathjax/src/js/input/tex/TexParser.js';
import type { CommandMap } from '@mathjax/src/js/input/tex/TokenMap.js';

/** `\obj`を定義するTeXのパッケージの名前．`tex.packages`に加える． */
const OBJECT_LANGUAGE_PACKAGE = 'objectlanguage';

/** TeX入力の部品．`Configuration`，`CommandMap`，`TexParser`の3つのクラスである． */
interface TexParts {
  Configuration: typeof Configuration;
  CommandMap: typeof CommandMap;
  TexParser: typeof TexParser;
}

/** バンドルを読み込んだ後のグローバルな`MathJax`のうち，TeX入力の部品の置き場所． */
interface MathJaxInternals {
  _: {
    input: {
      tex: {
        Configuration: { Configuration: typeof Configuration };
        TokenMap: { CommandMap: typeof CommandMap };
        TexParser: { default: typeof TexParser };
      };
    };
  };
}

/** バンドルの`MathJax._`から，TeX入力の部品を取り出す． */
function texPartsOf(mathJax: MathJaxInternals): TexParts {
  const { tex } = mathJax._.input;
  return {
    Configuration: tex.Configuration.Configuration,
    CommandMap: tex.TokenMap.CommandMap,
    TexParser: tex.TexParser.default,
  };
}

/**
 * `\obj{+}`を定義するパッケージを，MathJaxに登録する．TeX入力を作る前に呼ぶ．
 *
 * `\obj`は，引数をタイプライタ体で組み，その記号の種類を変えない．`\obj{+}`は二項演算子，`\obj{0}`は数字のままである．
 * `\mathtt{+}`は，引数をTeXAtom(ORD)で包むので，二項演算子の前後の空きが付かない．そのため，マクロではなく命令として定義し，
 * 引数が1つの記号なら，包まずにそのまま置く．
 */
function registerObjectLanguage({ Configuration, CommandMap, TexParser }: TexParts): void {
  // CommandMapは，作るとMathJaxに登録される．パッケージは，その名前で命令の一覧を参照する．
  const commands = new CommandMap(OBJECT_LANGUAGE_PACKAGE, {
    obj(parser): void {
      // GetArgumentとPushは，MathJaxのメソッドの名前である．
      const getArgument = parser.GetArgument.bind(parser);
      const push = parser.Push.bind(parser);
      const env = { ...parser.stack.env, font: 'monospace' };
      const mml = new TexParser(getArgument(String.raw`\obj`), env, parser.configuration).mml();
      // 複数の記号からなる引数は，\mathttと同じく，1つのまとまり(ORD)にする．
      const isGroup = mml.isInferred || mml.isKind('mrow');
      push(isGroup ? parser.create('node', 'TeXAtom', [mml]) : mml);
    },
  });
  Configuration.create(OBJECT_LANGUAGE_PACKAGE, { handler: { macro: [commands.name] } });
}

export { OBJECT_LANGUAGE_PACKAGE, registerObjectLanguage, texPartsOf };
export type { MathJaxInternals, TexParts };
