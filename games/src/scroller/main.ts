import { showTitle } from '../engine/platform/title'
import { strings } from './content/strings/title'
import { paintTitle } from './render/title'

const params = new URLSearchParams(location.search)
const scene = params.get('scene') ?? (params.get('test') === '1' ? 'play' : '')
if (!scene) {
  showTitle(strings, paintTitle, 'scroller')
  void import('./render/candidates').then(m=>m.portrait(document.querySelector('main')!))
}
else if (['core', 'bench'].includes(scene)) void import('../engine/platform/lab').then(m => m.lab('scroller', scene))
else void import('./platform/play').then(m => m.play(scene))
