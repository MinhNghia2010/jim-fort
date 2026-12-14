// Run npm run build:landing from the repository root.
const fs = require("fs"),
  path = require("path"),
  app = path.resolve(__dirname, "..");
const dep = require("module").createRequire(app + "/package.json");
const read = (file) => fs.readFileSync(file, "utf8");
const out = __dirname + "/public/";
async function build() {
  await dep("esbuild").build({
    stdin: {
      contents: read(__dirname + "/demo.tsx"),
      loader: "tsx",
      resolveDir: app,
    },
    outfile: out + "demo.js",
    bundle: true,
    minify: true,
    jsx: "automatic",
    define: { "process.env.NODE_ENV": '"production"' },
    plugins: [
      {
        name: "sample-only",
        setup(b) {
          require("./member-preview.cjs")(b);
          b.onResolve(
            { filter: /^(next\/|@\/app\/|.*useUnreadMessageCount$)/ },
            (a) => ({ path: a.path, namespace: "demo" }),
          );
          b.onLoad({ filter: /.*/, namespace: "demo" }, () => ({
            loader: "tsx",
            resolveDir: app,
            contents: `
 export const useLinkStatus=()=>({pending:false})
 const params=new URLSearchParams(); export const useSearchParams=()=>window.demoParams || params; export const usePathname=()=>window.demoPath, useRouter=()=>({push:window.navigate,back:window.demoBack}),useUnreadMessageCount=()=>0
 const ignore=async()=>({})
 export const respondFacilityFeedback=window.locked, createFacilityFeedback=ignore, cancelPendingSubscriptionFromTable=ignore, createMemberSubscription=ignore, cancelPendingSubscription=ignore, cancelPtSession=ignore, markSessionFeedbackRead=ignore, applyVoucher=ignore, savePtPreference=ignore, checkoutSubscription=ignore, decidePtAssignment=ignore
 export const createMembershipPackage=window.locked,updateMembershipPackage=window.locked,cancelMemberPlan=window.locked,archiveMembershipPackage=window.locked,deleteMembershipPackage=window.locked
 export const getCommandIndex=async()=>[]; export const getFacilityHref=id=>'/facility/'+id
 export default function Link({href,onClick,prefetch,scroll,...props}){
   // Demo routes switch locally. Skip the tabs' optimistic Next.js pending
   // state so autoplay and unsupported links cannot override the active route.
   const tab = props["data-tab"] != null || props["data-href"] != null
   return <a {...props} href={'#'+href} onClick={event=>{
     event.preventDefault()
     if (!tab) onClick?.(event)
     window.navigate(href)
   }}/>
 }
 `,
          }));
          b.onLoad({ filter: /OwnerFacilityPage\.tsx$/ }, ({ path }) => ({
            loader: "tsx",
            contents: read(path)
              .replace(
                "export async function OwnerFacilityPage()",
                "export function OwnerFacilityPage({data})",
              )
              .replace("const data = await getFacilityPageData()", ""),
          }));
          b.onResolve({ filter: /supabase|server-only|postgres/ }, (a) => {
            throw Error(a.path);
          });
        },
      },
    ],
  });
  const from = app + "/app/globals.css";
  const css = await dep("postcss")([
    dep("@tailwindcss/postcss")({ base: app, optimize: true }),
  ]).process(
    read(from).replace(
      '@import "tailwindcss";',
      '@import "tailwindcss" source(none);\n@source "../components";\n@source "../lib/nav-items.tsx";@source "../lib/owner-overview.ts";\n@source "' +
        __dirname +
        '/*.tsx";',
    ),
    { from },
  );
  fs.writeFileSync(out + "demo.css", css.css);
}
build();
