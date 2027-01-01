import { syncCalculator } from "./sync-calculator.mjs";

await syncCalculator({
  tool: "wealth",
  slug: "wealth-calculator",
  filename: "wealth_calculator.html",
  share: {
    title: "资产增长计算器 | Llldmiao",
    description: "根据初始资产、每月新增和年化收益率，估算资产增长路径与达到目标的时间。"
  },
  sourceOverride: process.env.WEALTH_TOOL_SOURCE,
  transformDocument(document) {
    return document
      .replace('<input type="number" id="contributionDelayMonths"', '<input type="number" id="contributionDelayMonths" aria-label="新增资金延迟月数"')
      .replace('<select id="contributionDurationUnit"', '<select id="contributionDurationUnit" aria-label="新增持续时间单位"')
      .replace(/(<(?:h[1-4]|button)\b[^>]*>)(?:💰|📊|🎯|📈|📅|⚠️|🚀)\s*/gu, "$1")
      .replace("<h1>", '<span class="calculator-kicker" lang="en">Wealth calculator</span>\n            <h1>');
  }
});
