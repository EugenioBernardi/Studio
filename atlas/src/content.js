import { simHH } from '../models/hodgkin-huxley.js';
import { simFHN, fhnV, fhnW } from '../models/fitzhugh-nagumo.js';
import { simLIF, lifRate } from '../models/integrate-and-fire.js';
import { simSTDP, stdpWindow } from '../models/stdp.js';
import { simEI } from '../models/ei-balance.js';
import { simHopfield, SIDE } from '../models/attractor-memory.js';
import { simDDM, ddmExact } from '../models/drift-diffusion.js';
import { simEpileptor } from '../models/epileptor.js';
import { simBeta } from '../models/parkinson-beta.js';
import { simCoherence, cohGain } from '../models/coherence.js';
import { simSyntax } from '../models/syntax.js';

const seq = (a, b, n) => Array.from({ length: n }, (_, i) => a + (b - a) * i / (n - 1));
const fx = (x, d = 1) => Number.isFinite(x) ? x.toFixed(d) : 'none';
const pct = x => Number.isFinite(x) ? Math.round(x * 100) + '%' : 'none';
const hist = (xs, lo, hi, n) => { const y = new Array(n).fill(0), w = (hi - lo) / n; for (const x of xs) { const i = Math.floor((x - lo) / w); if (i >= 0 && i < n) y[i]++; } return { x: y.map((_, i) => lo + (i + .5) * w), y, w }; };

// PubMed-checked references. "note" flags what could not be checked.
export const REFS = {
  hh52: ['Hodgkin AL, Huxley AF', 1952, 'A quantitative description of membrane current and its application to conduction and excitation in nerve', 'J Physiol 117:500', '10.1113/jphysiol.1952.sp004764', '12991237'],
  claes: ['Claes L, et al.', 2001, 'De novo mutations in the sodium-channel gene SCN1A cause severe myoclonic epilepsy of infancy', 'Am J Hum Genet 68:1327', '10.1086/320609', '11359211'],
  yu: ['Yu FH, et al.', 2006, 'Reduced sodium current in GABAergic interneurons in a mouse model of severe myoclonic epilepsy in infancy', 'Nat Neurosci 9:1142', '10.1038/nn1754', '16921370', 'A correction to this article was published in 2007.'],
  rasminsky: ['Rasminsky M', 1973, 'The effects of temperature on conduction in demyelinated single nerve fibers', 'Arch Neurol 28:287', '10.1001/archneur.1973.00490230023001', '4696011', 'PubMed has no abstract; only the citation was checked.'],
  fitzhugh: ['FitzHugh R', 1961, 'Impulses and physiological states in theoretical models of nerve membrane', 'Biophys J 1:445', '10.1016/s0006-3495(61)86902-6', '19431309'],
  dahlem: ['Dahlem MA, Isele TM', 2013, 'Transient localized wave patterns and their application to migraine', 'J Math Neurosci 3:7', '10.1186/2190-8567-3-7', '23718283'],
  lapicque: ['Brunel N, van Rossum MCW', 2007, 'Lapicque\u2019s 1907 paper: from frogs to integrate-and-fire', 'Biol Cybern 97:337', '10.1007/s00422-007-0190-0', '17968583'],
  gerstner: ['Gerstner W, Naud R', 2009, 'How good are neuron models?', 'Science 326:379', '10.1126/science.1181936', '19833951', 'PubMed has no abstract; only the citation was checked.'],
  vucic: ['Vucic S, Kiernan MC', 2006, 'Novel threshold tracking techniques suggest that cortical hyperexcitability is an early feature of motor neuron disease', 'Brain 129:2436', '10.1093/brain/awl172', '16835248'],
  bipoo: ['Bi GQ, Poo MM', 1998, 'Synaptic modifications in cultured hippocampal neurons: dependence on spike timing, synaptic strength, and postsynaptic cell type', 'J Neurosci 18:10464', '10.1523/JNEUROSCI.18-24-10464.1998', '9852584'],
  markram: ['Markram H, et al.', 1997, 'Regulation of synaptic efficacy by coincidence of postsynaptic APs and EPSPs', 'Science 275:213', '10.1126/science.275.5297.213', '8985014'],
  song: ['Song S, Miller KD, Abbott LF', 2000, 'Competitive Hebbian learning through spike-timing-dependent synaptic plasticity', 'Nat Neurosci 3:919', '10.1038/78829', '10966623'],
  stefan: ['Stefan K, et al.', 2000, 'Induction of plasticity in the human motor cortex by paired associative stimulation', 'Brain 123:572', '10.1093/brain/123.3.572', '10686179'],
  vvs: ['van Vreeswijk C, Sompolinsky H', 1996, 'Chaos in neuronal networks with balanced excitatory and inhibitory activity', 'Science 274:1724', '10.1126/science.274.5293.1724', '8939866'],
  brunel: ['Brunel N', 2000, 'Dynamics of sparsely connected networks of excitatory and inhibitory spiking neurons', 'J Comput Neurosci 8:183', '10.1023/a:1008925309027', '10809012'],
  rubenstein: ['Rubenstein JLR, Merzenich MM', 2003, 'Model of autism: increased ratio of excitation/inhibition in key neural systems', 'Genes Brain Behav 2:255', '10.1034/j.1601-183x.2003.00037.x', '14606691'],
  yizhar: ['Yizhar O, et al.', 2011, 'Neocortical excitation/inhibition balance in information processing and social dysfunction', 'Nature 477:171', '10.1038/nature10360', '21796121'],
  hopfield: ['Hopfield JJ', 1982, 'Neural networks and physical systems with emergent collective computational abilities', 'Proc Natl Acad Sci USA 79:2554', '10.1073/pnas.79.8.2554', '6953413'],
  amit: ['Amit DJ, Gutfreund H, Sompolinsky H', 1985, 'Storing infinite numbers of patterns in a spin-glass model of neural networks', 'Phys Rev Lett 55:1530', '10.1103/PhysRevLett.55.1530', '10031847', 'PubMed has no abstract; only the citation was checked.'],
  wills: ['Wills TJ, et al.', 2005, 'Attractor dynamics in the hippocampal representation of the local environment', 'Science 308:873', '10.1126/science.1108905', '15879220'],
  ruppin: ['Ruppin E, Reggia JA', 1995, 'A neural model of memory impairment in diffuse cerebral atrophy', 'Br J Psychiatry 166:19', '10.1192/bjp.166.1.19', '7894871'],
  ratcliff: ['Ratcliff R, McKoon G', 2008, 'The diffusion decision model: theory and data for two-choice decision tasks', 'Neural Comput 20:873', '10.1162/neco.2008.12-06-420', '18085991'],
  gold: ['Gold JI, Shadlen MN', 2007, 'The neural basis of decision making', 'Annu Rev Neurosci 30:535', '10.1146/annurev.neuro.29.051605.113038', '17600525'],
  frank: ['Frank MJ, et al.', 2007, 'Hold your horses: impulsivity, deep brain stimulation, and medication in parkinsonism', 'Science 318:1309', '10.1126/science.1146157', '17962524'],
  cavanagh: ['Cavanagh JF, et al.', 2011, 'Subthalamic nucleus stimulation reverses mediofrontal influence over decision threshold', 'Nat Neurosci 14:1462', '10.1038/nn.2925', '21946325'],
  jirsa14: ['Jirsa VK, et al.', 2014, 'On the nature of seizure dynamics', 'Brain 137:2210', '10.1093/brain/awu133', '24919973'],
  jirsa17: ['Jirsa VK, et al.', 2017, 'The Virtual Epileptic Patient: individualized whole-brain models of epilepsy spread', 'NeuroImage 145:377', '10.1016/j.neuroimage.2016.04.049', '27477535'],
  proix: ['Proix T, et al.', 2017, 'Individual brain structure and modelling predict seizure propagation', 'Brain 140:641', '10.1093/brain/awx004', '28364550'],
  jirsa23: ['Jirsa V, et al.', 2023, 'Personalised virtual brain models in epilepsy', 'Lancet Neurol 22:443', '10.1016/S1474-4422(23)00008-X', '36972720'],
  holgado: ['Holgado AJN, Terry JR, Bogacz R', 2010, 'Conditions for the generation of beta oscillations in the subthalamic nucleus\u2013globus pallidus network', 'J Neurosci 30:12340', '10.1523/JNEUROSCI.0817-10.2010', '20844130', 'Methods read in full; the equations and parameters come from its Tables 1 and 3.'],
  tinkhauser: ['Tinkhauser G, et al.', 2017, 'Beta burst dynamics in Parkinson\u2019s disease OFF and ON dopaminergic medication', 'Brain 140:2968', '10.1093/brain/awx252', '29053865'],
  little: ['Little S, et al.', 2013, 'Adaptive deep brain stimulation in advanced Parkinson disease', 'Ann Neurol 74:449', '10.1002/ana.23951', '23852650'],
  bronte: ['Bronte-Stewart HM, et al.', 2025, 'Long-term personalized adaptive deep brain stimulation in Parkinson disease: a nonrandomized clinical trial', 'JAMA Neurol 82:1171', '10.1001/jamaneurol.2025.2781', '40982287'],
  fries: ['Fries P', 2015, 'Rhythms for cognition: communication through coherence', 'Neuron 88:220', '10.1016/j.neuron.2015.09.034', '26447583'],
  womelsdorf: ['Womelsdorf T, et al.', 2007, 'Modulation of neuronal interactions through neuronal synchronization', 'Science 316:1609', '10.1126/science.1139597', '17569862'],
  schneider: ['Schneider M, et al.', 2021, 'A mechanism for inter-areal coherence through communication based on connectivity and oscillatory power', 'Neuron 109:4050', '10.1016/j.neuron.2021.09.037', '34637706'],
  akam: ['Akam T, Kullmann DM', 2014, 'Oscillatory multiplexing of population codes for selective communication in the mammalian brain', 'Nat Rev Neurosci 15:111', '10.1038/nrn3668', '24434912'],
  uhlhaas: ['Uhlhaas PJ, Singer W', 2010, 'Abnormal neural oscillations and synchrony in schizophrenia', 'Nat Rev Neurosci 11:100', '10.1038/nrn2774', '20087360'],
  ding: ['Ding N, et al.', 2016, 'Cortical tracking of hierarchical linguistic structures in connected speech', 'Nat Neurosci 19:158', '10.1038/nn.4186', '26642090'],
  frankyang: ['Frank SL, Yang J', 2018, 'Lexical representation explains cortical entrainment during speech comprehension', 'PLoS One 13:e0197304', '10.1371/journal.pone.0197304', '29771964'],
  martin: ['Martin AE, Doumas LAA', 2017, 'A mechanism for the cortical computation of hierarchical linguistic structure', 'PLoS Biol 15:e2000663', '10.1371/journal.pbio.2000663', '28253256'],
  murphy: ['Murphy E', 2023, 'ROSE: a neurocomputational architecture for syntax', 'arXiv 2303.08877', '10.48550/arXiv.2303.08877', '36994166', 'This is a preprint.'],
  gui: ['Gui P, et al.', 2020, 'Assessing the depth of language processing in patients with disorders of consciousness', 'Nat Neurosci 23:761', '10.1038/s41593-020-0639-1', '32451482'],
  sokoliuk: ['Sokoliuk R, et al.', 2021, 'Covert speech comprehension predicts recovery from acute unresponsive states', 'Ann Neurol 89:646', '10.1002/ana.25995', '33368496'],
};

export const COLS = ['Biophysics', 'Dynamics', 'Computation', 'Disease'];
export const ROWS = [ // a string is a finished model, a pair is a planned one
  ['Synapse', ['Receptor kinetics', 'How AMPA, NMDA and GABA currents take their shape'], ['Short-term plasticity', 'Synapses that tire or warm up within a second'], 'stdp', ['NMDA receptor hypofunction', 'Circuit effects of weaker NMDA signalling']],
  ['Neuron', 'hodgkin-huxley', 'fitzhugh-nagumo', 'integrate-and-fire', ['Channelopathies', 'From a changed channel to a changed neuron']],
  ['Circuit', 'ei-balance', ['Gamma oscillations', 'Rhythm from excitatory and inhibitory loops'], 'attractor-memory', 'parkinson-beta'],
  ['Between regions', ['Conduction delays', 'How distance and myelin time the traffic between regions'], 'coherence', 'syntax', ['Hippocampal diffusion', 'Recall as guided noise, and how dementias might break it']],
  ['Whole brain and behaviour', ['Neural mass models', 'Averaged tissue that produces an EEG'], ['Metastability', 'A brain that never settles into one state'], 'drift-diffusion', 'epileptor'],
];
export const ROUTES = [
  ['From channel to seizure', 'A sodium channel, a circuit that loses its brake, then a whole region that seizes.', ['hodgkin-huxley', 'ei-balance', 'epileptor']],
  ['From spike to memory', 'A minimal neuron, a rule for changing its synapses, then a network that recalls.', ['integrate-and-fire', 'stdp', 'attractor-memory']],
  ['From noise to decision', 'One noisy neuron, a circuit of irregular neurons, then a choice made from noisy evidence.', ['integrate-and-fire', 'ei-balance', 'drift-diffusion']],
  ['What rhythms do', 'A rhythm that harms, one that may route messages, and some that may track grammar. On each page, ask if the rhythm does the work or only accompanies it.', ['parkinson-beta', 'coherence', 'syntax']],
];

const S = (id, label, min, max, step, value, unit = '') => ({ id, label, min, max, step, value, unit });

export const MODELS = {
  'hodgkin-huxley': {
    title: 'Hodgkin\u2013Huxley', tag: 'How a spike is made',
    lead: 'A spike is a race between sodium channels that open quickly and then shut themselves, and potassium channels that open late.',
    sliders: [S('I', 'Injected current', 0, 180, 0.5, 10, '\u00b5A/cm\u00b2'), S('gNa', 'Sodium conductance', 20, 200, 1, 120, 'mS/cm\u00b2'), S('gK', 'Potassium conductance', 5, 80, 1, 36, 'mS/cm\u00b2'), S('temp', 'Temperature', 3, 30, 0.1, 6.3, '\u00b0C')],
    presets: [['Repetitive firing', {}], ['Below threshold', { I: 2 }], ['Depolarisation block', { I: 160 }], ['Sodium channel loss', { gNa: 80 }]],
    run: p => { const r = simHH(p); return {
      say: r.spikes.length === 0 ? 'The current causes no full spike.' : r.spikes.length === 1 ? (p.I > 100 ? 'One spike, then silence: sodium channels stay inactivated, which is depolarisation block.' : 'One spike at the start, then no more: at this current the cell cannot fire repeatedly.') : 'The cell fires repeatedly for as long as the current lasts.',
      read: [['Spikes', r.spikes.length], ['Firing rate', r.spikes.length > 1 ? fx(r.rate, 0) + ' Hz' : 'none'], ['Peak voltage', fx(r.peak, 0) + ' mV']],
      charts: [
        { title: 'Membrane potential', x: 'Time (ms)', y: 'mV', h: 250, xr: [0, 100], yr: [-90, 60], band: [10, 90, 'current on'], series: [{ name: 'V', x: r.t, y: r.V, c: 1 }] },
        { title: 'Channel gates', x: 'Time (ms)', y: 'Open fraction', h: 190, xr: [0, 100], yr: [0, 1], series: [{ name: 'm, sodium activation', x: r.t, y: r.m, c: 1 }, { name: 'h, sodium inactivation', x: r.t, y: r.h, c: 2 }, { name: 'n, potassium activation', x: r.t, y: r.n, c: 3 }] }] }; },
    eq: [['C\\dot V = I - \\bar g_{Na}m^3h\\,(V-E_{Na}) - \\bar g_K n^4 (V-E_K) - g_L(V-E_L)', 'Current balance across the membrane'], ['\\dot x = \\phi\\,[\\alpha_x(V)(1-x) - \\beta_x(V)\\,x],\\quad x\\in\\{m,h,n\\}', 'Each gate opens and closes at voltage-dependent rates'], ['\\phi = 3^{(T-6.3)/10}', 'Kinetics speed up threefold for every 10 \u00b0C']],
    explains: ['Threshold, all-or-none spikes and the refractory period, all from measured currents.', 'Why firing starts abruptly at a high rate rather than slowly from zero.', 'Why a very strong current silences a neuron instead of driving it harder.'],
    fails: ['It describes a squid axon at 6.3 \u00b0C. Cortical neurons have many more channel types.', 'It is a single patch of membrane: no dendrites, no myelin, no conduction.', 'Do not read human temperatures from the temperature slider.'],
    clinic: [['Established', 'De novo SCN1A mutations cause severe myoclonic epilepsy of infancy (Dravet syndrome). All seven patients in the first report carried one.', ['claes']], ['Plausible', 'In mice lacking one Scn1a copy, sodium current falls in inhibitory interneurons and not in pyramidal cells. That may be why losing a sodium channel makes the brain more excitable. This page shows only the single-cell half: less sodium conductance, less firing.', ['yu']], ['Plausible', 'Temperature changes conduction in demyelinated fibres, the usual explanation for heat-sensitive symptoms in multiple sclerosis. The slider shows spikes getting shorter and smaller with warmth, but this model has no myelin and cannot show conduction block.', ['rasminsky']]],
    links: [['fitzhugh-nagumo', 'keeps the same behaviour in two variables'], ['integrate-and-fire', 'drops the spike shape altogether'], ['ei-balance', 'shows what happens when inhibitory cells weaken']],
    refs: ['hh52'] },

  'fitzhugh-nagumo': {
    title: 'FitzHugh\u2013Nagumo', tag: 'The geometry of excitability',
    lead: 'Strip a neuron down to a fast variable and a slow one, and threshold, spikes and rhythmic firing become shapes you can see.',
    sliders: [S('I', 'Input current', 0, 1.8, 0.01, 0.5), S('eps', 'Speed of recovery', 0.01, 0.3, 0.005, 0.08), S('v0', 'Starting v', -2.2, 2.2, 0.05, -1.2), S('w0', 'Starting w', -0.9, 2, 0.05, -0.6)],
    presets: [['Rhythmic firing', {}], ['Single spike', { I: 0, v0: -0.5, w0: -0.6 }], ['Failed spike', { I: 0, v0: -0.75, w0: -0.6 }], ['Block', { I: 1.6 }]],
    hint: 'Click the phase plane to start from that point.',
    run: p => { const r = simFHN(p), g = seq(-2.3, 2.3, 200); return {
      say: r.amplitude > 1 ? 'The crossing point is unstable, so the system circles it forever: rhythmic firing.' : r.fixed.stable ? (r.fixed.v > 0 ? 'The crossing point is stable again, but at a high v: the system is stuck excited and cannot fire. This is block.' : Math.max(...r.v) > 1 ? 'The crossing point is stable, but this start lay beyond the divide: one full loop, a spike, then rest.' : 'The crossing point is stable, and this start fell short of the divide: it returns to rest without a spike.') : 'The crossing point is unstable, with a small rhythm around it.',
      read: [['Resting point', r.fixed.stable ? 'stable' : 'unstable'], ['Swing in v', fx(r.amplitude, 2)], ['Cycles, second half', r.cycles]],
      charts: [
        { title: 'Phase plane', x: 'v (fast)', y: 'w (recovery)', h: 300, xr: [-2.3, 2.3], yr: [-1, 2.4], click: (x, y) => ({ v0: x, w0: y }), series: [{ name: 'trajectory', x: r.v, y: r.w, c: 1, path: true }, { name: 'v stops changing', x: g, y: g.map(v => fhnV(v, p.I)), c: 2, dash: true }, { name: 'w stops changing', x: g, y: g.map(v => fhnW(v, .7, .8)), c: 3, dash: true }], dots: [[r.fixed.v, r.fixed.w, r.fixed.stable]] },
        { title: 'The same run over time', x: 'Time (dimensionless)', y: 'Value', h: 190, xr: [0, 200], yr: [-2.4, 2.4], series: [{ name: 'v', x: r.t, y: r.v, c: 1 }, { name: 'w', x: r.t, y: r.w, c: 2 }] }] }; },
    eq: [['\\dot v = v - \\tfrac{v^3}{3} - w + I', 'Fast, voltage-like variable'], ['\\dot w = \\varepsilon\\,(v + a - b\\,w)', 'Slow recovery, with a = 0.7 and b = 0.8']],
    explains: ['Threshold is a region of the plane where nearby starts part ways, not a fixed voltage.', 'Rhythmic firing appears when the crossing point loses stability, here at I \u2248 0.33, and ends at I \u2248 1.42.', 'The same picture applies to many excitable systems, including heart muscle and chemical waves.'],
    fails: ['The variables have no units and do not correspond to particular channels.', 'It cannot start firing at an arbitrarily low rate, as many cortical neurons can.', 'Threshold is slightly blurred: intermediate spikes exist.'],
    clinic: [['Speculative', 'Spreading versions of excitable models are used for cortical spreading depression. One such study relates wave size and duration to migraine with and without aura, and argues that the waves cause the headache. The authors themselves call that idea controversial.', ['dahlem']]],
    links: [['hodgkin-huxley', 'is the detailed model this one simplifies'], ['epileptor', 'uses the same fast\u2013slow logic to start and stop seizures']],
    refs: ['fitzhugh'] },

  'integrate-and-fire': {
    title: 'Integrate-and-fire', tag: 'The smallest useful neuron',
    lead: 'A leaky bucket with an overflow mark. It ignores how spikes look and keeps only when they happen.',
    sliders: [S('I', 'Input current', 0, 0.5, 0.005, 0.2, 'nA'), S('sigma', 'Membrane noise', 0, 8, 0.1, 0, 'mV'), S('tau', 'Time constant', 5, 50, 1, 20, 'ms'), S('R', 'Input resistance', 40, 200, 5, 100, 'M\u03a9')],
    presets: [['Regular firing', {}], ['Just below threshold', { I: 0.14 }], ['Fired by noise', { I: 0.14, sigma: 4 }], ['Strong drive', { I: 0.45 }]],
    run: p => { const r = simLIF({ ...p, T: 500 }), long = simLIF({ ...p, T: 10000 }), g = seq(0, .5, 251), ex = lifRate(p), rheo = 15 / p.R; return {
      say: p.I * p.R > 15 ? (p.sigma ? 'The mean input reaches threshold, and noise jitters the spikes.' : 'The input reaches threshold, so the cell fires like a clock.') : long.rate > 0 ? 'The mean input stays below threshold. Every spike is caused by noise, so firing is irregular.' : 'The voltage settles below threshold and the cell stays silent.',
      read: [['Rate over 10 s', fx(long.rate, 1) + ' Hz'], ['Exact rate, no noise', fx(ex, 1) + ' Hz'], ['Irregularity (CV)', fx(long.cv, 2)], ['Rheobase', fx(rheo, 3) + ' nA']],
      charts: [
        { title: 'Membrane potential', x: 'Time (ms)', y: 'mV', h: 220, xr: [0, 500], yr: [-85, -30], hline: [-50, 'threshold'], ticks: r.spikes, series: [{ name: 'V', x: r.t, y: r.V, c: 1 }] },
        { title: 'Rate against input', x: 'Input current (nA)', y: 'Hz', h: 210, xr: [0, .5], yr: [0, Math.max(60, lifRate({ ...p, I: .5 }) * 1.1)], series: [{ name: 'exact, no noise', x: g, y: g.map(I => lifRate({ ...p, I })), c: 1 }], dots: [[p.I, long.rate, true, 'this run']] }] }; },
    eq: [['\\tau\\,\\dot V = -(V - V_{rest}) + R\\,I + \\text{noise}', 'Below threshold the membrane is a leaky capacitor'], ['V \\ge V_{th}\\ \\Rightarrow\\ \\text{spike},\\ V \\to V_{reset}', 'Threshold \u221250 mV, reset and rest \u221265 mV, 2 ms refractory'], ['r = \\Big[t_{ref} + \\tau \\ln\\frac{RI}{RI - \\theta}\\Big]^{-1}', 'Exact rate without noise, with \u03b8 = 15 mV above rest']],
    explains: ['Rheobase and the shape of the input\u2013output curve.', 'How noise lets a neuron respond to input that is too weak on average.', 'It is cheap enough to simulate large networks.'],
    fails: ['Threshold is fixed. Real thresholds move with recent voltage and firing.', 'No adaptation, bursting or dendrites unless you add them.', 'Spike shape is absent, so it says nothing about what drugs do to channels.'],
    clinic: [['Plausible', 'Threshold-tracking studies measure excitability in the terms this model uses, such as threshold and time constant. In 23 patients with motor neuron disease, short-interval intracortical inhibition was 3.6% against 8.5% in controls, which the authors read as early cortical hyperexcitability.', ['vucic']]],
    links: [['hodgkin-huxley', 'puts back the channels'], ['ei-balance', 'connects a thousand of these cells'], ['stdp', 'lets this cell\u2019s synapses learn']],
    refs: ['lapicque', 'gerstner'] },

  'stdp': {
    title: 'Spike-timing plasticity', tag: 'Synapses that compete', slow: true,
    lead: 'If an input fires just before the neuron does, it is strengthened. If it fires just after, it is weakened. Inputs that fire together win.',
    sliders: [S('corr', 'Shared timing in group one', 0.05, 0.6, 0.05, 0.2), S('ratio', 'Depression relative to potentiation', 0.8, 1.5, 0.01, 1.15), S('tauM', 'Depression window', 5, 50, 1, 20, 'ms')],
    presets: [['Competition', {}], ['Strong shared timing', { corr: 0.5 }], ['Too much potentiation', { ratio: 0.9 }], ['Too much depression', { ratio: 1.5, corr: 0.05 }]],
    run: p => { const r = simSTDP(p), g = seq(-80, 80, 321), h = hist(r.weights.map(w => Math.min(w, .9999)), 0, 1, 20), a = r.finalCorrelated, b = r.finalIndependent; return {
      say: r.postRate < 0.5 ? 'The neuron barely fires, so almost nothing is learned.' : a - b > .3 ? 'The inputs that share timing have taken over, and the rest have weakened.' : a > .8 && b > .8 ? 'Nearly every synapse has grown to its maximum, so the neuron has learned nothing selective.' : 'Neither group has clearly won.',
      read: [['Group one, shared timing', pct(a)], ['Group two, independent', pct(b)], ['Output rate', fx(r.postRate, 1) + ' Hz']],
      charts: [
        { title: 'The learning rule', x: 'Postsynaptic minus presynaptic spike time (ms)', y: '% of max weight', h: 200, xr: [-80, 80], yr: [-1.6, 1.2], hline: [0, ''], series: [{ name: 'input first: stronger', x: g.filter(x => x > 0), y: g.filter(x => x > 0).map(x => 100 * stdpWindow(x, p)), c: 1 }, { name: 'input second: weaker', x: g.filter(x => x < 0), y: g.filter(x => x < 0).map(x => 100 * stdpWindow(x, p)), c: 3 }] },
        { title: 'Two hundred synapses over 200 seconds', x: 'Time (s)', y: 'Mean weight', h: 200, xr: [0, 200], yr: [0, 1], series: [{ name: 'group one, shared timing', x: r.time, y: r.correlated, c: 1 }, { name: 'group two, independent', x: r.time, y: r.independent, c: 2 }] },
        { title: 'Final weights', x: 'Weight (fraction of maximum)', y: 'Synapses', h: 160, xr: [0, 1], yr: [0, Math.max(...h.y) * 1.1], series: [{ name: 'synapses', x: h.x, y: h.y, c: 1, bars: h.w }] }] }; },
    eq: [['\\Delta w = +A_+\\,e^{-\\Delta t/\\tau_+},\\quad \\Delta t > 0', 'Potentiation. \u0394t is postsynaptic minus presynaptic spike time'], ['\\Delta w = -A_-\\,e^{\\Delta t/\\tau_-},\\quad \\Delta t < 0', 'Depression'], ['0 \\le w \\le w_{max}', 'Hard limits, which this rule needs to stay bounded']],
    explains: ['How learning can detect cause and effect at the scale of milliseconds.', 'How synapses compete without anyone supervising them.', 'Why a neuron\u2019s total drive stays in check while single synapses change.'],
    fails: ['Pairs of spikes are not enough: rate, dendritic location and neuromodulators also matter.', 'Weights pile up at the two extremes, unlike measured distributions.', 'This version has 200 excitatory inputs and one cell, far fewer than the published simulation.'],
    clinic: [['Established', 'Pairing median nerve stimulation with TMS over motor cortex raises motor evoked potentials for at least 30 to 60 minutes, and only when the two arrive at cortex together.', ['stefan']], ['Plausible', 'That effect may reflect long-term potentiation at cortical synapses. The authors propose this from its timing, speed and specificity, but MEPs do not measure synapses directly.', ['stefan', 'bipoo']]],
    links: [['integrate-and-fire', 'is the neuron being trained here'], ['attractor-memory', 'shows what stored weights can do']],
    refs: ['markram', 'bipoo', 'song'] },

  'ei-balance': {
    title: 'Excitation\u2013inhibition balance', tag: 'Irregular firing from a circuit', slow: true,
    lead: 'When inhibition keeps pace with excitation, a circuit of simple neurons fires slowly and irregularly. Weaken inhibition and it runs away.',
    sliders: [S('g', 'Strength of inhibition', 2, 8, 0.1, 5, '\u00d7'), S('eta', 'External drive', 0.8, 4, 0.1, 1.5, '\u00d7 threshold')],
    presets: [['Balanced', {}], ['Weak inhibition', { g: 3 }], ['Slow bursts', { g: 4.5, eta: 0.9 }], ['Strong inhibition', { g: 8 }]],
    run: p => { const r = simEI(p), t = r.rateTrace.map((_, i) => i + .5), e = [[], []], q = [[], []]; r.times.forEach((x, i) => { const k = r.ids[i] < r.nExc ? 0 : 1; e[k].push(x); q[k].push(r.ids[i]); }); return {
      say: p.g < 4 ? 'Excitation dominates: the network fires close to its limit, fast and regular.' : r.cv > .7 ? 'Inhibition dominates: firing is slower and irregular.' : 'The network sits between the two regimes.',
      read: [['Mean rate', fx(r.rate, 0) + ' Hz'], ['Irregularity (CV)', fx(r.cv, 2)], ['Regime', p.g < 4 ? 'excitation dominates' : 'inhibition dominates']],
      charts: [
        { title: 'Spikes from 100 of 1,000 neurons', x: 'Time (ms)', y: 'Neuron', h: 290, xr: [200, 600], yr: [0, 100], noY: true, series: [{ name: 'excitatory', x: e[0], y: q[0], c: 1, points: true }, { name: 'inhibitory', x: e[1], y: q[1], c: 3, points: true }] },
        { title: 'Population rate', x: 'Time (ms)', y: 'Hz', h: 170, xr: [200, 600], yr: [0, Math.max(20, ...r.rateTrace.slice(200)) * 1.05], series: [{ name: 'all neurons', x: t, y: r.rateTrace, c: 1 }] }] }; },
    eq: [['\\tau\\,\\dot V_i = -V_i + \\tau\\!\\!\\sum_{j\\in E_i}\\! J\\,\\delta(t-t_j-D) - \\tau\\!\\!\\sum_{j\\in I_i}\\! gJ\\,\\delta(t-t_j-D) + \\text{ext}', 'Each cell gets 80 excitatory and 20 inhibitory inputs after a 1.5 ms delay'], ['g > 4\\ \\Rightarrow\\ \\text{inhibition dominates}', 'Four times as many excitatory inputs, so inhibition must be more than four times stronger']],
    explains: ['Why cortical spike trains look random though single neurons can be precise.', 'Why losing inhibition changes the kind of activity, not only its amount.', 'How networks react to input faster than their single cells.'],
    fails: ['The external input is itself random, so part of the irregularity is supplied from outside. The original theory shows it also arises with constant input.', 'This is a 1,000-cell reduction of a much larger network, so rates are higher than in cortex and cells share more input.', 'All cells of a type are identical, and connections have no distance or layers.', '\u201cE/I ratio\u201d has no single agreed clinical measure, so mapping this slider to a patient is not justified.'],
    clinic: [['Plausible', 'Raising the excitability of excitatory cells in mouse prefrontal cortex impaired social behaviour and raised 30\u201380 Hz power. Raising the excitability of inhibitory cells partly rescued the social deficit.', ['yizhar']], ['Plausible', 'In the Scn1a mouse, sodium current is lost selectively in inhibitory interneurons. In this model that would act like moving the inhibition slider to the left.', ['yu']], ['Speculative', 'Some forms of autism may arise from too much excitation relative to inhibition. This was proposed as a hypothesis and remains one.', ['rubenstein']]],
    links: [['integrate-and-fire', 'is the neuron used here'], ['hodgkin-huxley', 'shows what channel loss does inside one cell'], ['epileptor', 'describes the seizure a failing balance may allow'], ['parkinson-beta', 'shows an excitatory\u2013inhibitory loop that locks into a rhythm']],
    refs: ['vvs', 'brunel'] },

  'attractor-memory': {
    title: 'Attractor memory', tag: 'Recall from a fragment',
    lead: 'Store a picture in the connections, show the network a damaged copy, and it falls back into the original.',
    sliders: [S('P', 'Stored pictures', 1, 100, 1, 8), S('noise', 'Damage to the cue', 0, 0.5, 0.01, 0.25), S('loss', 'Synapses lost', 0, 0.98, 0.01, 0), S('target', 'Picture to recall', 1, 4, 1, 1)],
    presets: [['Complete a picture', {}], ['Overloaded', { P: 90 }], ['Half the synapses gone', { loss: 0.5 }], ['Loss with little spare capacity', { P: 40, loss: 0.7 }]],
    run: p => { const r = simHopfield({ ...p, target: p.target - 1 }); return {
      say: r.overlap > .95 ? 'The network recovers the stored picture.' : r.overlap > .7 ? 'Recall is partial: the picture is recognisable, with errors.' : 'Recall fails: the network settles somewhere else.',
      read: [['Match before', pct((1 + r.startOverlap) / 2)], ['Match after', pct((1 + r.overlap) / 2)], ['Load (limit about 0.138)', fx(r.load, 3)]],
      charts: [
        { title: 'Stored, shown and recalled', grids: [['stored', r.goal], ['shown', r.cue], ['recalled', r.state]], side: SIDE },
        { title: 'Settling', x: 'Updates per neuron', y: 'Overlap', h: 190, xr: [0, 8], yr: [-.3, 1.05], hline: [0, ''], series: [{ name: 'target picture', x: r.time, y: r.trace.map(a => a[Math.min(p.target, p.P) - 1]), c: 1 }] }] }; },
    eq: [['W_{ij} = \\frac1N \\sum_{\\mu=1}^{P} \\xi_i^\\mu \\xi_j^\\mu,\\quad W_{ii}=0', 'Each picture strengthens links between units that agree'], ['s_i \\leftarrow \\operatorname{sign}\\Big(\\sum_j W_{ij}s_j\\Big)', 'Units update one at a time'], ['P_{max} \\approx 0.138\\,N', 'Beyond about 55 random pictures for 400 units, recall collapses']],
    explains: ['Memory addressed by content: a part retrieves the whole.', 'Graceful decline: many synapses can go before recall fails, if there is spare capacity.', 'Sudden collapse when too much is stored.'],
    fails: ['Symmetric connections and two-state units are not biological.', 'New memories overwrite nothing until everything fails at once. Real forgetting is not like that.', 'The capacity limit is for random pictures. Similar memories interfere much sooner.'],
    clinic: [['Plausible', 'Place cells in rat hippocampus switched abruptly and together as an environment was morphed from square to circle, as attractor networks do.', ['wills']], ['Speculative', 'Deleting synapses in a related network reproduces progressive memory loss with relative sparing of remote memories, as seen in Alzheimer\u2019s disease. This is a model result that yields predictions, not a test in patients.', ['ruppin']]],
    links: [['stdp', 'is one way such weights could be learned'], ['ei-balance', 'adds the inhibition this network leaves out']],
    refs: ['hopfield', 'amit'] },

  'drift-diffusion': {
    title: 'Drift-diffusion', tag: 'Deciding under uncertainty',
    lead: 'Evidence arrives noisily and accumulates until it reaches a bound. Set the bounds close together and you are fast and wrong.',
    sliders: [S('v', 'Evidence quality (drift)', -3, 4, 0.1, 1), S('a', 'Caution (bound separation)', 0.5, 3, 0.05, 1.5), S('z', 'Starting bias', 0.1, 0.9, 0.01, 0.5), S('ter', 'Non-decision time', 0.1, 0.8, 0.01, 0.3, 's')],
    presets: [['Balanced', {}], ['Hasty', { a: 0.7 }], ['Cautious', { a: 2.6 }], ['Biased start', { z: 0.75, v: 0.3 }]],
    run: p => { const r = simDDM(p), e = ddmExact(p), hi = Math.min(6, Math.max(1.5, e.meanDT * 3.2 + p.ter)), u = hist(r.upper, 0, hi, 50), l = hist(r.lower, 0, hi, 50); return {
      say: Math.abs(p.v) < .05 ? 'There is no evidence either way, so the outcome is noise plus any starting bias.' : p.a < 1 ? 'With bounds this close, noise often decides before the evidence does.' : p.a > 2.2 ? 'Wide bounds average out the noise: slower and more accurate.' : 'Evidence usually wins, and noise causes some errors.',
      read: [['Upper bound chosen', pct(r.pUpper)], ['Exact choice probability', pct(e.pUpper)], ['Mean response', fx(r.meanRT, 2) + ' s'], ['Exact mean response', fx(e.meanDT + p.ter, 2) + ' s']],
      charts: [
        { title: 'Response times at the upper bound', x: 'Response time (s)', y: 'Trials', h: 150, xr: [0, hi], yr: [0, Math.max(5, ...u.y) * 1.1], series: [{ name: 'upper bound', x: u.x, y: u.y, c: 1, bars: u.w }] },
        { title: 'Twelve of 2,000 trials', x: 'Decision time (s)', y: 'Evidence', h: 220, xr: [0, hi], yr: [-.05 * p.a, 1.05 * p.a], hline: [p.a, 'upper bound'], hline2: [0, 'lower bound'], series: [{ name: 'ends at upper bound', c: 1, lines: r.paths.filter(q => q.upper).map(q => q.path) }, { name: 'ends at lower bound', c: 3, lines: r.paths.filter(q => !q.upper).map(q => q.path) }] },
        { title: 'Response times at the lower bound', x: 'Response time (s)', y: 'Trials', h: 150, xr: [0, hi], yr: [0, Math.max(5, ...l.y) * 1.1], series: [{ name: 'lower bound', x: l.x, y: l.y, c: 3, bars: l.w }] }] }; },
    eq: [['dx = v\\,dt + dW,\\quad x(0) = z\\,a', 'Evidence x drifts at rate v with unit noise'], ['\\text{decide when } x \\ge a \\text{ or } x \\le 0', 'The first bound reached gives the choice'], ['P_{upper} = \\frac{1-e^{-2vza}}{1-e^{-2va}}', 'Exact choice probability for non-zero drift']],
    explains: ['The trade-off between speed and accuracy, from a single parameter.', 'Why response times are skewed to the right.', 'It separates ability from caution, which accuracy or mean speed alone cannot.'],
    fails: ['It is for quick choices between two options, not for deliberation over minutes.', 'Different parameter sets can fit sparse data equally well, so check parameter recovery before testing patients.', 'This version cannot make errors slower or faster than correct answers from a central start. That needs trial-to-trial variability.'],
    clinic: [['Established', 'Subthalamic stimulation markedly improves motor symptoms in Parkinson\u2019s disease, and can bring cognitive side effects such as impulsivity.', ['frank']], ['Plausible', 'On stimulation, patients did not slow down for difficult, conflicting choices. In drift-diffusion terms, stimulation reversed the link between frontal theta activity and a raised decision threshold. Try the \u201cHasty\u201d preset.', ['frank', 'cavanagh']]],
    links: [['integrate-and-fire', 'is the same mathematics with one bound and a leak'], ['ei-balance', 'is one source of the noise'], ['parkinson-beta', 'models the nucleus being stimulated']],
    refs: ['ratcliff', 'gold'] },

  'epileptor': {
    title: 'Epileptor', tag: 'How seizures start and stop',
    lead: 'Healthy and seizing are two states of the same tissue. A slow variable carries the system over the edge, and then back.',
    sliders: [S('x0', 'Excitability (x\u2080)', -2.6, -1.2, 0.01, -1.6), S('I1', 'Input to the fast system', 2.4, 3.8, 0.05, 3.1), S('tau0', 'Slowness of the seizure cycle', 1000, 5000, 50, 2850), S('noise', 'Noise', 0, 0.1, 0.005, 0.025)],
    presets: [['Recurrent seizures', {}], ['Near the edge', { x0: -2.02 }], ['Healthy tissue', { x0: -2.4 }], ['Long seizures', { tau0: 4500 }]],
    run: p => { const r = simEpileptor(p), d = r.offsets.map((x, i) => x - r.onsets[i]); return {
      say: r.seizures ? 'The tissue seizes on its own, again and again.' : 'No spontaneous seizures. A strong enough push could still start one.',
      read: [['Seizures in this window', r.seizures], ['Time spent seizing', pct(r.ictalFraction)], ['First seizure lasts', d.length ? fx(d[0], 0) + ' units' : 'none']],
      charts: [
        { title: 'Simulated field potential', x: 'Time (model units)', y: 'x\u2082 \u2212 x\u2081', h: 250, xr: [0, 6000], yr: [-3, 3.5], bands: r.onsets.map((o, i) => [o, r.offsets[i] ?? 6000, i ? '' : 'seizure']), series: [{ name: 'field potential', x: r.t, y: r.lfp, c: 1, thin: true }] },
        { title: 'The slow variable that decides', x: 'Time (model units)', y: 'z', h: 170, xr: [0, 6000], yr: [2, 4.6], bands: r.onsets.map((o, i) => [o, r.offsets[i] ?? 6000, '']), series: [{ name: 'z', x: r.t, y: r.z, c: 2 }] }] }; },
    eq: [['\\dot x_1 = y_1 - f_1(x_1,x_2) - z + I_1', 'Fast discharges'], ['\\dot y_1 = 1 - 5x_1^2 - y_1', 'Recovery of the fast system'], ['\\dot z = \\tfrac{1}{\\tau_0}\\big(4(x_1-x_0) - z\\big)', 'Slow drift into and out of the seizure'], ['\\dot x_2 = -y_2 + x_2 - x_2^3 + I_2 + 0.002\\,g(x_1) - 0.3(z-3.5)', 'Spike-and-wave events on an intermediate scale'], ['\\dot y_2 = \\tfrac{1}{\\tau_2}\\big(-y_2 + f_2(x_2)\\big)', 'Recovery of the spike-and-wave system']],
    explains: ['Abrupt onset with a baseline shift, and discharges that slow down before the end.', 'Why a seizure ends by itself.', 'Why healthy tissue can seize when pushed hard enough: the seizure state is always there.'],
    fails: ['The variables describe behaviour, not mechanism. x\u2080 is not a channel, a drug or a lesion.', 'One region only. Spread needs a connected network.', 'It covers the most common class of seizure in the original taxonomy, not all of them. Time is in model units, not seconds.'],
    clinic: [['Plausible', 'The predicted onset and offset signatures were found in focal seizures recorded in patients and in animals, across syndromes and brain regions.', ['jirsa14']], ['Plausible', 'Networks of Epileptors built from a patient\u2019s own MRI reproduced seizure spread in 15 patients and related to surgical outcome. The patient\u2019s own connectivity did not reliably improve the result.', ['proix', 'jirsa17']], ['Speculative', 'Such models might guide surgical planning. A 2023 review by the developers lists low spatial resolution among the limits and describes clinical use as a future prospect, with trials under way.', ['jirsa23']]],
    links: [['fitzhugh-nagumo', 'introduces the fast\u2013slow idea'], ['ei-balance', 'offers one circuit cause of raised excitability']],
    refs: ['jirsa14'] },

  'parkinson-beta': {
    title: 'Beta rhythm in Parkinson\u2019s', tag: 'A loop that locks', slow: true,
    lead: 'The subthalamic nucleus excites the pallidum, and the pallidum inhibits it back a few milliseconds later. Strengthen that loop, as dopamine loss may do, and it starts to ring at beta frequency.',
    sliders: [S('K', 'Progression (0 healthy, 1 parkinsonian)', 0, 1, 0.01, 1), S('delay', 'Delay between the nuclei', 1, 12, 0.5, 6, 'ms'), S('noise', 'Input noise', 0, 40, 1, 20, 'spikes/s'), S('stim', 'Stimulation strength', 0, 0.9, 0.05, 0), S('trigger', 'Beta level that triggers it (0 = always on)', 0, 25, 0.5, 0, 'spikes/s')],
    presets: [['Parkinsonian', {}], ['Healthy', { K: 0 }], ['Bursts near the edge', { K: 0.3 }], ['Continuous stimulation', { stim: 0.6 }], ['Adaptive stimulation', { K: 0.6, stim: 0.5, trigger: 12 }]],
    run: p => { const r = simBeta(p), ref = p.stim ? simBeta({ ...p, stim: 0 }) : r, on = []; r.active.forEach((a, i) => { if (a && !r.active[i - 1]) on.push([r.t[i], r.t[r.t.length - 1], '']); if (!a && r.active[i - 1]) on[on.length - 1][1] = r.t[i]; }); if (on.length) on[0][2] = 'stimulation on'; const cut = 1 - r.beta / ref.beta, inBeta = r.peak >= 13 && r.peak <= 30, show = on.filter(b => b[0] < 1000).map(b => [b[0], Math.min(1000, b[1]), b[2]]); return {
      say: p.stim && r.onFraction === 0 ? 'Beta never reached the trigger, so stimulation stayed off.' : p.stim ? (cut > .15 ? `Stimulation cuts beta by ${pct(cut)} while switched on ${pct(r.onFraction)} of the time.` : 'Stimulation is on, but it barely changes beta.') : r.beta < 5 ? 'The loop is stable. Noise ripples through it, but no rhythm takes hold.' : r.beta < 12 ? 'The loop is near its edge: noise keeps setting off short bursts that die away.' : inBeta ? 'The loop sustains its own rhythm in the beta band, although its average input is constant.' : 'The loop sustains a rhythm, but outside the beta band.',
      read: [['Strongest frequency', r.beta < 5 ? 'no clear rhythm' : fx(r.peak, 1) + ' Hz'], ['Beta amplitude, 13\u201330 Hz', fx(r.beta, 1)], ['Mean subthalamic rate', fx(r.meanSTN, 0) + ' spikes/s'], ['Mean pallidal rate', fx(r.meanGPe, 0) + ' spikes/s'], ['Time stimulated', pct(r.onFraction)]],
      charts: [
        { title: 'Firing in the two nuclei', x: 'Time (ms)', y: 'spikes/s', h: 230, xr: [0, 1000], yr: [0, Math.max(100, ...r.gpe.slice(0, 1000), ...r.stn.slice(0, 1000)) * 1.05], bands: show, series: [{ name: 'subthalamic nucleus', x: r.t.slice(0, 1001), y: r.stn.slice(0, 1001), c: 1 }, { name: 'external pallidum', x: r.t.slice(0, 1001), y: r.gpe.slice(0, 1001), c: 2 }] },
        { title: 'Size of the rhythm over three seconds', x: 'Time (ms)', y: 'spikes/s', h: 170, xr: [0, 3000], yr: [0, Math.max(20, ...r.envelope, p.trigger) * 1.1], bands: on.map(b => [b[0], b[1], '']), hline: p.stim && p.trigger ? [p.trigger, 'trigger'] : null, series: [{ name: 'envelope', x: r.t, y: r.envelope, c: 1 }] },
        { title: 'Spectrum of the subthalamic signal', x: 'Frequency (Hz)', y: 'Amplitude', h: 180, xr: [5, 45], yr: [0, Math.max(4, ...ref.power, ...r.power) * 1.05], band: [13, 30, 'beta'], series: p.stim ? [{ name: 'without stimulation', x: ref.freq, y: ref.power, c: 3, dash: true }, { name: 'this run', x: r.freq, y: r.power, c: 1 }] : [{ name: 'this run', x: r.freq, y: r.power, c: 1 }] }] }; },
    eq: [['\\tau_S\\,\\dot S = F_S\\big(q\\,[\\,w_{CS}\\,C - w_{GS}\\,G(t-\\Delta)\\,] + \\text{noise}\\big) - S', 'Subthalamic rate: driven by cortex, held back by the pallidum'], ['\\tau_G\\,\\dot G = F_G\\big(q\\,w_{SG}\\,S(t-\\Delta) - w_{GG}\\,G(t-\\Delta_{GG}) - w_{XG}\\,X\\big) - G', 'Pallidal rate: driven by the subthalamic nucleus, held back by itself and the striatum'], ['w = w^{healthy} + K\\,(w^{sick} - w^{healthy})', 'One slider moves every connection from its healthy to its parkinsonian value'], ['q = 1 - \\text{stimulation}', 'Stimulation weakens every synapse into and out of the subthalamic nucleus. This and the noise were added for the atlas']],
    explains: ['A delayed excitatory\u2013inhibitory loop can make beta without any rhythmic input. Here it starts at K \u2248 0.3, as in the paper.', 'Longer delays give slower rhythms, and the rhythm slows as the connections strengthen.', 'Just below the edge, noise alone produces bursts of varying length.'],
    fails: ['Where parkinsonian beta comes from is still debated. This model leaves out the loop through cortex, which may drive or shape it.', 'At K = 1 it runs at 20.5 Hz. That is within the 16\u201328 Hz the authors report, but faster than the 15 Hz in the monkey recordings used for fitting.', 'Stimulation is a stand-in: it scales synapses and has no pulses, frequency or electrode. Do not read settings from it.', 'It makes a rhythm, not a symptom. Nothing here moves slowly or stiffly.'],
    clinic: [['Established', 'Exaggerated beta activity is common in the basal ganglia in Parkinson\u2019s disease. Dopaminergic medication suppresses it, and the degree of suppression correlates with motor improvement.', ['tinkhauser']], ['Plausible', 'Long bursts may matter more than average beta. In eight patients, the share of long bursts rose with motor impairment, and levodopa shortened them.', ['tinkhauser']], ['Plausible', 'Stimulating only when beta is high can work as well as stimulating all the time. In eight patients it improved motor scores more, with 56% less stimulation. In a later open-label trial of 68 patients, long-term adaptive stimulation was tolerable and met its performance goal, part of which was set post hoc.', ['little', 'bronte']]],
    links: [['ei-balance', 'has the same ingredients without the lock'], ['drift-diffusion', 'shows what stimulating this nucleus may do to decisions'], ['coherence', 'asks if a rhythm can also be useful']],
    refs: ['holgado'] },

  'coherence': {
    title: 'Communication through coherence', tag: 'Gate or by-product?', slow: true,
    lead: 'Two senders talk to one receiver. If the receiver listens rhythmically, the sender that arrives at the right moment gets through. But rhythms can also line up when nothing is being gated.',
    sliders: [S('phaseA', 'Phase of sender A', 0, 360, 5, 90, '\u00b0'), S('phaseB', 'Phase of sender B', 0, 360, 5, 270, '\u00b0'), S('gate', 'Depth of the receiver\u2019s rhythm (0 = no gate)', 0, 1, 0.05, 0.8), S('delay', 'Conduction delay', 0, 30, 1, 5, 'ms'), S('f', 'Frequency', 20, 90, 1, 50, 'Hz'), S('wA', 'Connection from A', 0.1, 1.5, 0.05, 0.5), S('wB', 'Connection from B', 0.1, 1.5, 0.05, 0.5), S('jitter', 'Phase jitter', 0, 1.5, 0.05, 0.8, 'rad')],
    presets: [['Listen to A', {}], ['Listen to B', { phaseA: 270, phaseB: 90 }], ['Coherence without a gate', { gate: 0, wA: 1.5, wB: 0.2 }], ['Delay grows by 10 ms', { delay: 15 }]],
    run: p => { const r = simCoherence(p), eA = cohGain({ ...p, phase: p.phaseA }), eB = cohGain({ ...p, phase: p.phaseB }), g = seq(0, 360, 145), D = r.delay, w = 100, t = seq(0, w, w + 1), from = 1000; return {
      say: p.gate === 0 ? (Math.max(r.cohA, r.cohB) > .5 ? 'There is no gate, so neither message is favoured. The rhythms still line up, because the receiver\u2019s signal is partly its senders\u2019 input.' : 'There is no gate, and neither message is favoured.') : eA - eB > .1 ? 'A arrives when the receiver is excitable, so A\u2019s message is favoured over B\u2019s.' : eB - eA > .1 ? 'B arrives when the receiver is excitable, so B\u2019s message is favoured over A\u2019s.' : 'The two arrive at equally good moments, so the receiver has no preference.',
      read: [['Message A passed', pct(r.gainA)], ['Message B passed', pct(r.gainB)], ['Exact values, A and B', pct(eA) + ', ' + pct(eB)], ['Coherence with A', fx(r.cohA, 2)], ['Coherence with B', fx(r.cohB, 2)]],
      charts: [
        { title: 'Volleys arriving at the receiver', x: 'Time (ms)', y: 'Relative to average', h: 230, xr: [0, w], yr: [0, 3.2], series: [{ name: 'from A', x: t, y: t.map(i => r.rA[from + i - D]), c: 1 }, { name: 'from B', x: t, y: t.map(i => r.rB[from + i - D]), c: 3 }, { name: 'receiver\u2019s excitability', x: t, y: t.map(i => r.g[from + i]), c: 2, dash: true }] },
        { title: 'How much of a message passes, by phase', x: 'Phase of the sender (\u00b0)', y: '% of what passes with no rhythm', h: 230, xr: [0, 360], yr: [40, 160], hline: [100, 'no preference'], series: [{ name: 'exact', x: g, y: g.map(q => 100 * cohGain({ ...p, phase: q })), c: 2 }], dots: [[p.phaseA, 100 * r.gainA, true, 'A'], [p.phaseB, 100 * r.gainB, false, 'B']] }] }; },
    hint: 'Messages are scored against a receiver with no rhythm, which counts as 100%. Coherence is measured between each sender and the receiver\u2019s field.',
    eq: [['r_i(t) = \\big(1 + 0.3\\,s_i(t)\\big)\\,\\big(1 + 0.8\\cos(\\omega t + \\varphi_i + \\text{jitter})\\big)', 'Each sender carries a slow message s on a gamma rhythm'], ['y(t) = \\big(1 + g\\cos(\\omega t + \\text{jitter})\\big)\\sum_i w_i\\,r_i(t-d)', 'The receiver multiplies its input by its own rhythmic excitability, with gate depth g'], ['\\text{passed}_i = 1 + 0.4\\,g\\,e^{-\\sigma^2}\\cos(\\varphi_i - \\omega d)', 'Exact share of a message that gets through, with phase jitter \u03c3 in sender and receiver']],
    explains: ['How one fixed set of connections could route different messages from moment to moment.', 'Why conduction delay matters: at 50 Hz, 10 ms more is half a cycle and swaps the favoured sender.', 'Why coherence alone does not prove routing. Without a gate it follows connection strength, and no message is favoured.', 'The idea behind multiplexing: several signals share one pathway, and a rhythm separates them.'],
    fails: ['This is a schematic made for the atlas, not a published circuit. Rhythms are imposed, not generated.', 'All three rhythms share one frequency and drift only a little. Real gamma comes in brief, variable bursts, which makes a stable phase harder to keep.', 'Selection is partial: the losing message is turned down, not shut out.', 'Fields here are simple sums, so the coherence values cannot be compared with recordings.'],
    clinic: [['Plausible', 'In cats and monkeys, the influence between groups of neurons depended on the phase between their rhythms, and good phases came a few milliseconds before the stronger interaction. That fits a gate but does not prove one.', ['womelsdorf', 'fries']], ['Plausible', 'The opposite reading also has data: coherence can be a consequence of communication, set by connections and by the power of the sender\u2019s rhythm. A coherence change in a patient may therefore reflect power or wiring, not a routing fault.', ['schneider']], ['Speculative', 'Beta and gamma synchrony is abnormal in schizophrenia, and may contribute to cognitive deficits through inhibitory interneurons and long-range connections.', ['uhlhaas']]],
    links: [['ei-balance', 'has the inhibition that real gamma rhythms need'], ['parkinson-beta', 'shows a rhythm that gets in the way'], ['syntax', 'asks if several rhythms can share one signal']],
    refs: ['fries', 'schneider', 'akam'] },

  'syntax': {
    title: 'Rhythms for syntax', tag: 'Structure or words?', slow: true,
    lead: 'Play words at a steady beat and the brain also pulses at the slower beats of phrases and sentences, which are not in the sound. Is that grammar being built, or only words with a repeating pattern?',
    sliders: [S('build', 'Response to a completed phrase or sentence', 0, 1, 0.05, 1), S('lexical', 'Response to the category of each word', 0, 1, 0.05, 0), S('mixed', 'Sentences with a varied word order', 0, 1, 0.05, 0), S('scrambled', 'Sentences scrambled into word lists', 0, 1, 0.05, 0), S('noise', 'Background activity', 0.1, 3, 0.1, 0.7)],
    presets: [['Builds structure', {}], ['Knows only words', { build: 0, lexical: 1 }], ['Structure, varied order', { mixed: 1 }], ['Words, varied order', { build: 0, lexical: 1, mixed: 1 }], ['Scrambled', { scrambled: 1 }]],
    run: p => { const r = simSyntax(p), hit = l => l.ratio > 2.5, slow = hit(r.phrase) || hit(r.sentence), t = seq(0, 4, 401), wave = l => t.map(x => l.re * Math.cos(2 * Math.PI * l.hz * x) + l.im * Math.sin(2 * Math.PI * l.hz * x)), top = Math.max(.3, ...r.amp); return {
      say: !slow ? 'Only the word beat stands out. No slower rhythm rises above the background.' : p.build > 0 && p.lexical > 0 ? 'Slow rhythms appear, and both kinds of response feed them. The spectrum cannot say how much each adds.' : p.build > 0 ? (p.mixed > .8 ? 'The slow rhythms survive when word order varies, because phrases still end on time.' : 'Slow rhythms appear at the phrase and sentence beats. This listener builds structure.') : 'Slow rhythms appear here too, yet this listener combines nothing. The repeating word pattern is enough.',
      read: [['Sentence beat, 1 Hz', fx(r.sentence.ratio, 1) + '\u00d7 background'], ['Phrase beat, 2 Hz', fx(r.phrase.ratio, 1) + '\u00d7 background'], ['Word beat, 4 Hz', fx(r.word.ratio, 0) + '\u00d7 background']],
      charts: [
        { title: 'Spectrum of the average response', x: 'Frequency (Hz)', y: 'Amplitude', h: 220, xr: [0, 4.6], yr: [0, top * 1.08], series: [{ name: 'amplitude', x: r.freq, y: r.amp, c: 1 }] },
        { title: 'One signal, separated into three rhythms', x: 'Time (s)', y: 'Amplitude', h: 210, xr: [0, 4], yr: [-top * 1.1, top * 1.1], series: [{ name: 'words, 4 Hz', x: t, y: wave(r.word), c: 1 }, { name: 'phrases, 2 Hz', x: t, y: wave(r.phrase), c: 2 }, { name: 'sentences, 1 Hz', x: t, y: wave(r.sentence), c: 3 }] },
        { title: 'The average response itself', x: 'Time (s)', y: 'Amplitude', h: 160, xr: [0, 4], yr: [Math.min(-.5, ...r.mean), Math.max(2, ...r.mean) * 1.05], series: [{ name: 'average of 24 trials', x: r.t.slice(0, 401), y: r.mean.slice(0, 401), c: 1 }] }] }; },
    hint: 'A beat is called present when its peak is more than 2.5 times its neighbours in the spectrum. That cut-off is a choice made for this page.',
    eq: [['y(t) = \\sum_n a_n\\,h(t - n/4) + \\text{noise}', 'Each word, four per second, evokes a brief response of size a'], ['a_n = 1 + \\text{build}\\cdot c_n + \\text{lexical}\\cdot k_n', 'c marks the end of a phrase or sentence, k depends only on the word\u2019s category']],
    explains: ['How one signal can carry several levels of language at once, each at its own frequency.', 'Why a peak at the phrase or sentence rate is not proof of syntax. Regular sentences make word categories repeat at the same rates.', 'What would separate the two: sentences whose word order varies while phrases still end on time.'],
    fails: ['Both listeners are cartoons with arbitrary response sizes. The word-only one follows the argument of Frank and Yang, not their model.', 'Slow peaks here come from evoked responses, so nothing oscillates. Real data do not easily tell the two apart either.', 'It leaves out coupling between slow phase and fast gamma, which fuller theories of syntax such as ROSE depend on.', 'Natural speech has no steady beat, and in real sentences word order cannot vary freely without changing the structure.'],
    clinic: [['Plausible', 'The same word stream, played at the bedside with EEG, may help with prognosis after acute brain injury. Of 28 unresponsive patients with traumatic injury, 17 were followed to three months and 16 to six. Stronger tracking of phrases and sentences went with better outcome and added to clinical predictors.', ['sokoliuk']], ['Plausible', 'In patients with disorders of consciousness, EEG measures from this kind of task were associated with diagnosis and predicted later outcome in individuals.', ['gui']], ['Speculative', 'Slow tracking might be used to measure syntax itself, for example in aphasia. This page shows why that needs care: a word-level response can produce the same peaks.', ['ding', 'frankyang']]],
    links: [['coherence', 'covers rhythms as a way to share a pathway'], ['attractor-memory', 'is one way the words themselves could be stored']],
    refs: ['ding', 'frankyang', 'martin', 'murphy'] },
};

// Small previews on the map, drawn from the real models.
export const THUMBS = {
  'hodgkin-huxley': () => { const r = simHH({ T: 60, off: 55 }); return { xr: [0, 60], yr: [-85, 50], series: [{ x: r.t, y: r.V, c: 1 }] }; },
  'fitzhugh-nagumo': () => { const r = simFHN({}), g = seq(-2.3, 2.3, 80); return { xr: [-2.4, 2.4], yr: [-1, 2.2], series: [{ x: g, y: g.map(v => fhnV(v, .5)), c: 2, dash: true }, { x: r.v, y: r.w, c: 1, path: true }] }; },
  'integrate-and-fire': () => { const r = simLIF({ I: .19, sigma: 1.2, T: 200 }); return { xr: [0, 200], yr: [-68, -30], ticks: r.spikes, series: [{ x: r.t, y: r.V, c: 1 }] }; },
  'stdp': () => { const a = seq(.5, 80, 80), b = seq(-80, -.5, 80); return { xr: [-80, 80], yr: [-1.3, 1.1], series: [{ x: b, y: b.map(x => 100 * stdpWindow(x)), c: 3, area: true }, { x: a, y: a.map(x => 100 * stdpWindow(x)), c: 1, area: true }] }; },
  'ei-balance': () => { const r = simEI({ T: 400, seed: 2 }), k = [[], [], [], []]; r.times.forEach((x, i) => { const j = r.ids[i] < r.nExc ? 0 : 2; k[j].push(x); k[j + 1].push(r.ids[i]); }); return { xr: [200, 400], yr: [0, 100], series: [{ x: k[0], y: k[1], c: 1, points: true }, { x: k[2], y: k[3], c: 3, points: true }] }; },
  'attractor-memory': () => { const r = simHopfield({}); return { grids: [['', r.cue], ['', r.state]], side: SIDE }; },
  'drift-diffusion': () => { const r = simDDM({ n: 7, shown: 7, seed: 4 }); return { xr: [0, 1.6], yr: [-.05, 1.55], hline: [1.5, ''], hline2: [0, ''], series: [{ c: 3, lines: r.paths.filter(q => !q.upper).map(q => q.path) }, { c: 1, lines: r.paths.filter(q => q.upper).map(q => q.path) }] }; },
  'epileptor': () => { const r = simEpileptor({ T: 3400 }); return { xr: [0, 3400], yr: [-2.6, 3.4], series: [{ x: r.t, y: r.lfp, c: 1, thin: true }] }; },
  'parkinson-beta': () => { const r = simBeta({ noise: 10, T: 1500 }); return { xr: [0, 400], yr: [0, 130], series: [{ x: r.t.slice(0, 401), y: r.gpe.slice(0, 401), c: 2 }, { x: r.t.slice(0, 401), y: r.stn.slice(0, 401), c: 1 }] }; },
  'coherence': () => { const g = seq(0, 100, 201), v = (q, d) => g.map(t => 1 + d * Math.cos(2 * Math.PI * t / 33 + q)); return { xr: [0, 100], yr: [-.1, 2.1], series: [{ x: g, y: v(0, .85), c: 1 }, { x: g, y: v(Math.PI, .85), c: 3 }, { x: g, y: v(0, .6), c: 2, dash: true }] }; },
  'syntax': () => { const r = simSyntax({ noise: .4 }); return { xr: [0, 4.6], yr: [0, .62], series: [{ x: r.freq, y: r.amp, c: 1 }] }; },
};
