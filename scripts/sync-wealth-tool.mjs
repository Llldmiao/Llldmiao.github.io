import { syncCalculator } from "./sync-calculator.mjs";

await syncCalculator({
  tool: "wealth",
  slug: "wealth-calculator",
  filename: "wealth_calculator.html",
  share: {
    title: "资产增长计算器 | Llldmiao",
    description: "根据初始资产、每月新增和年化收益率，估算资产增长路径与达到目标的时间。"
  },
  sourceOverride: process.env.WEALTH_TOOL_SOURCE
});
