import { syncCalculator } from "./sync-calculator.mjs";

await syncCalculator({
  tool: "stock",
  slug: "stock-cost-calculator",
  filename: "stock_cost_calculator.html",
  sourceOverride: process.env.STOCK_TOOL_SOURCE
});
