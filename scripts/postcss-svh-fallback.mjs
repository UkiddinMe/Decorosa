// PostCSS plugin (astro.config.mjs): browsers without `svh` (Safari < 15.4, Chrome < 108)
// drop every declaration using it, which collapses the pages and leaves nothing to scroll.
// After each rule using svh, this adds the same declarations in vh, for those browsers only.
// (@supports, not a vh line above each svh one: a custom property accepts any value, so
// `--u: 1svh` would win there and be invalid wherever it is used.)
const SVH = /(\d)svh\b/g;
const UNSUPPORTED = 'not (height: 1svh)';

/** @returns {import('postcss').Plugin} */
export default function svhFallback() {
  return {
    postcssPlugin: 'svh-fallback',
    OnceExit(root, { AtRule }) {
      /** @type {import('postcss').Rule[]} */
      const rules = [];
      root.walkRules((rule) => {
        // (Astro runs the plugins on a component's styles, then Vite does again)
        const next = rule.next();
        if (next?.type === 'atrule' && next.params === UNSUPPORTED) return;
        if (rule.some((node) => node.type === 'decl' && node.value.search(SVH) >= 0)) rules.push(rule);
      });
      for (const rule of rules) {
        const fallback = rule.clone({ nodes: [] });
        rule.each((node) => {
          if (node.type === 'decl' && node.value.search(SVH) >= 0)
            fallback.append(node.clone({ value: node.value.replace(SVH, '$1vh') }));
        });
        const supports = new AtRule({ name: 'supports', params: UNSUPPORTED, source: rule.source });
        supports.append(fallback);
        rule.after(supports);
      }
    },
  };
}
