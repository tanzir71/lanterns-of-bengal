import { showTitle } from '../engine/platform/title'
import { strings } from './content/strings/title'
import { paintTitle } from './render/title'

const params = new URLSearchParams(location.search)
const scene = params.get('scene') ?? (params.get('test') === '1' ? 'play' : '')
if (!scene) showTitle(strings, paintTitle, 'openworld')
else if (['core', 'bench', 'look'].includes(scene)) void import('../engine/platform/lab').then(m => m.lab('openworld', scene))
else void import('./platform/play').then(m => m.play(scene))
