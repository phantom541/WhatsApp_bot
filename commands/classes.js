import { DRAGON_CLASSES, ALPHA_DRAGON_CLASS, ALL_DRAGON_SPECIES } from '../lib/dragons.js';
import { REGIONS, CLASS_REGIONS } from '../lib/regions.js';

const ALPHA_SPECIES=[...new Set(ALL_DRAGON_SPECIES.filter(d=>d.classes?.includes('alpha')&&!d.evolutionStage).map(d=>d.species))];
const CLASS_ENTRIES=[
 ...Object.entries(DRAGON_CLASSES).map(([key,d])=>({key,...d,region:CLASS_REGIONS[key]})),
 {key:'alpha',...ALPHA_DRAGON_CLASS,species:ALPHA_SPECIES,region:null,starter:null,ability:'Alpha Cataclysm'}
];
export default {
  name: 'classes', description: 'Explore all eight dragon classes, their species and their regions',
  async execute({ reply, args, prefix }) {
    const key = String(args[0] || '').toLowerCase();
    if (!key) return reply('🐉 *Eight Dragon Classes*\n\n' + CLASS_ENTRIES.map(d => d.emoji + ' *' + d.label + '* - ' + d.specialty + '\n   🌍 ' + (d.region ? REGIONS[d.region].name : 'Any region')).join('\n') + '\n\nDetails: ' + prefix + 'classes strike · Full class species: ' + prefix + 'species <class>');
    const d = CLASS_ENTRIES.find(entry => entry.key === key);
    if (!d) return reply('Unknown class. Use ' + prefix + 'classes.');
    const regionLine = d.region ? REGIONS[d.region].name + ' (' + d.region + ')' : 'Any region — Alpha-class dragons roam all seven regions';
    return reply(d.emoji + ' *' + d.label + ' Class*\n' + d.specialty + '\n🌍 *Region:* ' + regionLine + '\n\n*Known species:*\n' + d.species.map(s => '• ' + s).join('\n') + '\n\n*Starter:* ' + (d.starter || 'No fixed starter') + '\n*Ability:* ' + d.ability + '\n\nBrowse every species: ' + prefix + 'species ' + d.key);
  }
};
