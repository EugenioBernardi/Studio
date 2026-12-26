// What each task shows on the brain: the structures it uses, the links between them, and where the camera sits.
// A link's sign is -1 where the projection is inhibitory. Travel is how long a signal takes along it, in seconds of the run.
import { runSequence } from '../models/sequence.js';
import { runReach } from '../models/reach.js';
import { runRelay } from '../models/relay.js';
import { runPlace } from '../models/place.js';
import { runThreat } from '../models/threat.js';
import { runRule } from '../models/rule.js';
import { runVision } from '../models/vision-task.js';
import { runMeaning } from '../models/meaning.js';
// `watching` names the structures a task draws because they belong to the circuit, but whose loss
// this model gives no consequence for the behaviour: they sit downstream of the computation, or
// they set a gain this task never varies. The page says so beside each of them rather than letting
// a lesion look as though it did nothing by accident; test/models.test.js checks the list is exact.
const L = (from, to, sign = 1, travel = 0.08, lift) => ({ from, to, sign, travel, lift });
export const TASKS = [
  { id: 'sequence', title: 'Release a sequence', short: 'Sequence', run: runSequence, view: 'left', hemi: 'L',
    options: [{ id: 'cued', label: 'Cue each step from outside' }, { id: 'dbs', label: 'Stimulate the subthalamic nucleus' }],
    nodes: ['sma', 'put', 'gpe', 'stn', 'gpi', 'snc', 'vla', 'm1'],
    links: [L('sma', 'put', 1, 0.05), L('put', 'gpi', -1, 0.05), L('put', 'gpe', -1, 0.05), L('gpe', 'stn', -1, 0.04), L('stn', 'gpi', 1, 0.03),
      L('gpi', 'vla', -1, 0.04), L('vla', 'sma', 1, 0.05), L('vla', 'm1', 1, 0.05), L('snc', 'put', 1, 0.06, 0.1), L('m1', 'put', 1, 0.05)] },
  { id: 'reach', title: 'Correct a reach, and adapt', short: 'Reach', run: runReach, view: 'back', hemi: 'B',
    nodes: ['m1', 'pn', 'cbx', 'io', 'dcn', 'vlp', 'vpl', 's1', 'spl'],
    links: [L('m1', 'pn', 1, 0.05), L('pn', 'cbx', 1, 0.04), L('io', 'cbx', 1, 0.04), L('cbx', 'dcn', -1, 0.03), L('dcn', 'vlp', 1, 0.05),
      L('vlp', 'm1', 1, 0.05), L('vpl', 's1', 1, 0.05), L('s1', 'spl', 1, 0.04), L('spl', 'm1', 1, 0.05), L('s1', 'io', 1, 0.06, 0.3)] },
  { id: 'relay', title: 'Relay a touch, and feel it', short: 'Touch', run: runRelay, view: 'left', hemi: 'L',
    nodes: ['vpl', 'trn', 's1', 's2', 'ipl', 'dlpfc', 'pul', 'cl'],
    links: [L('vpl', 's1', 1, 0.02), L('vpl', 'trn', 1, 0.01), L('trn', 'vpl', -1, 0.01), L('s1', 'trn', 1, 0.02), L('s1', 's2', 1, 0.03),
      L('s2', 'ipl', 1, 0.03), L('ipl', 'dlpfc', 1, 0.03), L('dlpfc', 'ipl', 1, 0.03), L('dlpfc', 's2', 1, 0.04), L('pul', 'ipl', 1, 0.03), L('cl', 'dlpfc', 1, 0.03, 0.35)] },
  { id: 'place', title: 'Map a place, then replay it', short: 'Place', run: runPlace, view: 'left', hemi: 'L',
    nodes: ['ec', 'dg', 'ca3', 'ca1', 'atn', 'ipl', 'cl'], watching: ['ipl', 'cl'],
    links: [L('ec', 'dg', 1, 0.03), L('dg', 'ca3', 1, 0.02), L('ca3', 'ca3', 1, 0.02), L('ca3', 'ca1', 1, 0.02), L('ca1', 'ec', 1, 0.03),
      L('ca1', 'atn', 1, 0.04), L('atn', 'ipl', 1, 0.04), L('ec', 'ca3', 1, 0.03, 0.12)] },
  { id: 'threat', title: 'Learn a threat, then learn safety', short: 'Threat', run: runThreat, view: 'left', hemi: 'L',
    nodes: ['mgb', 'pb', 'la', 'ce', 'itc', 'vmpfc', 'dacc', 'ca1', 'pag'],
    links: [L('mgb', 'la', 1, 0.02), L('pb', 'la', 1, 0.02), L('la', 'ce', 1, 0.02), L('la', 'itc', 1, 0.02), L('itc', 'ce', -1, 0.02),
      L('vmpfc', 'itc', 1, 0.03), L('dacc', 'la', 1, 0.03), L('ca1', 'la', 1, 0.03), L('ca1', 'vmpfc', 1, 0.03), L('ce', 'pag', 1, 0.02)] },
  { id: 'rule', title: 'Hold a rule, and decide', short: 'Rule', run: runRule, view: 'left', hemi: 'L',
    nodes: ['v4', 'lo', 'mt', 'ips', 'dlpfc', 'md', 'dacc', 'vta', 'm1'], watching: ['ips', 'm1'],
    links: [L('v4', 'lo', 1, 0.03), L('lo', 'ips', 1, 0.04), L('mt', 'ips', 1, 0.04), L('ips', 'm1', 1, 0.04), L('dlpfc', 'ips', 1, 0.03),
      L('dlpfc', 'md', 1, 0.03), L('md', 'dlpfc', 1, 0.03), L('dacc', 'dlpfc', 1, 0.03), L('vta', 'dacc', 1, 0.05, 0.3), L('vta', 'dlpfc', 1, 0.05, 0.35)] },
  { id: 'vision', title: 'Recognise a moving object', short: 'Seeing', run: runVision, view: 'left', hemi: 'L',
    nodes: ['lgn', 'v1', 'v2', 'v4', 'lo', 'mt', 'ips', 'pul'], watching: ['ips', 'pul'],
    links: [L('lgn', 'v1', 1, 0.02), L('v1', 'v2', 1, 0.02), L('v2', 'v4', 1, 0.02), L('v4', 'lo', 1, 0.03), L('v1', 'mt', 1, 0.02),
      L('mt', 'ips', 1, 0.03), L('pul', 'v4', 1, 0.03), L('pul', 'mt', 1, 0.03), L('lo', 'v4', -1, 0.03)] },
  { id: 'meaning', title: 'Know what it means', short: 'Meaning', run: runMeaning, view: 'left', hemi: 'L',
    nodes: ['lo', 'snd', 'act', 'wrd', 'hub', 'itc', 'ipl'], watching: ['itc', 'ipl'],
    links: [L('lo', 'hub', 1, 0.05), L('snd', 'hub', 1, 0.05), L('act', 'hub', 1, 0.05), L('wrd', 'hub', 1, 0.05),
      L('hub', 'lo', 1, 0.05), L('hub', 'snd', 1, 0.05), L('hub', 'act', 1, 0.05), L('hub', 'wrd', 1, 0.05), L('itc', 'lo', 1, 0.03), L('ipl', 'act', 1, 0.03)] },
];
export const byId = Object.fromEntries(TASKS.map(t => [t.id, t]));
