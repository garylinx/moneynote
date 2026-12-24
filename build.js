import {build} from 'esbuild'
import {copyFileSync,mkdirSync,writeFileSync} from 'node:fs'
mkdirSync('public',{recursive:true})
for(const f of ['index.html','lulu.png'])copyFileSync(f,'public/'+f)
writeFileSync('public/_headers',`/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Cross-Origin-Opener-Policy: same-origin-allow-popups
  Content-Security-Policy: default-src 'self'; base-uri 'none'; frame-ancestors 'none'; object-src 'none'; script-src 'self' https://accounts.google.com; connect-src 'self' https://accounts.google.com; frame-src https://accounts.google.com; style-src 'self' 'unsafe-inline' https://accounts.google.com; img-src 'self' data: https://*.googleusercontent.com https://accounts.google.com
`)
await build({entryPoints:['app.js'],bundle:true,outfile:'public/app.js',minify:true})
