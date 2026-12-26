// The structures that take part in at least one task, and the atlas areas that draw them.
// Tasks use the right hand, so motor and touch structures are on the left and the cerebellum on the right.
// side: L, R or B (both). areas: short names in the Jülich atlas site (x: borrowed from another atlas).
export const NODES = {
  // cortex
  sma: { name: 'Supplementary motor areas', short: 'SMA', side: 'L', areas: ['6ma', '6mp'] },
  m1: { name: 'Primary motor cortex', short: 'M1', side: 'L', areas: ['4a', '4p'] },
  s1: { name: 'Primary somatosensory cortex', short: 'S1', side: 'L', areas: ['3a', '3b', '1', '2'] },
  s2: { name: 'Secondary somatosensory cortex', short: 'S2', side: 'L', areas: ['Op1', 'Op4'] },
  a1: { name: 'Primary auditory cortex', short: 'A1', side: 'B', areas: ['Te 1.0', 'Te 1.1', 'Te 1.2'] },
  spl: { name: 'Superior parietal cortex', short: 'SPL', side: 'L', areas: ['5L', '7A', '7PC', '7P'] },
  ips: { name: 'Intraparietal cortex', short: 'IPS', side: 'B', areas: ['hIP1', 'hIP2', 'hIP3', 'hIP4', 'hIP5', 'hIP6', 'hIP7', 'hIP8'] },
  ipl: { name: 'Posterior inferior parietal cortex', short: 'IPL', side: 'B', areas: ['PFm', 'PGa', 'PGp'] },
  act: { name: 'Anterior inferior parietal cortex', short: 'aIPL', side: 'L', areas: ['PFt', 'PF', 'PFop'] },
  dlpfc: { name: 'Dorsolateral prefrontal cortex', short: 'dlPFC', side: 'B', areas: ['MFG1', 'MFG2', 'MFG4', 'MFG5', 'IFS1', 'IFS2', 'IFS3', 'IFS4', 'SFS1', 'SFS2'] },
  dacc: { name: 'Dorsal anterior cingulate cortex', short: 'dACC', side: 'B', areas: ['p24c.pd24cv', 'p24c.pv24c', 'p24c.pd24cd', 'p32'] },
  vmpfc: { name: 'Ventromedial prefrontal cortex', short: 'vmPFC', side: 'B', areas: ['25.25p', '25.25a', 's24.s24a', 's24.s24b', 's32'] },
  v1: { name: 'Primary visual cortex', short: 'V1', side: 'B', areas: ['hOc1'] },
  v2: { name: 'V2', short: 'V2', side: 'B', areas: ['hOc2'] },
  v4: { name: 'V4', short: 'V4', side: 'B', areas: ['hOc4v'] },
  lo: { name: 'Lateral occipital and fusiform cortex', short: 'LO/FG', side: 'B', areas: ['hOc4la', 'hOc4lp', 'FG2', 'FG4'] },
  mt: { name: 'V5/MT', short: 'V5', side: 'B', areas: ['hOc5'] },
  hub: { name: 'Anterior temporal lobe', short: 'ATL', side: 'B', areas: ['x:Temporal Pole', 'TeI', 'TI', 'x:Middle Temporal Gyrus, anterior'] },
  snd: { name: 'Superior temporal cortex', short: 'STG/STS', side: 'B', areas: ['Te 3', 'STS1', 'STS2', 'Te 2.1', 'Te 2.2'] },
  wrd: { name: 'Inferior frontal cortex', short: 'IFG', side: 'L', areas: ['44', '45'] },
  // hippocampal region
  ec: { name: 'Entorhinal cortex', short: 'EC', side: 'B', areas: ['EC'] },
  dg: { name: 'Dentate gyrus', short: 'DG', side: 'B', areas: ['DG'] },
  ca3: { name: 'Hippocampal CA3', short: 'CA3', side: 'B', areas: ['CA3', 'CA2'] },
  ca1: { name: 'Hippocampal CA1 and subiculum', short: 'CA1', side: 'B', areas: ['CA1', 'Subc.Sub', 'Subc.ProS'] },
  // amygdala
  la: { name: 'Lateral amygdala', short: 'LA', side: 'B', areas: ['LB.La'] },
  ce: { name: 'Central amygdala', short: 'CeA', side: 'B', areas: ['CM.Ce'] },
  itc: { name: 'Intercalated cell zone', short: 'ITC', side: 'B', areas: ['IF.ld', 'IF.iol', 'IF.ice'] },
  // basal ganglia
  put: { name: 'Putamen', short: 'Putamen', side: 'L', areas: ['x:Putamen'] },
  gpe: { name: 'External globus pallidus', short: 'GPe', side: 'L', areas: ['x:Globus pallidus externus'] },
  gpi: { name: 'Internal globus pallidus', short: 'GPi', side: 'L', areas: ['x:Globus pallidus internus'] },
  stn: { name: 'Subthalamic nucleus', short: 'STN', side: 'L', areas: ['STN'] },
  // thalamus
  vla: { name: 'Motor thalamus, pallidal part', short: 'VLa', side: 'L', areas: ['VLA', 'VA'] },
  vlp: { name: 'Motor thalamus, cerebellar part', short: 'VLp', side: 'L', areas: ['VLP', 'VIM'] },
  vpl: { name: 'Ventral posterolateral thalamus', short: 'VPL', side: 'L', areas: ['VPL'] },
  mgb: { name: 'Medial geniculate body', short: 'MGB', side: 'B', areas: ['CGM'] },
  lgn: { name: 'Lateral geniculate body', short: 'LGN', side: 'B', areas: ['CGL'] },
  trn: { name: 'Thalamic reticular nucleus', short: 'TRN', side: 'B', areas: ['Rt'] },
  cl: { name: 'Intralaminar thalamus', short: 'CL/CM', side: 'B', areas: ['CL', 'x:CM (Thalamus'] },
  pul: { name: 'Medial pulvinar', short: 'Pulvinar', side: 'B', areas: ['PUm'] },
  md: { name: 'Mediodorsal thalamus', short: 'MD', side: 'B', areas: ['MD'] },
  atn: { name: 'Anterior thalamus', short: 'ATN', side: 'B', areas: ['AV', 'AM'] },
  // cerebellum and brainstem
  cbx: { name: 'Cerebellar cortex, arm area', short: 'Cerebellar cortex', side: 'R', areas: ['x:Cerebellar lobule V, hem', 'x:Cerebellar lobule VI, hem', 'x:Cerebellar lobule VIIIa, hem'] },
  dcn: { name: 'Dentate and interposed nuclei', short: 'Dentate', side: 'R', areas: ['Ndentd', 'Ndentv', 'Ninterp'] },
  io: { name: 'Inferior olive', short: 'Olive', side: 'L', areas: ['x:Inferior olivary complex'] },
  pn: { name: 'Pontine nuclei', short: 'Pons', side: 'L', areas: ['x:Pontine nuclei (basis pontis)'] },
  pag: { name: 'Periaqueductal grey', short: 'PAG', side: 'B', areas: ['x:Periaqueductal grey'] },
  pb: { name: 'Parabrachial complex', short: 'PB', side: 'B', areas: ['x:Parabrachial complex'] },
  snc: { name: 'Substantia nigra, compact part', short: 'SNc', side: 'B', areas: ['SNC'] },
  vta: { name: 'Ventral tegmental area', short: 'VTA', side: 'B', areas: ['x:Ventral tegmental area'] },
};
// The atlas's own short form of an area name.
export const shortOf = n => /GapMap/.test(n) ? n : n.replace(/^Area /, '').replace(/ \(.*$/, '');
// Which drawn structures (index into regions) belong to a node. Sub-areas are drawn under their parent.
export function resolve(regions, node) {
  const out = new Set();
  for (const a of NODES[node].areas) {
    const hit = a.startsWith('x:') ? regions.findIndex(r => r.name.startsWith(a.slice(2))) : regions.findIndex(r => shortOf(r.name) === a);
    if (hit < 0) throw new Error(`No atlas area for ${node}: ${a}`);
    out.add(regions[hit].parent ?? hit);
  }
  return [...out];
}
