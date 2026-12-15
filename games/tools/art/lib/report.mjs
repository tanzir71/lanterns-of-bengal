// Readable reports and the run record in tmp/art-report.json (what failed last time).
import { formatFailure, fmt } from './args.mjs';
import { writeFileSafe } from './paths.mjs';

export function printFailures(failures, warnings = [], log = console.log) {
  for (const w of warnings) log(`  WARN ${w.id} [${w.check}] measured ${fmt(w.value)}${w.limit !== undefined ? `, limit ${w.limit}` : ''}${w.fix ? `\n      note: ${w.fix}` : ''}`);
  for (const f of failures) log(formatFailure(f));
}

// A few lines per asset for the terminal; the full numbers stay in the JSON report.
export function summarise(r) {
  const L = [];
  const a = r.alpha || {};
  if (a.route === 'chroma') {
    L.push(`alpha: chroma (${a.mode}) key ${a.key.join(',')} off nominal ${a.offNominal ?? '-'}, plate range ${a.plateRange}, noise ${a.noiseRms}, border key-like ${(a.borderKeyLike * 100).toFixed(1)}%`);
    L.push(`  holes cleared ${a.holes.accepted} (${a.holes.acceptedArea} px), enclosed regions kept ${a.holes.kept} (${a.holes.keptArea} px); soft band ${a.matteBandPx} px; despill fixed ${a.despill.pixelsFixed ?? 0}; shadow removed ${a.shadowRemovedPx} px`);
    L.push(`  key collision: interior ${(a.collision.coreFraction * 100).toFixed(2)}%, silhouette ${(a.collision.edgeFraction * 100).toFixed(2)}%`);
  } else if (a.route) {
    L.push(`alpha: ${a.route}${a.why ? ` (${a.why})` : ''}${a.matte ? `; edge matte ${a.matte.kind}${a.matte.repaired ? ' repaired' : ''}` : ''}${a.snappedHigh !== undefined ? `; snapped ${a.snappedLow} low, ${a.snappedHigh} high` : ''}`);
  }
  if (r.components) {
    const c = r.components;
    L.push(`shapes: ${c.components} (main ${c.mainArea} px), specks removed ${c.specksRemoved}, merged ${c.merged.length}, other ${c.others.length}, holes ${c.holes} (${c.holeArea} px)`);
  }
  if (r.haze) L.push(`edges: partial/perimeter ${r.partial.ratio}, haze ${r.haze.hazeFraction}, interior translucency ${r.haze.translucentInteriorFraction}, key residue ${r.edges.residueFraction}, key-hue spill ${r.spill.fraction}, halo ${r.edges.haloLuma}, glow ${r.glow.excessL}`);
  if (r.ground) L.push(`ground: baseline row ${r.ground.baseline}, contact ${r.ground.contactSpan.join('..')} in ${r.ground.contactGroups} group(s), tilt ${r.ground.tiltDeg} deg, below foot-line ${r.skirt.fraction}`);
  if (r.centre) L.push(`centre: mass offset ${fmt(r.centre.offsetFrac)} of the bounds${r.symmetry ? `, axis ${r.symmetry.axisFromVerticalDeg} deg, mirror IoU ${r.symmetry.mirrorIoU}` : ''}`);
  if (r.marks && r.marks.length) L.push(`marks: ${r.marks.map((m) => `${m.corner} ${m.w}x${m.h}`).join(', ')}`);
  for (const s of r.sets || []) {
    if (s.error) { L.push(`set ${s.set}: ${s.error}`); continue; }
    L.push(`set ${s.set}: ${s.out.w}x${s.out.h} at ${s.texelsPerMetre}/m (fit ${s.fit}, factor ${s.factor}, aspect error ${s.aspectError === null ? '-' : (s.aspectError * 100).toFixed(1) + '%'})${s.seam ? `, seam ${s.seam.before.worst} -> ${s.seam.after.worst} (${s.seam.method}), drift ${s.seam.driftBefore} -> ${s.drift.total}` : ''}`);
  }
  return L;
}

export function writeRunReport(P, data) {
  writeFileSafe(P, P.report, JSON.stringify(data, null, 2) + '\n');
}
