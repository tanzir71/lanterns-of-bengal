// Distances use walk units, speeds use units per second.
export const drift = {
  span: 138, idleSpeed: 64, pursueSpeed: 94, retreatSpeed: 135,
  notice: 425, reach: 38, refuge: 120, height: 125, lessonHeight: 111, clearance: 11,
  react: 66, withdraw: 108, dissolve: 64, appear: 54, bob: 4,
}

// The horizontal position is relative to each piece of ground. Avoid the
// entry lamp, the middle of gaps, moving decks and the edge of the next piece.
export const ledges:Record<string,number[]> = {
  lane:[198,317,405], bank:[270,348,218], gap:[170,375,430], stile:[230,370],
  pier:[213,275,323], high:[210,266,315], marsh:[173,327,389], rope:[355,415],
  bridge:[189,295,362], moving:[422,456], ferry:[488], steps:[257,371,299], van:[401,331],
}
export const shelf = {jar:29, memory:24, can:18}
export const crossing = { dock: 26, approach: 215, launch: 39, seconds: .32 }
export const swingArc = { radius: 105, reach: 126, sweep: 1.62, linger: .07 }
