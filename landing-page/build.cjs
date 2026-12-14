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
          b.onResolve(
            { filter: /^(next\/|@\/app\/|.*useUnreadMessageCount$)/ },
            (a) => ({ path: a.path, namespace: "demo" }),
          );
          b.onLoad({ filter: /.*/, namespace: "demo" }, () => ({
            loader: "tsx",
            resolveDir: app,
            contents: `
 const params=new URLSearchParams(); export const useSearchParams=()=>params; export const usePathname=()=>window.demoPath, useRouter=()=>({push:window.navigate}),useUnreadMessageCount=()=>0
 export const cancelMemberPlan=window.locked,archiveMembershipPackage=window.locked,deleteMembershipPackage=window.locked
 export const getCommandIndex=async()=>[]; export const getFacilityHref=id=>'/facility/'+id
 export default function Link({href,onClick,prefetch,scroll,...props}){return <a {...props} href={'#'+href} onClick={e=>{e.preventDefault();onClick?.(e);window.navigate(href)}}/>}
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
        '/demo.tsx";',
    ),
    { from },
  );
  fs.writeFileSync(out + "demo.css", css.css);
}
build();
