import type { Root } from 'hast';
import rehypeStringify from 'rehype-stringify';
import remarkMath from 'remark-math';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import { unified } from 'unified';
import { afterAll, describe, expect, it } from 'vitest';

import { environments, macros } from '../math/macros';
import { getRenderer, shutdownRenderer } from '../math/renderer';
import { rehypeMathjax } from './rehype-mathjax';

const options = {
  macros,
  environments,
  fontUrl: '/math-study/mathjax-fonts',
  cssUrl: '/math-study/mathjax.css',
};

const processor = unified()
  .use(remarkParse)
  .use(remarkMath)
  .use(remarkRehype)
  .use(rehypeMathjax, options)
  .use(rehypeStringify);

/** 書体のクラス(NCM-M)と読み上げの文字列を除いた，式の配置だけを残す． */
function layout(html: string): string {
  return html.replaceAll(' NCM-M', '').replace(/ aria-label="[^"]*"/u, '');
}

async function render(markdown: string): Promise<string> {
  return String(await processor.process(markdown));
}

afterAll(async () => {
  await shutdownRenderer();
});

describe('rehypeMathjax', () => {
  it('行内の式を，読み上げ用のaria-labelとroleを付けたCHTMLにする', async () => {
    const html = await render(String.raw`$x \in \RealNumbers$`);
    expect(html).toContain('<mjx-container');
    expect(html).toContain('role="math"');
    expect(html).toContain('aria-label="x is a member of the real numbers"');
  });

  it('別行立ての式を，displayの属性を付けて描画する', async () => {
    const html = await render(String.raw`$$
\abs{x} \ge 0
$$`);
    expect(html).toContain('display="true"');
    expect(html).toContain('aria-label="the absolute value of x is greater than or equal to 0"');
  });

  it('数の集合のマクロを，numbersetsパッケージの名前で展開する', async () => {
    const html = await render(
      String.raw`$\NaturalNumbers \subset \Integers \subset \RationalNumbers \subset \RealNumbers \subset \ComplexNumbers$`,
    );
    expect(html).toContain('the natural numbers');
    expect(html).toContain('the complex numbers');
  });

  it('数の集合のスタイルを，任意引数で切り替える', async () => {
    const blackboard = await render(String.raw`$\RealNumbers$`);
    expect(await render(String.raw`$\RealNumbers[bb]$`)).toBe(blackboard);
    expect(await render(String.raw`$\NumberSet{R}$`)).toBe(blackboard);
    const upright = await render(String.raw`$\RealNumbers[bfup]$`);
    const italic = await render(String.raw`$\RealNumbers[bfit]$`);
    expect(upright).not.toBe(blackboard);
    expect(italic).not.toBe(blackboard);
    expect(italic).not.toBe(upright);
    expect(await render(String.raw`$\NumberSet[bfup]{R}$`)).toBe(upright);
  });

  it('未知の数の集合のスタイルを，ビルドの失敗にする', async () => {
    await expect(render(String.raw`$\RealNumbers[unknown]$`)).rejects.toThrow(
      /Unknown environment 'numbersetstyleunknown'/u,
    );
  });

  it('行内の式の分数は斜線にし，別行立ての式の分数は縦に積む', async () => {
    expect(await render(String.raw`$\frac{a+b}{2}$`)).toBe(await render('$(a+b)/2$'));
    const display = await render(String.raw`$$
\frac{a+b}{2}
$$`);
    expect(display).toContain('<mjx-mfrac');
  });

  it('図のラベルの分数は，TikZの出力とそろえるため，縦に積む', async () => {
    const tree: Root = {
      type: 'root',
      children: [
        {
          type: 'element',
          tagName: 'span',
          properties: { className: ['figure-label'] },
          children: [
            {
              type: 'element',
              tagName: 'code',
              properties: { className: ['language-math', 'math-inline'] },
              children: [{ type: 'text', value: String.raw`\frac{h}{2}` }],
            },
          ],
        },
      ],
    };
    await unified().use(rehypeMathjax, options).run(tree);
    expect(JSON.stringify(tree)).toContain('"tagName":"mjx-mfrac"');
  });

  it('引数を取る自作マクロを展開する', async () => {
    const html = await render(String.raw`$\norm{v} = \abs{a}$`);
    expect(html).toContain('the absolute value of a');
  });

  it('半開区間の丸括弧のマクロを展開する', async () => {
    const html = await render(String.raw`$\lparen a,b] \cup [c,d\rparen$`);
    expect(html).toContain('<mjx-container');
  });

  it('bussproofsの導出木を描画する', async () => {
    const html = await render(
      String.raw`$$
\begin{prooftree}
  \AxiomC{$A$}
  \AxiomC{$A \to B$}
  \RightLabel{$\to$-E}
  \BinaryInfC{$B$}
\end{prooftree}
$$`,
    );
    expect(html).toContain('inference rule');
    expect(html).toContain('conclusion B');
  });

  it('和文を含む式を描画する', async () => {
    const html = await render(String.raw`$\text{したがって} \ x \ge 0$`);
    expect(html).toContain('<mjx-container');
  });

  it('explorer用の意味づけの属性を削る', async () => {
    const html = await render('$x^2$');
    expect(html).not.toContain('data-semantic');
    expect(html).not.toContain('data-latex');
    expect(html).not.toContain('data-speech');
    expect(html).not.toContain('data-braille');
  });

  it('Starlightの余白の規則から外すため，数式の要素にnot-contentのクラスを付ける', async () => {
    expect(await render('$x$')).toMatch(/<mjx-container class="[^"]*\bnot-content\b/u);
    expect(await render('$$x$$')).toMatch(/<mjx-container class="[^"]*\bnot-content\b/u);
  });

  it('別行立ての式だけを，スクロールに備えて，フォーカスできるようにする', async () => {
    expect(await render('$$\nx\n$$')).toContain('tabindex="0"');
    expect(await render('$x$')).not.toContain('tabindex');
  });

  it('数式のある文書だけに，CSSを読み込むlinkを加える', async () => {
    expect(await render('$x$')).toContain('<link rel="stylesheet" href="/math-study/mathjax.css">');
    expect(await render('数式のない文書である．')).not.toContain('mathjax.css');
  });

  it('数式のない文書は，そのまま変換する', async () => {
    expect(await render('本文である．')).toBe('<p>本文である．</p>');
  });

  it(String.raw`\coloredは，図の色の名前で，式の一部に色の名前のクラスを付ける`, async () => {
    const html = await render(String.raw`$\colored{red}{x} + \colored{blue}{y}$`);
    expect(html).toContain('math-color-red');
    expect(html).toContain('math-color-blue');
    expect(html).not.toContain('merror');
  });

  it('開球，閉包，逆像のマクロを展開する', async () => {
    const html = await render(
      String.raw`$\openball{a}{r} \subset \closure{A} \cap \preimage{f}{U}$`,
    );
    expect(html).toContain('<mjx-container');
    expect(html).not.toContain('merror');
  });

  it('大文字のギリシャ文字を斜体にし，書体の指定があればそれに従う', async () => {
    const html = await render(String.raw`$\Gamma \Delta \mathrm{\Omega}$`);
    // U+1D6E4とU+1D6E5は斜体のΓとΔ，U+03A9は立体のΩである．
    expect(html).toContain('mjx-c1D6E4');
    expect(html).toContain('mjx-c1D6E5');
    expect(html).toContain('mjx-c3A9');
    expect(html).not.toContain('mjx-c393');
  });

  it(String.raw`\objは，記号の種類を変えずに，タイプライタ体にする`, async () => {
    // 書体のクラス(NCM-M)と読み上げの文字列を除けば，\objを付けない式と同じ配置になる．
    // 二項演算子の前後の空きも，式の先頭や二項演算子の直後で単項の符号になることも，同じである．
    const pairs = [
      [String.raw`$a \obj{+} b \obj{\cdot} c$`, String.raw`$a + b \cdot c$`],
      [String.raw`$\obj{-} a \obj{+} (\obj{-} b)$`, String.raw`$- a + (- b)$`],
    ];
    for (const [typewriter, plain] of pairs) {
      // 結果を比べるため，1つずつ処理する．
      // eslint-disable-next-line no-await-in-loop
      const [actual, expected] = await Promise.all([render(typewriter), render(plain)]);
      expect(actual).toContain('NCM-M');
      expect(layout(actual)).toBe(layout(expected));
    }
    expect(await render(String.raw`$\obj{0}$`)).toContain('<mjx-mn');
  });

  it('未定義のマクロを，ビルドの失敗にする', async () => {
    await expect(render(String.raw`$\undefinedmacro{x}$`)).rejects.toThrow(
      /Undefined control sequence \\undefinedmacro/u,
    );
  });

  it('構文の誤りを，ビルドの失敗にする', async () => {
    await expect(render(String.raw`$\frac{1}{$`)).rejects.toThrow(/Missing close brace/u);
  });

  it('失敗の位置と，元のTeXを，メッセージに含める', async () => {
    const markdown = String.raw`1行目である．

3行目に誤りがある$\undefinedmacro$．`;
    await expect(render(markdown)).rejects.toMatchObject({ line: 3, ruleId: 'rehype-mathjax' });
    await expect(render(markdown)).rejects.toThrow(/TeX: \\undefinedmacro/u);
  });

  it('別行立ての式の失敗も，式の位置を示す', async () => {
    const markdown = '1行目である．\n\n$$\n\\undefinedmacro\n$$';
    await expect(render(markdown)).rejects.toMatchObject({ line: 3, ruleId: 'rehype-mathjax' });
  });

  it('複数の文書を同時に処理しても，順に処理した結果と同じになる', async () => {
    const documents = [
      '$a + b$',
      String.raw`$$\int_0^1 x\,dx$$`,
      String.raw`$\RealNumbers$と$\NaturalNumbers$`,
      String.raw`$\set{1, 2}$`,
    ];
    const sequential: string[] = [];
    for (const document of documents) {
      // 結果を比べるため，1つずつ処理する．
      // eslint-disable-next-line no-await-in-loop
      sequential.push(await render(document));
    }
    const concurrent = await Promise.all(documents.map((document) => render(document)));
    expect(concurrent).toEqual(sequential);
  });

  it('CSSに，フォントのURLと，使った文字の分が含まれる', async () => {
    await render(String.raw`$\sum_{k=1}^{n} k$`);
    const css = await getRenderer(options).stylesheet();
    expect(css).toContain('/math-study/mathjax-fonts/');
    expect(css).toContain('mjx-container');
  });
});
