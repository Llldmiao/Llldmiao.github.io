import { readFile } from "node:fs/promises";
import { syncCalculator } from "./sync-calculator.mjs";

const iconNames = {
  "📉": "ohlc-chart",
  "↕️": "arrow-up-down",
  "🎯": "target",
  "📝": "notepad",
  "💰": "coins",
  "🚀": "calculator",
  "☾": "moon",
  "☀": "sun"
};

const icons = Object.fromEntries(await Promise.all(
  Object.entries(iconNames).map(async ([emoji, name]) => {
    const source = await readFile(new URL(`../public/icons/stock/${name}.svg`, import.meta.url), "utf8");
    const svg = source.trim().replace("<svg ", '<svg class="stock-icon" aria-hidden="true" focusable="false" ');
    return [emoji, svg];
  })
));

await syncCalculator({
  tool: "stock",
  slug: "stock-cost-calculator",
  filename: "stock_cost_calculator.html",
  share: {
    title: "股票计算器 | Llldmiao",
    description: "计算加仓或减仓后的持仓成本，反推目标成本，模拟分批交易并估算股息率。"
  },
  sourceOverride: process.env.STOCK_TOOL_SOURCE,
  transformDocument(document) {
    return document
      .replace(/<label\b(?![^>]*\bfor=)([^>]*)>([^<]+)<\/label>(\s*<input type="number" id="([^"]+)")/g,
        '<label$1 for="$4">$2</label>$3')
      .replace(/<td>(<input [^>]*class="bm-(price|amount)")/g, (_, field, key) => {
        const label = key === "price" ? "单价 (元)" : "交易股数";
        return `<td data-label="${label}">${field} aria-label="${label}"`;
      })
      .replace("<label>年分红次数</label>", '<label for="dm_frequency">年分红次数</label>')
      .replace(/^[ \t]*<button\b[^>]*\bid="themeToggle"[^>]*>[^<]*<\/button>\r?\n/m, "")
      .replace(/>(📉|↕️|🎯|📝|💰|🚀|☾|☀)\s*/gu, (_, emoji) => `>${icons[emoji]} `)
      .replace('el.innerText = "⚠️ " + msg;', "el.innerText = msg;");
  }
});
