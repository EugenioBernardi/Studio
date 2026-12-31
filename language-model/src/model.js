/* Language network model. Pure functions and data only: no DOM, no I/O.
 *
 * What is sourced and what is not
 *  - Evidence lines and stage times point to claims in refs/refs.json ("key.claim").
 *  - Every activity bump carries a timing basis:
 *      reported  the peak (or onset) is a value given in the cited paper
 *      derived   computed from cited values (the `how` field says how)
 *      assumed   only the order is motivated; the exact time is hand-set
 *  - Bump widths and amplitudes, route efficiencies and lesion weights are hand-set
 *    for teaching. They are not fitted to patients. The UI says so.
 */

// ---------------------------------------------------------------- anatomy
// pos = [y, z] in mm. Lateral/medial cortical positions are Desikan-Killiany
// centroids on fsaverage or published coordinates (see `at`), nudged inside the
// same gyrus where labels would collide.
const NODES = {
  hg: { name: 'Heschl\'s gyrus', short: 'Heschl', ba: 'BA 41/42', view: 'latL', pos: [-22.7, 7.3], buried: true, stream: 'input',
    side: 'left (its right homologue is not modelled separately)', where: 'On the superior temporal plane, hidden inside the Sylvian fissure.', at: 'atlas centroid, transverse temporal gyrus',
    role: 'Primary auditory cortex.', ev: ['hamilton2021.latency', 'hamilton2021.hg', 'hamilton2021.ablation', 'rogalsky2015.hg'],
    damage: 'In this model a lesion here slightly lowers comprehension and repetition; the posterior superior temporal gyrus keeps its own input, following the ablation case.' },
  stg: { name: 'Posterior superior temporal gyrus', short: 'pSTG', ba: 'BA 22', view: 'latL', pos: [-36, 2], stream: 'ventral',
    side: 'left', where: 'Lateral surface below the posterior Sylvian fissure; part of what is usually called Wernicke\'s area.', at: 'posterior part of the superior temporal label',
    role: 'Speech sound analysis; also linked to word-form retrieval and verbal short-term memory.', ev: ['flinker2015.stg', 'hamilton2021.stg', 'leff2009.stm', 'binder2017.phon'],
    damage: 'Papers disagree. The classical view links damage here to impaired comprehension; Binder argues that focal damage gives phonemic errors with preserved word comprehension.' },
  spt: { name: 'Area Spt (posterior planum temporale)', short: 'Spt', ba: 'near BA 22/40', view: 'latL', pos: [-42, 21], buried: true, stream: 'dorsal',
    side: 'left', where: 'At the parietal-temporal junction, deep in the posterior end of the Sylvian fissure.', at: 'MNI -51, -42, 21 (Buchsbaum 2011; Rogalsky 2015)',
    role: 'Links speech sounds with articulatory plans.', ev: ['hickok2009.spt', 'buchsbaum2011.overlap', 'rogalsky2015.spt', 'rogalsky2015.wm'],
    damage: 'Associated with poor repetition and with conduction aphasia.' },
  smg: { name: 'Supramarginal gyrus', short: 'Supramarginal', ba: 'BA 40', view: 'latL', pos: [-37, 37], stream: 'dorsal',
    side: 'left', where: 'Inferior parietal lobe, around the end of the Sylvian fissure.', at: 'atlas label, supramarginal gyrus',
    role: 'Phonological stage of the dorsal route.', ev: ['schwartz2012.phon', 'rogalsky2015.hg', 'fridriksson2018.hubs', 'catani2005.indirect'],
    damage: 'Associated with phonological errors in naming and with poor repetition.' },
  ag: { name: 'Angular gyrus', short: 'Angular', ba: 'BA 39', view: 'latL', pos: [-67.7, 28.1], stream: 'ventral',
    side: 'left', where: 'Posterior inferior parietal lobe, around the end of the superior temporal sulcus.', at: 'atlas centroid, inferior parietal label',
    role: 'Part of the semantic network; contributes to sentence comprehension.', ev: ['dronkers2004.five', 'binder2009.net', 'yourganov2015.wernicke', 'fridriksson2018.hubs'],
    damage: 'Associated with impaired sentence comprehension.' },
  mtg: { name: 'Middle temporal gyrus (mid to posterior)', short: 'Middle temporal', ba: 'BA 21/37', view: 'latL', pos: [-46, -9], stream: 'ventral',
    side: 'left', where: 'Lateral temporal lobe below the superior temporal sulcus.', at: 'posterior half of the middle temporal label',
    role: 'Word meaning and lexical selection.', ev: ['dronkers2004.five', 'dronkers2004.mtg', 'indefrey2011.lemma', 'boatman2000.sites'],
    damage: 'Associated with impaired comprehension, including at the word level.' },
  atl: { name: 'Anterior temporal lobe', short: 'Anterior temporal', ba: 'BA 38/20/21', view: 'latL', pos: [4, -28], stream: 'ventral',
    side: 'left', where: 'Temporal pole and adjacent anterior temporal cortex.', at: 'atlas label, temporal pole and anterior middle temporal gyrus',
    role: 'Links concepts with words.', ev: ['schwartz2009.sem', 'mesulam2015.atl', 'halgren2002.cascade', 'ralph2017.csc'],
    damage: 'Associated with semantic naming errors after stroke and with loss of single-word comprehension in primary progressive aphasia.' },
  ifgop: { name: 'Inferior frontal gyrus, pars opercularis', short: 'Pars opercularis', ba: 'BA 44', view: 'latL', pos: [14.6, 13], stream: 'dorsal',
    side: 'left', where: 'Posterior part of Broca\'s area, in front of the precentral sulcus.', at: 'atlas centroid, pars opercularis',
    role: 'Sequencing and phonological stages before articulation.', ev: ['flinker2015.broca', 'sahin2009.steps', 'mohr1978.small', 'gajardo2021.aaf'],
    damage: 'A lesion confined to Broca\'s area does not cause lasting Broca\'s aphasia in these studies. Hillis 2004 links it to apraxia of speech in acute stroke.' },
  ifgtri: { name: 'Inferior frontal gyrus, pars triangularis and orbitalis', short: 'Pars triangularis / orbitalis', ba: 'BA 45/47', view: 'latL', pos: [33, -3], stream: 'ventral',
    side: 'left', where: 'Anterior and ventral inferior frontal gyrus.', at: 'between the atlas centroids of the two labels',
    role: 'Frontal end of the ventral route.', ev: ['dronkers2004.five', 'woolnough2022.freq', 'duffau2005.frontal', 'amunts1999.borders'],
    damage: 'BA 47 lesions were associated with impaired sentence comprehension.' },
  prcg: { name: 'Precentral gyrus, speech planning', short: 'Precentral', ba: 'BA 6/4', view: 'latL', pos: [-3, 41], stream: 'dorsal',
    side: 'left', where: 'Middle to ventral precentral gyrus, between the hand and face representations.', at: 'middle of the precentral label',
    role: 'Planning of speech movements.', ev: ['itabashi2016.prcg', 'silva2022.mid', 'tate2014.arrest', 'schwartz2012.phon'],
    damage: 'Associated with apraxia of speech.' },
  vsmc: { name: 'Orofacial sensorimotor cortex', short: 'Face sensorimotor', ba: 'BA 4/3', view: 'latL', pos: [-12, 23], stream: 'dorsal',
    side: 'left shown; both sides control the articulators', where: 'Ventral pre- and postcentral gyri, around the lower central sulcus.', at: 'ventral part of the precentral and postcentral labels',
    role: 'Controls lips, jaw, tongue and larynx.', ev: ['bouchard2013.soma', 'bouchard2013.lead', 'flinker2015.motor', 'basilakos2015.motor'],
    damage: 'Associated, with neighbouring premotor cortex, with errors specific to apraxia of speech.' },
  ains: { name: 'Anterior insula', short: 'Insula', ba: 'insular cortex', view: 'latL', pos: [4, 0], buried: true, stream: 'dorsal',
    side: 'left', where: 'Under the frontal and temporal opercula.', at: 'superior part of the insula label',
    role: 'Its part in speech planning is disputed.', ev: ['dronkers1996.insula', 'hillis2004.noinsula', 'itabashi2016.bias', 'bohland2006.basic'],
    damage: 'Papers disagree. Dronkers 1996 found it damaged in every patient with apraxia of speech; Hillis 2004 found no association in acute stroke and pointed to the inferior frontal gyrus.' },
  occ: { name: 'Left visual cortex', short: 'L visual', ba: 'BA 17/18/19', view: 'latL', pos: [-88, -1], stream: 'input',
    side: 'left', where: 'Occipital lobe.', at: 'atlas centroid, lateral occipital cortex',
    role: 'Early visual analysis of the right visual field.', ev: ['tarkiainen1999.early', 'cohen2000.early', 'damasio1983.lesion'],
    damage: 'Together with interruption of the callosal route, it cuts visual input to the word form area and gives pure alexia.' },
  rocc: { name: 'Right visual cortex', short: 'R visual', ba: 'BA 17/18/19', view: 'latR', pos: [-86, 0], stream: 'input',
    side: 'right', where: 'Occipital lobe.', at: 'atlas centroid, lateral occipital cortex',
    role: 'Early visual analysis of the left visual field; reaches the left word form area through the splenium.', ev: ['cohen2000.early', 'cohen2000.callosum'],
    damage: 'Not a cause of alexia in this model while the left visual cortex is intact.' },
  vot: { name: 'Visual word form area / mid-fusiform cortex', short: 'Word form area', ba: 'BA 37', view: 'latL', pos: [-55, -25], buried: true, stream: 'ventral',
    side: 'left', where: 'On the ventral surface, in and beside the occipitotemporal sulcus; shown here projected onto the lateral view.', at: 'MNI -46, -52, -20 (Thesen 2012)',
    role: 'Recognition of written words.', ev: ['cohen2000.vwfa', 'thesen2012.timing', 'woolnough2021.back', 'gaillard2006.lesion'],
    damage: 'A small resection caused a marked reading deficit in one patient, with other visual recognition intact.' },
  ips: { name: 'Intraparietal sulcus', short: 'Intraparietal', ba: 'BA 7/40', view: 'latL', pos: [-59, 48], stream: 'dorsal',
    side: 'left', where: 'Between the superior and inferior parietal lobes.', at: 'border of the superior and inferior parietal labels',
    role: 'Sublexical reading, letter string to sound.', ev: ['woolnough2022.routes', 'woolnough2022.freq', 'bohland2006.complex'],
    damage: 'Predicted by the two-route account to affect pseudoword reading most. This is an inference from recordings, not a lesion result.' },
  sma: { name: 'Supplementary and pre-supplementary motor areas', short: 'SMA', ba: 'BA 6 (medial)', view: 'medL', pos: [4, 58], stream: 'dorsal',
    side: 'left', where: 'Medial surface of the superior frontal gyrus.', at: 'medial superior frontal label, anterior to the paracentral lobule',
    role: 'Starting and sequencing speech.', ev: ['krainik2003.sma', 'alario2006.grad', 'bohland2006.complex', 'catani2012.fat'],
    damage: 'Reduced spontaneous speech, up to mutism, usually transient after surgery.' },
  bg: { name: 'Basal ganglia (caudate and putamen)', short: 'Basal ganglia', ba: 'subcortical', view: 'medL', pos: [8, 3], buried: true, stream: 'loop',
    side: 'left', where: 'Deep to the insula; projected onto the medial view.', at: 'schematic',
    role: 'Part of the network for producing syllable sequences.', ev: ['bohland2006.basic', 'bohland2006.complex', 'freedman1984.deep', 'yourganov2015.global'],
    damage: 'Extension of a frontal lesion into the caudate and putamen may add a comprehension deficit; the putamen was among the predictors of global aphasia.' },
  thal: { name: 'Thalamus', short: 'Thalamus', ba: 'subcortical', view: 'medL', pos: [-17, 6], buried: true, stream: 'loop',
    side: 'left', where: 'Beside the third ventricle; projected onto the medial view.', at: 'schematic',
    role: 'Relay in the corticostriatal and cerebellar loops for speech.', ev: ['fritsch2022.profile', 'fritsch2022.nuclei', 'fritsch2022.freq', 'indefrey2011.motor'],
    damage: 'Usually mild lexical-semantic difficulty with repetition often intact.' },
  cb: { name: 'Cerebellum', short: 'Cerebellum', ba: 'cerebellar cortex and nuclei', view: 'medL', pos: [-61, -34], stream: 'loop',
    side: 'mainly right for language', where: 'Posterior fossa. Drawn schematically below the medial view.', at: 'schematic',
    role: 'Predictive (feedforward) control of speech; its part in language is debated.', ev: ['marien2014.right', 'marien2014.open', 'parrell2017.adapt', 'bohland2006.basic'],
    damage: 'Cerebellar degeneration reduces speech adaptation and increases reliance on feedback. See the adaptation lab.' },
  rstg: { name: 'Right superior temporal gyrus', short: 'Right STG', ba: 'BA 22', view: 'latR', pos: [-26, 1], stream: 'ventral',
    side: 'right', where: 'Lateral temporal lobe of the right hemisphere.', at: 'atlas centroid, superior temporal gyrus',
    role: 'Speech perception is modelled as partly bilateral.', ev: ['hickok2007.bilateral', 'cogan2014.bilat', 'tourville2008.areas'],
    damage: 'Alone it has little effect here. Together with the left it removes auditory input to the ventral route.' },
};

// Paths are drawn in the view named by `view`; pts are [y, z] mm control points.
// ends.a -> ends.b is the drawing direction, used to animate flow.
const TRACTS = {
  afl: { name: 'Arcuate fasciculus, long segment', short: 'Arcuate, long', view: 'latL', stream: 'dorsal', a: ['stg'], b: ['ifgop'],
    pts: [[-36, 2], [-58, 8], [-60, 29], [-36, 29], [-16, 32], [6, 32], [14.6, 13]], links: 'Posterior superior temporal gyrus to pars opercularis and premotor cortex.',
    role: 'Direct dorsal route from sound to articulation.', ev: ['catani2005.long', 'saur2008.dorsal', 'mandonnet2007.af', 'buchsbaum2011.af'],
    damage: 'Associated with phonological errors and poor repetition. Whether tract damage is needed for conduction aphasia is disputed.' },
  afa: { name: 'Arcuate fasciculus, anterior segment', short: 'Arcuate, anterior', view: 'latL', stream: 'dorsal', a: ['smg', 'spt', 'ips'], b: ['ifgop', 'prcg'],
    pts: [[-37, 37], [-26, 52], [-12, 52], [-3, 41], [6, 33], [14, 25], [14.6, 13]], links: 'Inferior parietal lobe to Broca\'s territory and precentral gyrus.',
    role: 'Indirect dorsal route, anterior part.', ev: ['catani2005.indirect', 'gajardo2021.aaf', 'gajardo2021.caveat', 'yourganov2015.broca'],
    damage: 'Associated with lasting impairment of speech production.' },
  afp: { name: 'Arcuate fasciculus, posterior segment', short: 'Arcuate, posterior', view: 'latL', stream: 'dorsal', a: ['mtg', 'stg'], b: ['smg', 'ag'],
    pts: [[-46, -9], [-62, -8], [-66, 14], [-56, 28], [-50, 35], [-44, 38], [-37, 37]], links: 'Posterior temporal lobe to inferior parietal lobe.',
    role: 'Indirect dorsal route, posterior part.', ev: ['catani2005.indirect', 'yourganov2015.conduction', 'turken2011.paths'],
    damage: 'One of the areas most predictive of conduction aphasia.' },
  ifof: { name: 'Inferior fronto-occipital fasciculus / extreme capsule', short: 'IFOF', view: 'latL', stream: 'ventral', a: ['vot', 'mtg', 'occ'], b: ['ifgtri', 'ifgop'],
    pts: [[-88, -1], [-70, -16], [-56, -14], [-46, -13], [-26, -17], [8, -14], [33, -3]], links: 'Occipital and posterior temporal cortex to ventral frontal cortex.',
    role: 'Main ventral route between temporal and frontal lobes.', ev: ['duffau2005.ventral', 'mandonnet2007.ifof', 'saur2008.ventral', 'turken2011.paths'],
    damage: 'Stimulation causes semantic paraphasias. Which bundle carries this route is unsettled: Saur 2008 names the extreme capsule.' },
  uf: { name: 'Uncinate fasciculus', short: 'Uncinate', view: 'latL', stream: 'ventral', a: ['atl'], b: ['ifgtri'],
    pts: [[4, -28], [12, -24], [14, -12], [20, -10], [26, -9], [30, -7], [33, -3]], links: 'Anterior temporal lobe to ventral frontal cortex.',
    role: 'Short ventral route; related to retrieval of names.', ev: ['papagno2011.naming', 'papagno2011.concept', 'catani2013.uf', 'turken2011.uf'],
    damage: 'Removal was followed by lasting difficulty naming famous faces and objects.' },
  ilf: { name: 'Inferior longitudinal fasciculus', short: 'ILF', view: 'latL', stream: 'ventral', a: ['occ'], b: ['vot', 'atl'],
    pts: [[-88, -1], [-80, -18], [-68, -25], [-55, -25], [-40, -29], [-16, -36], [4, -28]], links: 'Occipital cortex along the ventral temporal lobe to the temporal pole.',
    role: 'Carries visual input to the word form area.', ev: ['epelbaum2008.ilf', 'epelbaum2008.links', 'mandonnet2007.ilf'],
    damage: 'Papers disagree. Its degeneration was linked to pure alexia in one patient; in another series, stimulating it or partly removing it left no lasting language deficit.' },
  fat: { name: 'Frontal aslant tract', short: 'Frontal aslant', view: 'latL', stream: 'dorsal', a: ['ifgop'], b: ['sma'], toEdge: true,
    pts: [[14.6, 13], [20, 28], [20, 42], [14, 56], [12, 62], [11, 66], [10, 71]], links: 'Pars opercularis to the supplementary and pre-supplementary motor areas.',
    role: 'Links speech initiation with inferior frontal cortex.', ev: ['catani2012.fat', 'catani2013.fluency', 'freedman1984.tcma'],
    damage: 'Associated with reduced verbal fluency; disconnection of the supplementary motor area is the proposed basis of transcortical motor aphasia.' },
  spl: { name: 'Splenium of the corpus callosum', short: 'Splenium', view: 'cross', stream: 'ventral', a: ['rocc'], b: ['vot'],
    links: 'Right visual cortex to the left word form area.',
    role: 'Brings words seen in the left visual field to the left hemisphere.', ev: ['cohen2000.callosum', 'damasio1983.lesion'],
    damage: 'Alone it affects reading in the left visual field. With a left occipital lesion it gives pure alexia.' },
  cst: { name: 'Frontostriatal loop', short: 'Frontostriatal loop', view: 'medL', stream: 'loop', a: ['sma', 'ifgop', 'bg'], b: ['bg', 'thal', 'prcg', 'vsmc'],
    pts: [[4, 58], [24, 44], [26, 20], [8, 3], [2, -6], [-8, -4], [-17, 6]], links: 'Medial and inferior frontal cortex, basal ganglia and thalamus.',
    role: 'Loop engaged by complex syllable sequences.', ev: ['bohland2006.complex', 'freedman1984.deep'],
    damage: 'Modelled as reduced fluency. The weight is a teaching assumption.' },
  cbt: { name: 'Cerebello-thalamo-cortical loop', short: 'Cerebellar loop', view: 'medL', stream: 'loop', a: ['cb'], b: ['thal', 'vsmc', 'prcg', 'sma'],
    pts: [[-61, -34], [-40, -28], [-24, -16], [-17, 6], [-18, 24], [-10, 40], [4, 58]], links: 'Right cerebellum, crossing to left thalamus and frontal cortex.',
    role: 'Feedforward control of speech movements.', ev: ['marien2014.right', 'parrell2017.adapt', 'parrell2017.wash'],
    damage: 'Modelled as reduced articulatory planning. See the adaptation lab.' },
};

// ---------------------------------------------------------------- tasks
// Event: node, on/pk/off in ms, amp, basis, src (claim), how, deps.
// deps = list of groups; within a group the best route counts (max), groups multiply.
// Route: { from: event id, via: [tract ids], eff: 0..1 } or { floor: 0..1 } (what remains without the group).
// Efficiencies and floors are hand-set. vsmc keeps a floor of 0.2 without the precentral
// planning area, because apraxia of speech distorts speech rather than abolishing it.
const ev = (id, node, on, pk, off, amp, basis, src, deps = [], how = '') => ({ id, node, on, pk, off, amp, basis, src, deps, how });
const r = (from, via = [], eff = 1) => ({ from, via, eff });
const floor = v => ({ floor: v });

const TASKS = {
  naming: {
    name: 'Picture naming', prompt: 'See a picture, say its name.', output: 'vsmcA', outputName: 'spoken name',
    stimuli: { short: 'short word (3 phonemes)', long: 'longer word (6 phonemes)' },
    build(stim) {
      const syl = 20 * (stim === 'short' ? 3 : 6), T = 1000, art = 600; // 20 ms per phoneme (Indefrey 2011)
      return { T, zero: 'picture appears',
        stages: [
          { name: 'Conceptual preparation', t0: 0, t1: 200, src: 'indefrey2011.lemma' },
          { name: 'Lemma retrieval', t0: 200, t1: 275, src: 'indefrey2011.lemma' },
          { name: 'Word-form retrieval', t0: 275, t1: 355, src: 'indefrey2011.form' },
          { name: 'Syllabification', t0: 355, t1: 355 + syl, src: 'indefrey2011.syll' },
          { name: 'Phonetic encoding', t0: 355 + syl, t1: art, src: 'indefrey2011.artic' },
          { name: 'Articulation', t0: art, t1: T, src: 'indefrey2011.artic' }],
        marks: [{ t: art, name: 'speech onset', src: 'indefrey2011.artic' }],
        note: 'Naming latency is fixed at the 600 ms assumed by Indefrey. Word length changes only the syllabification stage, at 20 ms per phoneme; the paper\'s own example ends it at 455 ms.',
        events: [
          ev('occ', 'occ', 50, 100, 300, 1, 'derived', 'tarkiainen1999.early', [], 'Latency measured with letter strings, applied here to pictures.'),
          ev('rocc', 'rocc', 50, 100, 300, 1, 'derived', 'tarkiainen1999.early', [], 'Latency measured with letter strings, applied here to pictures.'),
          ev('vot', 'vot', 100, 150, 330, .55, 'assumed', null, [[r('occ'), r('rocc', ['spl'])]], 'Object recognition; time set to follow early visual cortex.'),
          ev('atl', 'atl', 120, 185, 420, .8, 'assumed', 'schwartz2009.sem', [[r('occ'), r('rocc')]], 'Placed inside the conceptual stage. Either visual cortex is enough, because patients with pure alexia rarely have visual agnosia.'),
          ev('mtg', 'mtg', 170, 237, 420, 1, 'derived', 'indefrey2011.lemma', [[r('atl'), r('vot', [], .5)]], 'Middle of the estimated 200-275 ms window; the median reported peak is 190 ms.'),
          ev('stg', 'stg', 275, 320, 480, .9, 'reported', 'indefrey2011.form', [[r('mtg')]]),
          ev('mtg2', 'mtg', 275, 360, 500, .7, 'reported', 'indefrey2011.form', [[r('mtg')]]),
          ev('smg', 'smg', 320, 410, 560, .6, 'assumed', 'schwartz2012.phon', [[r('stg', ['afp'])]], 'Placed between word-form retrieval and syllabification.'),
          ev('ifgop', 'ifgop', 355, 500, 640, .9, 'reported', 'indefrey2011.syll', [[r('stg', ['afl']), r('smg', ['afa'], .9)]]),
          ev('sma', 'sma', 380, 480, 700, .7, 'assumed', 'alario2006.grad', [], 'Preparatory activity before speech.'),
          ev('bg', 'bg', 400, 510, 720, .6, 'assumed', 'bohland2006.basic', [], 'Preparatory activity before speech.'),
          ev('cb', 'cb', 420, 540, 850, .6, 'assumed', 'indefrey2011.motor', [], 'Preparatory activity before speech.'),
          ev('thal', 'thal', 420, 530, 760, .55, 'assumed', 'indefrey2011.motor', [], 'Preparatory activity before speech.'),
          ev('ains', 'ains', 430, 540, 720, .5, 'assumed', 'bohland2006.basic', [[r('ifgop'), floor(.3)]], 'Preparatory activity before speech; its role is disputed.'),
          ev('prcg', 'prcg', 440, 528, 720, .9, 'derived', 'indefrey2011.artic', [[r('ifgop'), r('smg', ['afa'], .85)], [r('sma', ['fat']), floor(.45)]], 'Middle of the 455-600 ms phonetic encoding window.'),
          ev('vsmcA', 'vsmc', 455, 600, 900, 1, 'reported', 'indefrey2011.artic', [[r('prcg'), floor(.2)], [r('cb', ['cbt']), floor(.8)], [r('bg', ['cst']), floor(.8)]]),
          ev('hgS', 'hg', 640, 680, 950, .5, 'derived', 'hamilton2021.latency', [[r('vsmcA')]], 'Hearing one\'s own voice: speech onset plus auditory latency.'),
          ev('stgS', 'stg', 640, 690, 950, .5, 'derived', 'woolnough2022.stg', [[r('vsmcA')]], 'Hearing one\'s own voice: speech onset plus auditory latency.'),
          ev('rstgS', 'rstg', 640, 690, 950, .5, 'derived', 'woolnough2022.stg', [[r('vsmcA')]], 'Hearing one\'s own voice: speech onset plus auditory latency.')] };
    } },

  repetition: {
    name: 'Auditory word repetition', prompt: 'Hear a word, say it back.', output: 'vsmcA', outputName: 'repeated word',
    stimuli: { word: 'real word', pseudo: 'pseudoword' },
    build(stim) {
      const word = stim === 'word', rt = word ? 953 : 1054, T = 1500;
      const lex = word ? [r('mtg', ['ifof'], .45)] : [];
      return { T, zero: 'word starts',
        stages: [
          { name: 'Speech sound analysis', t0: 39, t1: 240, src: 'flinker2015.stg' },
          { name: 'Sound-to-articulation mapping', t0: 240, t1: 581, src: 'flinker2015.broca' },
          { name: 'Motor preparation', t0: 581, t1: rt, src: 'flinker2015.lags' },
          { name: 'Articulation', t0: rt, t1: T, src: 'flinker2015.rt' }],
        marks: [{ t: 340, name: 'Broca\'s area peak', src: 'flinker2015.broca' }, { t: rt, name: 'speech onset', src: 'flinker2015.rt' }],
        note: word ? 'Real words can also use a weaker route through meaning. Its efficiency (45%) is hand-set.' : 'Pseudowords have no route through meaning, so they depend on the dorsal stream.',
        events: [
          ev('hg', 'hg', 60, 110, 420, .9, 'derived', 'hamilton2021.latency', [], 'Onset 60-80 ms read from a figure; the peak is hand-set after it.'),
          ev('stg', 'stg', 39, 180, 480, 1, 'derived', 'flinker2015.lags', [], 'Broca peak (340 ms) minus the 160 ms lag. No dependency on Heschl\'s gyrus, following Hamilton 2021.'),
          ev('rstg', 'rstg', 39, 180, 480, .8, 'assumed', 'cogan2014.bilat', [], 'Same time as the left side.'),
          ev('spt', 'spt', 160, 265, 560, .85, 'assumed', 'hickok2009.spt', [[r('stg'), r('rstg', [], .4)]], 'Placed between the temporal and frontal peaks.'),
          ev('smg', 'smg', 190, 300, 600, .5, 'assumed', 'rogalsky2015.hg', [[r('stg', ['afp']), r('spt')]], 'Placed between the temporal and frontal peaks.'),
          ...(word ? [ev('mtg', 'mtg', 180, 300, 560, .6, 'assumed', 'hickok2007.streams', [[r('stg'), r('rstg', [], .8)]], 'Meaning route, real words only.')] : []),
          ev('ifgop', 'ifgop', 240, 340, 620, 1, 'reported', 'flinker2015.broca', [[r('stg', ['afl'], .6), r('spt', ['afa']), ...lex]]),
          ev('sma', 'sma', rt - 480, rt - 220, rt + 80, .6, 'assumed', 'alario2006.grad', [], 'Preparatory activity before speech.'),
          ev('bg', 'bg', rt - 420, rt - 160, rt + 120, .55, 'assumed', 'bohland2006.basic', [], 'Preparatory activity before speech.'),
          ev('thal', 'thal', rt - 400, rt - 130, rt + 150, .5, 'assumed', 'bohland2006.basic', [], 'Preparatory activity before speech.'),
          ev('cb', 'cb', rt - 380, rt - 100, rt + 260, .55, 'assumed', 'bohland2006.basic', [], 'Preparatory activity before speech.'),
          ev('ains', 'ains', rt - 420, rt - 150, rt + 120, .45, 'assumed', 'bohland2006.basic', [[r('ifgop'), floor(.3)]], 'Preparatory activity before speech; its role is disputed.'),
          ev('prcg', 'prcg', 400, 581, rt + 120, .9, 'derived', 'flinker2015.lags', [[r('ifgop'), r('spt', ['afa'], .85)]], 'Broca peak (340 ms) plus the 241 ms lag to motor cortex.'),
          ev('vsmcA', 'vsmc', rt - 300, rt, rt + 380, 1, 'derived', 'flinker2015.motor', [[r('prcg'), floor(.2)], [r('cb', ['cbt']), floor(.8)], [r('bg', ['cst']), floor(.8)]], 'Centred on the mean response time.'),
          ev('hgS', 'hg', rt + 40, rt + 80, rt + 400, .5, 'derived', 'hamilton2021.latency', [[r('vsmcA')]], 'Hearing one\'s own voice: speech onset plus auditory latency.'),
          ev('stgS', 'stg', rt + 40, rt + 90, rt + 400, .5, 'derived', 'woolnough2022.stg', [[r('vsmcA')]], 'Hearing one\'s own voice: speech onset plus auditory latency.'),
          ev('rstgS', 'rstg', rt + 40, rt + 90, rt + 400, .5, 'derived', 'woolnough2022.stg', [[r('vsmcA')]], 'Hearing one\'s own voice: speech onset plus auditory latency.')] };
    } },

  reading: {
    name: 'Reading aloud', prompt: 'See a written word, read it out.', output: 'vsmcA', outputName: 'word read aloud',
    stimuli: { regular: 'regular word (e.g. mint)', exception: 'exception word (e.g. pint)', pseudo: 'pseudoword (e.g. nint)' },
    build(stim) {
      const rt = { regular: 734, exception: 738, pseudo: 911 }[stim], T = 1300;
      const lex = r('vot', ['ifof']), sub = r('pcs');
      const conv = [stim === 'exception' ? [lex] : stim === 'pseudo' ? [sub] : [lex, sub]];
      return { T, zero: 'word appears',
        stages: [
          { name: 'Early vision', t0: 50, t1: 150, src: 'tarkiainen1999.early' },
          { name: 'Letter and word recognition', t0: 150, t1: 300, src: 'thesen2012.timing' },
          { name: 'Lexical and sublexical routes', t0: 300, t1: 500, src: 'woolnough2022.routes' },
          { name: 'Motor preparation', t0: 500, t1: rt, src: 'woolnough2022.rt' },
          { name: 'Articulation', t0: rt, t1: T, src: 'woolnough2022.rt' }],
        marks: [{ t: 160, name: 'letters', src: 'thesen2012.timing' }, { t: 225, name: 'words', src: 'thesen2012.timing' }, { t: rt, name: 'speech onset', src: 'woolnough2022.rt' }],
        note: { regular: 'Either route can support a regular word.', exception: 'Exception words need the lexical route in this model.', pseudo: 'Pseudowords need the sublexical route in this model.' }[stim] + ' The authors describe parallel routes; making them strictly necessary is a simplification.',
        events: [
          ev('occ', 'occ', 50, 100, 330, 1, 'reported', 'tarkiainen1999.early'),
          ev('rocc', 'rocc', 50, 100, 330, 1, 'reported', 'tarkiainen1999.early'),
          stim === 'pseudo'
            ? ev('vot', 'vot', 110, 160, 520, .9, 'reported', 'thesen2012.timing', [[r('occ', ['ilf']), r('rocc', ['spl', 'ilf'])]])
            : ev('vot', 'vot', 130, 225, 480, 1, 'reported', 'thesen2012.timing', [[r('occ', ['ilf']), r('rocc', ['spl', 'ilf'])]]),
          ev('ips', 'ips', 170, stim === 'pseudo' ? 500 : 425, 700, stim === 'pseudo' ? .9 : .6, 'derived', 'woolnough2022.freq', [[r('vot')]], 'Frequency effects from about 425 ms for words; later for pseudowords, whose effects were strongest at 500-700 ms.'),
          ev('pcs', 'prcg', 200, 320, 520, .6, 'assumed', 'woolnough2022.pcs', [[r('ips', ['afa'])]], 'Active before the inferior frontal gyrus; exact time hand-set.'),
          ev('ifgop', 'ifgop', 260, 390, 640, .7, 'assumed', 'woolnough2022.order', conv, 'Posterior before anterior inferior frontal gyrus.'),
          ev('ifgtri', 'ifgtri', 300, 425, 660, .8, 'reported', 'woolnough2022.freq', conv),
          ev('sma', 'sma', rt - 350, rt - 150, rt + 80, .55, 'assumed', 'alario2006.grad', [], 'Preparatory activity before speech.'),
          ev('bg', 'bg', rt - 320, rt - 120, rt + 120, .5, 'assumed', 'bohland2006.basic', [], 'Preparatory activity before speech.'),
          ev('thal', 'thal', rt - 300, rt - 100, rt + 140, .5, 'assumed', 'bohland2006.basic', [], 'Preparatory activity before speech.'),
          ev('cb', 'cb', rt - 280, rt - 80, rt + 250, .55, 'assumed', 'bohland2006.basic', [], 'Preparatory activity before speech.'),
          ev('ains', 'ains', rt - 300, rt - 110, rt + 100, .4, 'assumed', 'bohland2006.basic', [[r('ifgop'), floor(.3)]], 'Preparatory activity before speech; its role is disputed.'),
          ev('prcg', 'prcg', rt - 300, rt - 120, rt + 120, .9, 'assumed', 'silva2022.mid', [[r('ifgtri'), r('ifgop')]], 'Speech planning just before onset.'),
          ev('vsmcA', 'vsmc', rt - 220, rt, rt + 380, 1, 'derived', 'woolnough2022.rt', [[r('prcg'), floor(.2)], [r('cb', ['cbt']), floor(.8)], [r('bg', ['cst']), floor(.8)]], 'Centred on the mean response time.'),
          ev('hgS', 'hg', rt + 40, rt + 80, rt + 370, .5, 'derived', 'hamilton2021.latency', [[r('vsmcA')]], 'Hearing one\'s own voice: speech onset plus auditory latency.'),
          ev('stgS', 'stg', rt + 40, rt + 90, rt + 370, .5, 'derived', 'woolnough2022.stg', [[r('vsmcA')]], 'Hearing one\'s own voice: speech onset plus auditory latency.'),
          ev('rstgS', 'rstg', rt + 40, rt + 90, rt + 370, .5, 'derived', 'woolnough2022.stg', [[r('vsmcA')]], 'Hearing one\'s own voice: speech onset plus auditory latency.')] };
    } },

  sentence: {
    name: 'Sentence comprehension', prompt: 'Hear a sentence. Time runs from the critical word.', output: 'ifgtri', outputName: 'integration with the sentence',
    stimuli: { congruous: 'expected word', semantic: 'semantic anomaly', syntactic: 'syntactic anomaly' },
    build(stim) {
      const a = stim === 'semantic' ? 1 : .5, how = 'Order and times from a study of written sentences, applied here to speech.';
      return { T: 1000, zero: 'critical word starts',
        stages: [
          { name: 'Speech sound analysis', t0: 39, t1: 250, src: 'hamilton2021.latency' },
          { name: 'Access to meaning (N400 window)', t0: 250, t1: 500, src: 'kutas2011.spread' },
          { name: stim === 'syntactic' ? 'Syntactic reanalysis (P600 window)' : 'Later integration', t0: 500, t1: 800, src: 'osterhout1993.p600' }],
        marks: [{ t: 450, name: 'N400m peak', src: 'halgren2002.peak' }, ...(stim === 'syntactic' ? [{ t: 500, name: 'P600 window', src: 'osterhout1993.p600' }] : [])],
        note: 'The amplitude difference between expected and anomalous words is qualitative: anomalous words are drawn at twice the size.',
        events: [
          ev('hg', 'hg', 60, 110, 420, .9, 'derived', 'hamilton2021.latency', [], 'Onset 60-80 ms read from a figure; the peak is hand-set after it.'),
          ev('stg', 'stg', 60, 130, 380, .9, 'derived', 'hamilton2021.latency', [], 'Onset 60-80 ms read from a figure; the peak is hand-set after it.'),
          ev('rstg', 'rstg', 60, 130, 380, .8, 'assumed', 'hickok2007.bilateral', [], 'Same time as the left side.'),
          ev('stgN', 'stg', 250, 330, 560, a * .8, 'derived', 'halgren2002.cascade', [[r('stg')]], how + ' The value reported is the onset, 250 ms.'),
          ev('mtg', 'mtg', 250, 365, 620, a, 'derived', 'kutas2011.spread', [[r('stg'), r('rstg', [], .8)]], how),
          ev('atl', 'atl', 270, 400, 640, a, 'derived', 'halgren2002.cascade', [[r('mtg')]], how + ' The value reported is the onset, 270 ms.'),
          ev('ifgop', 'ifgop', 300, 420, 640, a * .8, 'derived', 'halgren2002.cascade', [[r('stgN', ['afl']), r('ifgtri', [], .7)]], how + ' The value reported is the onset, 300 ms.'),
          ev('ag', 'ag', 300, 430, 660, a * .8, 'assumed', 'dronkers2004.five', [[r('mtg', ['afp']), r('stgN')]], 'Known from lesions to matter; its time is hand-set.'),
          ev('ifgtri', 'ifgtri', 370, 450, 700, a, 'derived', 'halgren2002.cascade', [[r('mtg', ['ifof']), r('atl', ['uf'], .8)]], how + ' Onset 370 ms, peak set to the N400m peak.'),
          ...(stim === 'syntactic' ? [ev('stgP', 'stg', 400, 650, 900, .9, 'derived', 'osterhout1993.p600', [[r('stg')], [r('ifgop'), r('ifgtri')]], 'Middle of the 500-800 ms window. The temporal source follows one localisation study and is uncertain.')] : [])]
          .sort((x, y) => ['hg', 'stg', 'rstg', 'stgN', 'mtg', 'atl', 'ifgtri', 'ifgop', 'ag', 'stgP'].indexOf(x.id) - ['hg', 'stg', 'rstg', 'stgN', 'mtg', 'atl', 'ifgtri', 'ifgop', 'ag', 'stgP'].indexOf(y.id)) };
    } },
};

const timelineCache = {};
function timeline(task, stim) {
  const k = task + '/' + stim;
  if (!timelineCache[k]) {
    if (!TASKS[task] || !(stim in TASKS[task].stimuli)) throw new Error('unknown task or stimulus: ' + k);
    timelineCache[k] = TASKS[task].build(stim);
  }
  return timelineCache[k];
}

// ---------------------------------------------------------------- gain propagation
/** lesion: { id: 0..1 } over nodes and tracts. Returns { eventId: gain 0..1 }. Events are listed in dependency order. */
function gains(tl, lesion = {}) {
  const g = {}, intact = id => 1 - Math.min(1, Math.max(0, lesion[id] || 0));
  for (const e of tl.events) {
    let x = intact(e.node);
    for (const group of e.deps) {
      x *= Math.max(...group.map(a => 'floor' in a ? a.floor
        : a.eff * g[a.from] * a.via.reduce((p, t) => p * intact(t), 1)));
    }
    g[e.id] = x;
  }
  // Report gains relative to the intact network, so intact = 1 for every event.
  return g;
}
const intactCache = new Map();
function relativeGains(tl, lesion = {}) {
  if (!intactCache.has(tl)) intactCache.set(tl, gains(tl, {}));
  const g0 = intactCache.get(tl), g = gains(tl, lesion), out = {};
  for (const k in g) out[k] = g0[k] ? g[k] / g0[k] : 0;
  return out;
}

/** Smooth rise from `on` to `pk`, decay to about 5% by `off`. Shape is illustrative. */
function bump(e, t) {
  const s = t < e.pk ? (e.pk - e.on) / 2.45 : (e.off - e.pk) / 2.45;
  const v = Math.exp(-((t - e.pk) ** 2) / (2 * s * s));
  return v < .02 ? 0 : v;
}
function activity(tl, g, node, t) {
  let a = 0;
  for (const e of tl.events) if (e.node === node) a += e.amp * g[e.id] * bump(e, t);
  return Math.min(1, a);
}
/** Active tracts at time t: { tract: { level, dir } }. Dir +1 runs a -> b. */
function flows(tl, g, lesion, t) {
  const by = Object.fromEntries(tl.events.map(e => [e.id, e])), out = {};
  for (const e of tl.events) for (const group of e.deps) for (const a of group) {
    if (!a.via || !a.via.length) continue;
    const s = by[a.from], mid = (s.pk + e.pk) / 2, w = Math.max(45, (e.pk - s.pk) / 2);
    const level = g[a.from] * s.amp * Math.exp(-((t - mid) ** 2) / (2 * w * w));
    for (const id of a.via) {
      const l = level * (1 - (lesion[id] || 0));
      if (l > .05 && l > (out[id]?.level || 0)) out[id] = { level: Math.min(1, l), dir: TRACTS[id].b.includes(e.node) || !TRACTS[id].b.includes(s.node) ? 1 : -1 };
    }
  }
  return out;
}
const stageAt = (tl, t) => tl.stages.find(s => t >= s.t0 && t < s.t1) || null;

// ---------------------------------------------------------------- lesion profile
// Hand-set teaching weights (0..1): how much a full lesion of each part lowers each
// domain. NOT fitted to patients. Directions follow the evidence lines above.
const DOMAINS = {
  fluency: 'Fluency', comprehension: 'Comprehension', repetition: 'Repetition',
  naming: 'Naming', planning: 'Articulatory planning', reading: 'Reading',
};
const WEIGHTS = {
  hg:     { comprehension: .2, repetition: .25 },
  stg:    { comprehension: .35, repetition: .45, naming: .3 },
  spt:    { repetition: .55, naming: .15 },
  smg:    { repetition: .35, naming: .2, reading: .1 },
  ag:     { comprehension: .3, naming: .2, reading: .3 },
  mtg:    { comprehension: .5, naming: .45, reading: .15 },
  atl:    { comprehension: .2, naming: .35 },
  ifgop:  { fluency: .35, repetition: .15, naming: .08, planning: .55 },
  ifgtri: { fluency: .2, comprehension: .25, naming: .3 },
  prcg:   { fluency: .2, repetition: .15, naming: .05, planning: .7 },
  vsmc:   { fluency: .15, planning: .35 },
  ains:   { fluency: .15, repetition: .05, naming: .05, planning: .35 },
  occ:    { reading: .45 },
  rocc:   {},
  vot:    { reading: .75, naming: .05 },
  ips:    { reading: .3 },
  sma:    { fluency: .45, naming: .1 },
  bg:     { fluency: .2, comprehension: .1, naming: .1 },
  thal:   { fluency: .15, comprehension: .1, naming: .25 },
  cb:     { fluency: .05, planning: .2 },
  rstg:   { comprehension: .1 },
  afl:    { fluency: .15, repetition: .4, naming: .15 },
  afa:    { fluency: .35, repetition: .25, naming: .1 },
  afp:    { comprehension: .1, repetition: .35, naming: .1 },
  ifof:   { comprehension: .3, naming: .2 },
  uf:     { comprehension: .05, naming: .2 },
  ilf:    { comprehension: .1, naming: .05, reading: .55 },
  fat:    { fluency: .4, naming: .15 },
  spl:    { reading: .6 },
  cst:    { fluency: .2 },
  cbt:    { planning: .15 },
};
/** Deficit per domain: 1 - product over lesions of (1 - weight x lesion). */
function profile(lesion = {}) {
  const out = {};
  for (const d in DOMAINS) {
    let keep = 1;
    for (const id in lesion) keep *= 1 - (WEIGHTS[id]?.[d] || 0) * lesion[id];
    out[d] = 1 - keep;
  }
  return out;
}

// Kertesz & Poole 1974, Table II: raw score ranges on 0-10 scales, copied as printed.
const KP1974 = [
  { id: 'global', name: 'Global aphasia', fluency: [0, 4], comprehension: [0, 3.9], repetition: [0, 4.9], naming: [0, 6] },
  { id: 'broca', name: 'Broca\'s aphasia', fluency: [0, 4], comprehension: [4, 10], repetition: [0, 7.9], naming: [0, 8] },
  { id: 'isolation', name: 'Isolation aphasia', fluency: [0, 5], comprehension: [0, 4], repetition: [5, 10], naming: [0, 6] },
  { id: 'tcm', name: 'Transcortical motor aphasia', fluency: [0, 5], comprehension: [5, 10], repetition: [8, 10], naming: [0, 8] },
  { id: 'wernicke', name: 'Wernicke\'s aphasia', fluency: [5, 10], comprehension: [0, 6.9], repetition: [0, 7.9], naming: [0, 7] },
  { id: 'tcs', name: 'Transcortical sensory aphasia', fluency: [5, 10], comprehension: [0, 6.9], repetition: [8, 10], naming: [0, 9] },
  { id: 'conduction', name: 'Conduction aphasia', fluency: [5, 10], comprehension: [7, 10], repetition: [0, 6.9], naming: [0, 9] },
  { id: 'anomic', name: 'Anomic aphasia', fluency: [5, 10], comprehension: [7, 10], repetition: [7, 10], naming: [0, 9] },
];
// Claims shown beside the classifier, the labs and the sentence task.
const EXTRA_EV = {
  classifier: ['kertesz1974.table', 'landrigan2021.orth', 'landrigan2021.pred'],
  diva: ['kearney2020.model', 'kearney2020.max', 'parrell2017.adapt', 'parrell2017.wash', 'parrell2017.comp', 'tourville2008.comp'],
  oscillator: ['assaneo2018.rate', 'assaneo2018.model', 'assaneo2019.groups', 'assaneo2019.wm'],
  naming: ['indefrey2011.caveat'], repetition: ['flinker2015.broca', 'saur2008.dorsal'],
  reading: ['woolnough2022.routes', 'woolnough2021.back'], sentence: ['kutas2011.window', 'halgren2002.right', 'gonda2020.source'],
};
const PLANNING_CUT = 5, READING_CUT = 5; // teaching thresholds, no published counterpart

function scores(lesion) {
  const p = profile(lesion), s = {};
  for (const d in p) s[d] = d === 'fluency' ? Math.round(10 * (1 - p[d])) : Math.round(100 * (1 - p[d])) / 10;
  return s;
}
/** Table II for the aphasia type, then two extra teaching rules for speech planning and reading.
 *  The printed table lets fluency 5 count as either side; here 5 is treated as fluent. */
function classify(lesion = {}) {
  const s = scores(lesion), langs = ['comprehension', 'repetition', 'naming'];
  const row = KP1974.find(k => (s.fluency <= 4 ? k.fluency[0] === 0 : k.fluency[0] === 5) && s.fluency >= k.fluency[0] && s.fluency <= k.fluency[1]
    && langs.every(d => s[d] >= k[d][0] && s[d] <= k[d][1]));
  const nonaphasic = s.fluency >= 5 && s.comprehension >= 7 && s.repetition >= 7 && s.naming > 9;
  const aos = s.planning < PLANNING_CUT, alexia = s.reading < READING_CUT;
  let id, name;
  if (row) { id = row.id; name = row.name + (aos ? ' with apraxia of speech' : ''); }
  else if (!nonaphasic) { id = 'unclassified'; name = 'Unclassified: outside the printed ranges'; }
  else if (aos) { id = 'aos'; name = 'Apraxia of speech without aphasia'; }
  else if (alexia) { id = 'alexia'; name = 'Pure alexia'; }
  else { id = 'none'; name = Object.keys(lesion).some(k => lesion[k] > 0) ? 'No syndrome by these rules' : 'Intact'; }
  return { id, name, scores: s, row: row || null, aos, alexia };
}

const full = ids => Object.fromEntries(ids.split(' ').map(k => [k, 1]));
const PRESETS = {
  broca:      { name: 'Broca\'s aphasia', expect: 'broca', lesion: full('ifgop ifgtri prcg ains afa'), src: ['mohr1978.large', 'yourganov2015.broca'], note: 'A large frontal opercular lesion with the anterior arcuate segment.' },
  brocaArea:  { name: 'Lesion limited to Broca\'s area', expect: 'aos', lesion: full('ifgop'), src: ['mohr1978.small', 'ochfeld2010.acute', 'hillis2004.ifg'], note: 'Gives a speech planning disorder here, not Broca\'s aphasia.' },
  wernicke:   { name: 'Wernicke\'s aphasia', expect: 'wernicke', lesion: full('stg mtg ag hg afp'), src: ['yourganov2015.wernicke', 'mesulam2015.wm'], note: 'Cortex and the white matter beneath it.' },
  conduction: { name: 'Conduction aphasia', expect: 'conduction', lesion: full('spt smg afp'), src: ['buchsbaum2011.overlap', 'yourganov2015.conduction'], note: 'Temporoparietal junction. The arcuate long segment is spared on purpose.' },
  global:     { name: 'Global aphasia', expect: 'global', lesion: full('ifgop ifgtri prcg vsmc ains stg mtg spt smg ag atl bg afl afa afp'), src: ['yourganov2015.global'], note: 'A large left middle cerebral artery territory lesion.' },
  tcm:        { name: 'Transcortical motor aphasia', expect: 'tcm', lesion: full('sma fat'), src: ['freedman1984.tcma', 'krainik2003.sma'], note: 'Disconnects the supplementary motor area from inferior frontal cortex.' },
  tcs:        { name: 'Transcortical sensory aphasia', expect: 'tcs', lesion: full('mtg ifof ilf'), src: ['alexander1989.wm', 'boatman2000.sites'], note: 'Temporo-occipital cortex and white matter, with the dorsal route spared.' },
  aos:        { name: 'Apraxia of speech', expect: 'aos', lesion: full('prcg'), src: ['itabashi2016.prcg', 'silva2022.mid'], note: 'Precentral gyrus alone.' },
  alexia:     { name: 'Pure alexia', expect: 'alexia', lesion: full('occ spl'), src: ['damasio1983.lesion', 'cohen2000.callosum'], note: 'Left visual cortex and the splenium: neither visual field reaches the word form area.' },
  anomic:     { name: 'Anomia after anterior temporal resection', expect: 'anomic', lesion: full('atl uf'), src: ['papagno2011.naming', 'schwartz2009.sem'], note: 'Lesion studies found no single site for anomic aphasia (Yourganov 2015).' },
};

// ---------------------------------------------------------------- lab 1: SimpleDIVA
// Kearney et al. 2020, Eqs. 1-4. Everything is a deviation from the target (F1_T = 0).
/** pert: perturbation per trial or block. Returns produced deviation and feedforward command per trial. */
function simpleDiva({ aA, aS, lambda, pert }) {
  let ff = 0; const produced = [], feedforward = [];
  for (const p of pert) {
    const fb = aA * (0 - (ff + p)) + aS * (0 - ff);
    produced.push(ff + fb); feedforward.push(ff);
    ff += lambda * fb;
  }
  return { produced, feedforward };
}
const maxCompensation = ({ aA, aS }) => aA + aS > 0 ? aA / (aA + aS) : 0;
const repeat = (n, v) => Array(n).fill(v);
const rampTo = (n, v) => Array.from({ length: n }, (_, i) => v * (i + 1) / n);
const schedule = ([base, ramp, hold, after], size) => [...repeat(base, 0), ...rampTo(ramp, size), ...repeat(hold, size), ...repeat(after, 0)];
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;

const PARRELL_PHASES = [30, 0, 90, 50]; // abrupt condition: baseline, ramp, hold, washout trials
/** The paper's probes: last 10 trials of the hold, first 10 trials after it. */
function adaptationProbes(par, phases = PARRELL_PHASES, size = -150) {
  const { produced } = simpleDiva({ ...par, pert: schedule(phases, size) }), end = phases[0] + phases[1] + phases[2];
  return { late: mean(produced.slice(end - 10, end)), washout: mean(produced.slice(end, end + 10)), single: par.aA * -size };
}
// Controls and patients: aA from the within-trial compensation read off Fig. 3b
// (4 and 12 Hz for a -150 Hz shift); aS and lambda fitted to the two published
// probes by grid search. Three values, three parameters: a description, not a test.
// In patients aS is poorly constrained (0.145 and 0.31 fit about equally well).
const DIVA_PRESETS = {
  control:  { name: 'Healthy controls (Parrell 2017)', aA: .0267, aS: .088, lambda: .595, src: 'parrell2017.adapt' },
  ataxia:   { name: 'Cerebellar degeneration (Parrell 2017)', aA: .08, aS: .145, lambda: .003, src: 'parrell2017.adapt' },
  kearney:  { name: 'Joint fit to several datasets (Kearney 2020)', aA: .18, aS: .29, lambda: .14, src: 'kearney2020.f1' },
};
// Published SimpleDIVA fits, used to check this implementation (phases in 3-trial blocks; Ballard in trials).
const KEARNEY_SIMS = [
  { name: 'Haenchen/Scott, F1', aA: .23, aS: .17, lambda: .09, phases: [19, 1, 20, 20], published: 31.6, tol: 5 },
  { name: 'Ballard, F1', aA: .33, aS: .48, lambda: .27, phases: [73, 59, 115, 40], published: 36.5, tol: 5 },
  { name: 'Daliri, F1', aA: .10, aS: 0, lambda: .10, phases: [6, 6, 12, 6], published: 21.3, tol: 5 },
  { name: 'Chao/Daliri gradual, F1', aA: .19, aS: .38, lambda: .08, phases: [15, 15, 15, 15], published: 24.2, tol: 5 },
  { name: 'Chao/Daliri sudden, F1', aA: .16, aS: .21, lambda: .07, phases: [15, 0, 30, 15], published: 23.7, tol: 5 },
  { name: 'Abur, voice pitch', aA: .93, aS: 0, lambda: .02, phases: [7, 20, 13, 13], published: 85.25, tol: 10 },
];
function holdCompensation({ aA, aS, lambda, phases }) {
  const { produced } = simpleDiva({ aA, aS, lambda, pert: schedule(phases, 100) }), s = phases[0] + phases[1];
  return -mean(produced.slice(s, s + phases[2]));
}

// ---------------------------------------------------------------- lab 2: Wilson-Cowan speech-motor oscillator
// Assaneo & Poeppel 2018, Eqs. 1-4 with their a, b, c, d, rho and k. The paper does not
// give the sigmoid. With the usual logistic S(x) = 1/(1+exp(-x)) their tau of 60 ms peaks
// near 3.5 Hz, so tau is set to 47 ms here to recover the published peak at 4.5 Hz.
const WC = { a: 10, b: 10, c: 10, d: 2, rhoE: -1.5, rhoI: -3.2, k: .5, tau: 47, drive: .5 };
const RATES = [2.5, 3.5, 4.5, 5.5, 6.5];
// Mean auditory-motor PLV change from baseline (%), read by eye from Fig. 3B of the paper.
const MEG_PLV = [2, 3, 5, 2, 1];
const sigmoid = x => 1 / (1 + Math.exp(-x));
/** RK4 integration. Drive on from t = 1 s. Returns samples every dt seconds. */
function oscillator(rate, par = {}, T = 4, dt = .002) {
  const { a, b, c, d, rhoE, rhoI, k, tau, drive } = { ...WC, ...par }, ts = tau / 1000;
  const A = t => t >= 1 ? drive * Math.sin(2 * Math.PI * rate * (t - 1)) : 0;
  const f = (E, I, x) => [(-E + sigmoid(rhoE + c * E - a * I + k * x)) / ts, (-I + sigmoid(rhoI + b * E - d * I)) / ts];
  let E = .03, I = .05; const t = [], motor = [], audio = [];
  for (let i = 0; i < T / dt; i++) {
    const s = i * dt; t.push(s); motor.push(E - I); audio.push(A(s));
    const k1 = f(E, I, A(s)), k2 = f(E + dt / 2 * k1[0], I + dt / 2 * k1[1], A(s + dt / 2)),
      k3 = f(E + dt / 2 * k2[0], I + dt / 2 * k2[1], A(s + dt / 2)), k4 = f(E + dt * k3[0], I + dt * k3[1], A(s + dt));
    E += dt / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]); I += dt / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
  }
  return { t, motor, audio };
}
/** Steady-state half peak-to-peak amplitude of E - I at the driven rate. */
function responseAmplitude(rate, par = {}) {
  const { motor } = oscillator(rate, par, 4, .004), x = motor.slice(Math.floor(motor.length * .6));
  return (Math.max(...x) - Math.min(...x)) / 2;
}
function resonance(par = {}, lo = 1.5, hi = 9, step = .25) {
  const out = [];
  for (let f = lo; f <= hi + 1e-9; f += step) out.push([Math.round(f * 100) / 100, responseAmplitude(f, par)]);
  return out;
}

const LanguageModel = { NODES, TRACTS, TASKS, timeline, gains, relativeGains, bump, activity, flows, stageAt,
  DOMAINS, WEIGHTS, profile, scores, classify, KP1974, PRESETS, PLANNING_CUT, READING_CUT, EXTRA_EV,
  simpleDiva, maxCompensation, schedule, adaptationProbes, DIVA_PRESETS, KEARNEY_SIMS, holdCompensation, PARRELL_PHASES,
  WC, RATES, MEG_PLV, oscillator, responseAmplitude, resonance };
if (typeof module !== 'undefined') module.exports = LanguageModel;
