// Builds dist/index.html: one self-contained page (JS, CSS and Geist inlined).
import { build } from "esbuild"
import { execFileSync } from "node:child_process"
import fs from "node:fs"
import path from "node:path"

const root = path.resolve(import.meta.dirname, "..")
const dist = path.join(root, "preview", "dist")
fs.mkdirSync(dist, { recursive: true })

execFileSync(
  path.join(root, "node_modules/.bin/tailwindcss"),
  ["-i", "preview/preview.css", "-o", "preview/dist/app.css", "--minify"],
  { cwd: root, stdio: "inherit" }
)

const js = await build({
  entryPoints: [path.join(root, "preview/main.tsx")],
  bundle: true,
  minify: true,
  write: false,
  format: "iife",
  jsx: "automatic",
  define: { "process.env.NODE_ENV": '"production"' },
  alias: { "@": root },
  loader: { ".tsx": "tsx", ".ts": "ts" },
})

const font = (file, family) => {
  const data = fs.readFileSync(path.join(root, "node_modules/geist/dist/fonts", file)).toString("base64")
  return `@font-face{font-family:"${family}";src:url(data:font/woff2;base64,${data}) format("woff2");font-weight:100 900;font-display:swap}`
}
const css =
  font("geist-sans/Geist-Variable.woff2", "Geist") +
  font("geist-mono/GeistMono-Variable.woff2", "Geist Mono") +
  fs.readFileSync(path.join(dist, "app.css"), "utf8")
const script = js.outputFiles[0].text.replaceAll("</script", "<\\/script")

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Assistant feedback</title>
<style>${css}</style>
</head>
<body class="font-sans antialiased">
<div id="root"></div>
<script>${script}</script>
</body>
</html>`
fs.writeFileSync(path.join(dist, "index.html"), html)
console.log("preview/dist/index.html", Math.round(html.length / 1024), "KB")
