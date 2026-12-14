import assert from "node:assert/strict"
import { createRequire } from "node:module"
import { build } from "esbuild"

const { chromium } = createRequire(import.meta.url)(
  process.env.PLAYWRIGHT_PATH || "playwright"
)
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
import {MessagesWorkspace} from "./components/screens/shared/messages/MessagesWorkspace"
const contacts = ["Alex", "Sam"].map(name => ({
  partner_name:name, partner_id:name, can_send:true, unread_count:0
}))
createRoot(document.getElementById("root")).render(
  <MessagesWorkspace userId="me" role="member" initialContacts={contacts} loadError={null}/>
)`,
  },
  plugins: [
    {
      name: "inbox-fixture",
      setup(b) {
        b.onResolve(
          {
            filter:
              /^(next\/(navigation|link)|@\/lib\/supabase\/client|@\/components\/loading\/PageSkeletons)$/,
          },
          ({ path }) => ({ path, namespace: "fixture" })
        )
        b.onLoad({ filter: /.*/, namespace: "fixture" }, () => ({
          contents: `
export default function Link({children}) {return children}
export function ThreadSkeleton(){return null}
export const useSearchParams=()=>new URLSearchParams(location.search)
export const createClient=()=>({
  from(){return this},select(){return this},eq(){return this},order(){return this},
  limit(){return {data:[]}},channel(){return this},on(){return this},subscribe(){return this},removeChannel(){}
})`,
        }))
      },
    },
  ],
})
const browser = await chromium.launch({ channel: "chrome", headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 1100, height: 800 } })
  page.setDefaultTimeout(4000)
  page.on("pageerror", (e) => console.error(e))
  await page.route("http://local.test/**", (route) =>
    route.fulfill({ contentType: "text/html", body: '<div id="root"></div>' })
  )
  const url = "http://local.test/messages?with=Alex"
  await page.goto(url)
  await page.addScriptTag({ content: outputFiles[0].text })
  const composer = await page.getByPlaceholder("Message Alex").elementHandle()
  await composer.fill("Unsent draft")
  await page
    .getByRole("list", { name: "Conversations" })
    .getByRole("button", { name: /Sam/ })
    .click()
  await page.getByPlaceholder("Message Sam").waitFor()
  assert.equal(await composer.inputValue(), "")
  assert.equal(
    await composer.evaluate((el) => el === document.querySelector("textarea")),
    true
  )
  await page
    .getByRole("list", { name: "Conversations" })
    .getByRole("button", { name: /Alex/ })
    .click()
  assert.equal(await composer.inputValue(), "Unsent draft")
  assert.equal(page.url(), url)
  console.log(
    "PASS inline switching, profile link, stable composer and separate drafts"
  )
} finally {
  await browser.close()
}
