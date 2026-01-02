import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToStaticMarkup as render } from 'react-dom/server'
import {imageCandidates,Carousel,QRCode} from '@aideal/ui'
assert.deepEqual(imageCandidates('/x','/x'),['/x'])
assert.deepEqual(imageCandidates('/x','/y'),['/x','/y'])
const slides = [{src:'/a',alt:'票据 A'},{src:'/b',alt:'票据 B'}]
assert.match(render(h(Carousel,{slides})),/播放.*票据 A.*下一张/)
const code = {href:'https://example.org/order/A17',rows:[
  '11111110101111110110001111111',
  '10000010001110010010001000001',
  '10111010110011000110101011101',
  '10111010010100011110101011101',
  '10111010001110011110001011101',
  '10000010100111101010101000001',
  '11111110101010101010101111111',
  '00000000011101000011100000000',
  '10100011010011011000100100101',
  '00110001110110001011111100011',
  '01011111010001101011011011101',
  '00011001101110111001100111000',
  '01101011010011100010101100001',
  '10110000001001100101001100011',
  '00110011011000010001000010001',
  '00100100110001000011100000000',
  '00100010111101011101101100001',
  '01110000110010001001101100111',
  '11101111100101101111101111001',
  '00111000111000111011010010000',
  '11010011101101100011111111010',
  '00000000101111100011100011101',
  '11111110110000010110101010001',
  '10000010010111000011100010010',
  '10111010000111011011111111000',
  '10111010001011001011100111110',
  '10111010101000101000010010011',
  '10000010000010011010111101000',
  '11111110100011001110110011001'
]}
const html = render(h(QRCode,{code,label:'查看订单 A17'}))
assert.match(html,/viewBox="0 0 37 37"/)
const drawn = Array.from({length:29},()=>Array(29).fill(0))
for(const [,x,y] of html.matchAll(/<rect x="(\d+)" y="(\d+)"/g)) drawn[Number(y)-4][Number(x)-4]=1
// 本样本为版本 3、M 级、掩码 1。跳过定位、计时、校正与格式区域。
let bits = ''
for (const right of [28,26,24,22,20,18,16,14,12,10,8,5,3,1]) {
  for (let i=0;i<29;i++) {
    const y=(right+Number(right<6))%4===0?28-i:i
    for (const x of [right,right-1]) {
      if(y===6 || (x<9&&y<9) || (x>=21&&y<=8) || (x<=8&&y>=21) ||
        (x>=20&&x<=24&&y>=20&&y<=24)) continue
      bits+=String(drawn[y][x] ^ Number(y%2===0))
    }
  }
}
assert.equal(bits.slice(0,4),'0100')
const length = parseInt(bits.slice(4,12),2)
let decoded = ''
for(let i=0;i<length;i++) decoded+=String.fromCharCode(parseInt(bits.slice(12+i*8,20+i*8),2))
assert.equal(decoded,code.href)
assert.ok(html.includes('href="'+decoded+'"'))
assert.throws(()=>render(h(QRCode,{code:{href:code.href,rows:['1']},label:'错误'})),/矩阵/)

await import('./052-extra.mjs')
