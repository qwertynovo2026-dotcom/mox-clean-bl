// Run from frontend with node scripts/export-framecad.cjs <path to FrameCAD_AI>.
// The adjacent CAD checkout is needed only to refresh the static AS-2342 preview.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const esbuild = require('esbuild')

function loadProject(root) {
  const bundle = esbuild.buildSync({
    absWorkingDir: root, tsconfig: 'tsconfig.json', bundle: true, write: false,
    platform: 'node', format: 'cjs',
    stdin: { resolveDir: root, contents: `
      import { STANDARD_8X10_PROJECT, applyCatalogSize, assembleHouseEnvelope,
        generateGableRoofFraming, inspectStructuralIntegrity } from '@framecad/core';
      import { AS2342_TRANSFER_PREFIX as prefix } from './packages/core/src/as2342_ceiling_supports';
      const project = applyCatalogSize(STANDARD_8X10_PROJECT, 'as_2342_94');
      const house = assembleHouseEnvelope(project);
      const roof = generateGableRoofFraming(project);
      const check = (h) => inspectStructuralIntegrity(project, h, roof).links
        .filter(l => /^bearing_ceiling_joist_[sn]_[2-8]_wall_center$/.test(l.id))
        .map(l => [l.id, l.status]);
      const without = { ...house, allPiecesWorld: house.allPiecesWorld.filter(p => !p.id.startsWith(prefix)) };
      export default { house, roof, checks: [check(house), check(without)], prefix };
    ` },
  })
  const mod = { exports: {} }
  new Function('module', 'exports', 'require', bundle.outputFiles[0].text)(mod, mod.exports, require)
  return mod.exports.default
}

const { house, roof, prefix, checks } = loadProject(path.resolve(process.argv[2]))
for (const [i, status] of ['candidate', 'missing'].entries()) {
  assert.equal(new Set(checks[i].map(([id]) => id)).size, 14)
  assert.ok(checks[i].every(([, value]) => value === status))
}

const layers = [[], [], [], [], []]
const GIRDER = 1, JOIST = 2, PILE = 3

// Y up. Export only bounding boxes in mm, rotations in radians and display flags.
// Cuts, fasteners, finishes and secondary lathing are outside this preview.
function box(layer, x, y, z, w, h, d, rx = 0, flag = 0, ry = 0) {
  const row = [x, y, z, w, h, d].map(n => Math.round(n * 10) / 10)
  row.push(+rx.toFixed(6), flag)
  if (ry) row.push(+ry.toFixed(6))
  assert.ok(row.every(Number.isFinite) && Math.min(w, h, d) > 0)
  layers[layer].push(row)
}

function add(layer, p) {
  const { role, id, length_mm: L, width_mm: W, thickness_mm: T } = p
  const { x, z } = p.position_mm
  const y = p.position_mm.y - (layer < 2 ? 417 : 0)
  const angle = p.rotation_rad?.y || 0
  const alongZ = Math.abs(angle - Math.PI / 2) < 1e-5 || /^wall_(west|east)_/.test(id)
  function member(w, h, d, flag = 0, rx = 0) {
    box(layer, x + w / 2, y + h / 2, z + d / 2, w, h, d, rx, flag)
  }

  if (layer < 2) {
    if (role === 'foundation_pile') return member(T, L, W, PILE)
    if (role === 'foundation_pile_cap' || role === 'subfloor') return member(L, T, W)
    if (role === 'floor_bottom_sheathing' || role === 'subfloor_edge_blocking') return
    return alongZ ? member(T, W, L) : member(L, W, T)
  }
  if (layer === 2) {
    const vertical = /stud|partition_cripple/.test(role)
    const [w, h, d] = vertical ? [T, L, W] : /header$|beam_girder/.test(role) ? [L, W, T] : [L, T, W]
    if (angle && !alongZ) {
      const offset = vertical ? 0 : L / 2
      return box(layer, x + offset * Math.cos(angle), y + h / 2, z + offset * Math.sin(angle), w, h, d, 0, 0, -angle)
    }
    const flag = id.startsWith(prefix) ? GIRDER : 0
    return alongZ ? member(d, h, w, flag) : member(w, h, d, flag)
  }
  if (layer === 3) {
    if (role === 'ceiling_joist') member(T, W, L, /^ceiling_joist_[sn]_[2-8]$/.test(id) ? JOIST : 0)
    return
  }

  const a = p.rotation_rad?.x || 0
  switch (role) {
    case 'gable_stud': case 'ridge_post': return member(W, L, T)
    case 'ridge_board': return member(L, W, T)
    case 'collar_tie': return member(T, W, L)
    case 'outrigger': return member(L, W, T, 0, a)
    case 'gable_top_plate':
      return box(layer, x + W / 2, y + T / 2 + Math.abs(Math.sin(a)) * L / 2,
        z + Math.sign(a) * Math.cos(a) * L / 2, W, T, L, -a)
    case 'rafter': case 'fly_rafter': {
      // The reference point is the wall bearing. Include the eaves in the span.
      const offset = (p.cuts.slopeLength_mm - L / 2) * Math.cos(a)
      return box(layer, x + T / 2, y + offset * Math.abs(Math.tan(a)) + W / 2 - p.cuts.birdsMouth.seatCut_mm / 2,
        z + Math.sign(a) * offset, T, W, L, -a)
    }
  }
}

;[house.foundation.pieces, house.floor.pieces, house.allPiecesWorld, house.ceiling.pieces,
  [...house.gables.pieces, ...roof.pieces]].forEach((pieces, i) => pieces.forEach(p => add(i, p)))
assert.equal(layers[2].filter(row => row[7] === GIRDER).length, 3)
assert.equal(layers[3].filter(row => row[7] === JOIST).length, 14)
fs.writeFileSync(path.join(__dirname, '../src/features/framecad/model.json'), JSON.stringify({ layers }) + '\n')
console.log('AS-2342, boxes per stage:', layers.map(layer => layer.length))
