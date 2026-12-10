// Bundles scratch/kite-preview.src.js (three included, no CDN) into scratch/kite-preview.html, with the project's
// own rolldown (installed with vite). Run from the repo root: node scratch/build-kite-preview.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { rolldown } from 'rolldown'
const dir = import.meta.dirname
const bundle = await rolldown({ input: `${dir}/kite-preview.src.js`, logLevel: 'warn' })
const { output } = await bundle.generate({ format: 'esm', minify: true })
const js = output[0].code
const html = readFileSync(`${dir}/kite-preview.template.html`, 'utf8').replace('/*BUNDLE*/', () => js.replace(/<\/script/g, '<\\/script'))
writeFileSync(`${dir}/kite-preview.html`, html)
console.log('wrote scratch/kite-preview.html', (html.length / 1024).toFixed(0) + ' KB')
