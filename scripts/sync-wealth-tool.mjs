import { syncCalculator } from "./sync-calculator.mjs";

await syncCalculator({
  tool: "wealth",
  slug: "wealth-calculator",
  filename: "wealth_calculator.html",
  sourceOverride: process.env.WEALTH_TOOL_SOURCE
});
