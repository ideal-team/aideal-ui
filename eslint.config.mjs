export default [{
  files:['apps/**/*.mjs'],
  rules:{'no-restricted-imports':['error',{patterns:['@aideal/ui/dist/*','@aideal/ui/src/*']}]}
}]
