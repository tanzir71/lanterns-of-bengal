import type { Paint } from '../../engine/render/quad'
import { river } from '../../engine/render/river'

export const paintTitle: Paint = (ctx, width, height) => river(ctx, width, height, 'night')
