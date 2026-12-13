// Starlightのサイドバーに並べる，カテゴリのグループを作る．分類の一覧は，categories.tsにある．
import type { Category, Section } from './categories';

/** Starlightのサイドバーの項目のうち，ここで作る形． */
interface SidebarGroup {
  readonly label: string;
  // Starlightの設定の型は，readonlyの配列を受け付けない．
  readonly items: (SidebarGroup | Autogenerate)[];
}

/** ディレクトリの中のページを並べる，サイドバーの項目． */
interface Autogenerate {
  readonly autogenerate: { readonly directory: string };
}

function autogenerate(directory: string): Autogenerate {
  return { autogenerate: { directory } };
}

/** 小分類のサイドバーのグループ．細分類があれば，細分類ごとに，さらに入れ子のグループにする． */
function sectionGroup(categoryDirectory: string, section: Section): SidebarGroup {
  const directory = `${categoryDirectory}/${section.directory}`;
  const { subsections = [] } = section;
  if (subsections.length === 0) {
    return { label: section.label, items: [autogenerate(directory)] };
  }
  return {
    label: section.label,
    items: subsections.map((subsection) => ({
      label: subsection.label,
      items: [autogenerate(`${directory}/${subsection.directory}`)],
    })),
  };
}

/** カテゴリのサイドバーのグループ．小分類ごとに，入れ子のグループにする． */
function sidebarGroup(category: Category): SidebarGroup {
  if (category.sections.length === 0) {
    return { label: category.label, items: [autogenerate(category.directory)] };
  }
  return {
    label: category.label,
    items: category.sections.map((section) => sectionGroup(category.directory, section)),
  };
}

export { sidebarGroup };
export type { SidebarGroup };
