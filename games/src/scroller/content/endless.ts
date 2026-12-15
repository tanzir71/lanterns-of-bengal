// Each leg draws from a different walk. A threat always gets its own terrain
// and the checkpoint just before it, with quiet ground on either side.
export const journeys=[
  {route:0, tiles:['bank','steps','gap','bridge','stile','moving'],spirit:'drifter',where:'lane'},
  {route:4, tiles:['pier','ferry','bank','gap','bridge','steps'],spirit:'aleya',where:'marsh'},
  {route:6, tiles:['marsh','bank','bridge','pier','moving','steps'],spirit:'thief',where:'bank'},
  {route:9, tiles:['rope','stile','steps','bridge','high','gap'],spirit:'bamboo',where:'high'},
  {route:12,tiles:['lane','high','stile','van','bridge','bank'],spirit:'caller',where:'lane'},
] as const
export const endlessPlan={budget:6,spacing:5,sections:5,rest:1,first:3}
