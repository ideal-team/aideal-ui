import {defineConfig} from 'father'
export default defineConfig({
  esm:{output:'artifacts/esm',transformer:'babel'},
  cjs:{output:'artifacts/cjs',transformer:'babel'}
})
