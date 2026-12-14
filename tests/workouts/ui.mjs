import { build } from "esbuild"
import { readFileSync, readdirSync } from "node:fs"
import assert from "node:assert/strict"
import { createRequire } from "node:module"
const { chromium } = createRequire(import.meta.url)(
  process.env.PLAYWRIGHT_PATH || "playwright"
)
const dir = ".next/static/chunks/"
const css = readdirSync(dir)
  .filter((x) => x.endsWith(".css"))
  .map((x) => readFileSync(dir + x, "utf8"))
  .join("\n")
const { outputFiles } = await build({
  write: false,
  bundle: true,
  jsx: "automatic",
  define: { "process.env.NODE_ENV": '"production"' },
  stdin: {
    resolveDir: process.cwd(),
    loader: "tsx",
    contents: `
import {createRoot} from "react-dom/client"
import {WorkoutPlanner} from "./components/screens/member/workouts/WorkoutPlanner"
createRoot(document.getElementById("root")).render(<WorkoutPlanner initial={JSON.parse(localStorage.getItem("plan")||"null")}/>)`,
  },
  plugins: [
    {
      name: "fixture",
      setup(b) {
        b.onResolve({ filter: /workouts\/actions$/ }, () => ({
          path: "mock",
          namespace: "fixture",
        }))
        b.onLoad({ filter: /.*/, namespace: "fixture" }, () => ({
          resolveDir: process.cwd(),
          contents: `
export const createWorkout=answers=>window.generate(answers)
export async function saveWorkout(plan){localStorage.setItem("plan",JSON.stringify(plan));return {saved:true}}`,
        }))
      },
    },
  ],
})
const { generateWorkout } =
  await import("../../lib/features/member/workouts/generate.ts")
const browser = await chromium.launch({ channel: "chrome", headless: true })
try {
  for (const width of [320, 768, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } })
    page.setDefaultTimeout(4000)
    page.on("pageerror", (e) => console.error(e))
    await page.route("http://local.test/**", (route) =>
      route.fulfill({
        contentType: "text/html",
        body: '<main style="padding:16px" id="root"></main>',
      })
    )
    await page.exposeFunction("generate", async (answers) => ({
      plan: await generateWorkout(answers),
    }))
    const render = async () => {
      await page.goto("http://local.test/")
      await page.addStyleTag({ content: css })
      await page.addScriptTag({ content: outputFiles[0].text })
    }
    await render()
    const checkWidth = async () =>
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth),
        width
      )
    const button = (name) => page.getByRole("button", { name, exact: true })
    await button("Add workout").click()
    await page.getByText("Build strength", { exact: true }).first().click()
    await page.getByText("Full gym", { exact: true }).first().click()
    await checkWidth()
    await button("Continue").click()
    assert.ok(await button("Generate workout").isDisabled())
    for (const d of ["Monday", "Wednesday", "Sunday"]) await button(d).click()
    await checkWidth()
    await button("Generate workout").click()
    await page.getByText("AI-selected exercises").waitFor({ timeout: 30000 })
    await checkWidth()
    await page.getByRole("button", { name: /Swap/ }).first().click()
    await button("Save workout").click()
    await page.getByText("Saved to your schedule").waitFor()
    await render()
    await page.getByText("Saved to your schedule").waitFor()
    await page.getByText(/Edited/).waitFor()
    await button("Edit answers").click()
    await page.getByRole("dialog", { name: "Edit answers" }).waitFor()
    await button("Cancel").click()
    await page.getByRole("dialog").waitFor({ state: "detached" })
    await page.getByText("Saved to your schedule").waitFor()
    await checkWidth()
    console.log(
      "PASS questionnaire, local model, swap, simulated save/reload and responsive width",
      width
    )
    await page.close()
  }
} finally {
  await browser.close()
}
