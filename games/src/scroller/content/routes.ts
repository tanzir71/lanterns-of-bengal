import char1 from './scenes/char-1.json'
import char2 from './scenes/char-2.json'
import char3 from './scenes/char-3.json'
import chunks from './chunks.json'
import feel from './feel.json'
import s0 from './scenes/walk-01.json'
import s1 from './scenes/walk-02.json'
import s2 from './scenes/walk-03.json'
import s3 from './scenes/walk-04.json'
import s4 from './scenes/walk-05.json'
import s5 from './scenes/walk-06.json'
import s6 from './scenes/walk-07.json'
import s7 from './scenes/walk-08.json'
import s8 from './scenes/walk-09.json'
import s9 from './scenes/walk-10.json'
import s10 from './scenes/walk-11.json'
import s11 from './scenes/walk-12.json'
import s12 from './scenes/walk-13.json'
import s13 from './scenes/walk-14.json'
import s14 from './scenes/walk-15.json'
import s15 from './scenes/walk-16.json'
import s16 from './scenes/walk-17.json'
import s17 from './scenes/walk-18.json'
import s18 from './scenes/walk-19.json'
import s19 from './scenes/walk-20.json'

export { feel }
export const terrain: Record<string,number[][]> = chunks
export type Route = typeof s0
export const routes: Route[] = [s0, s1, s2, s3, s4, s5, s6, s7, s8, s9, s10, s11, s12, s13, s14, s15, s16, s17, s18, s19, char1, char2, char3]
export const chapters = [
  { en:'Shondha', bn:'সন্ধ্যা' }, { en:'Ghat', bn:'ঘাট' }, { en:'Beel', bn:'বিল' },
  { en:'Bash bagan', bn:'বাঁশবাগান' }, { en:'Bhor', bn:'ভোর' }, { en:'The island lamps', bn:'চরের বাতি' },
]
export const lanternOrders:Record<string,number[]> = {
  'char-1':[0,1,2], 'char-2':[1,0,2], 'char-3':[2,0,1],
}
export const width = 540
export const base = 406
export const yard: Route = { ...s0, id:'yard', chunks:['steps','gap','pier','moving','high','rope','ferry','lane'],
  threats:[], jars:[1,2,4], keepsake:5, name:{en:'Movement yard',bn:'চলার উঠান'} }
export const path: Route = { ...s0, id:'path', chunks:['lane','gap','lane','lane','steps','lane','lane'],
  threats:[{at:2,kind:'drifter',safe:true},{at:3,kind:'drifter',safe:false},{at:5,kind:'drifter',safe:false}],
  jars:[1,3,5], keepsake:4, name:{en:'Lantern path',bn:'আলোর পথ'} }
