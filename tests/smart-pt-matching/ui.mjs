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
import {SmartPtMatching} from "./components/screens/manager/requests/SmartPtMatching"
import {ManagerTimeSelect,ManagerTrainerSelect,ManagerScheduleDatePicker} from "./components/screens/manager/requests/ManagerRequestResponseControls"
createRoot(document.getElementById("root")).render(<SmartPtMatching id="test"><form onSubmit={e=>{e.preventDefault();document.title="sent"}}>
<ManagerTrainerSelect name="ptId" trainers={[{label:"Lake",value:"a"},{label:"River",value:"b"}]}/>
<ManagerScheduleDatePicker name="startsOn"/>
<ManagerTimeSelect name="slotStart1" placeholder="Start" defaultValue="08:00"/>
<ManagerTimeSelect name="slotEnd1" placeholder="End"/>
<ManagerTimeSelect name="slotStart2" placeholder="Unused" defaultValue="12:00"/>
</form></SmartPtMatching>)`,
  },
  plugins: [
    {
      name: "fixture",
      setup(b) {
        b.onResolve({ filter: /smart-pt-matching\/actions$/ }, () => ({
          path: "mock",
          namespace: "fixture",
        }))
        b.onLoad({ filter: /.*/, namespace: "fixture" }, () => ({
          resolveDir: process.cwd(),
          contents: `
import {s,p,i} from './tests/smart-pt-matching/fixtures'
import {rank} from './lib/features/smart-pt-matching/engine'
export async function generateMatches(){return {result:{...rank(s,p,i),intent:i,explained:false,total:6,frequency:2}}}`,
        }))
      },
    },
  ],
})
const browser = await chromium.launch({ channel: "chrome", headless: true })
try {
  for (const width of [320, 768, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } })
    page.setDefaultTimeout(4000)
    page.on("pageerror", (e) => console.error(e))
    await page.setContent('<main style="padding:16px" id="root"></main>')
    await page.addStyleTag({ content: css })
    await page.addScriptTag({ content: outputFiles[0].text })
    const value = (name) =>
      page
        .locator('[name="' + name + '"]')
        .first()
        .inputValue()
    assert.equal(await value("ptId"), "a")
    await page.getByText("Generate AI Recommendations").click()
    await page.getByText("Apply Recommendation").first().click()
    assert.equal(await value("ptId"), "b")
    assert.equal(await value("startsOn"), "2030-01-07")
    assert.equal(await value("slotStart1"), "09:00")
    assert.equal(await value("slotEnd1"), "10:00")
    assert.equal(await value("slotStart2"), "")
    await page.getByPlaceholder("Start HH:MM").fill("09:15")
    assert.equal(await value("slotStart1"), "09:15")
    assert.notEqual(await page.title(), "sent")
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      width
    )
    console.log("PASS apply, edit, no submit or overflow", width)
    await page.close()
  }
} finally {
  await browser.close()
}
