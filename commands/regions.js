import {REGIONS} from '../lib/regions.js';
export default {name:'regions',requiresStarter:true,description:'Explore seven hunting regions',async execute({reply,prefix}){
 return reply('🗺️ *Hunting Regions*\n'+Object.entries(REGIONS).map(([key,r])=>'• '+r.name+' ('+key+') | Lv '+r.minLevel+'-'+r.maxLevel).join('\n')+'\n\nNormal hunts select a random region. All players may travel to any region with '+prefix+'travel <region> or '+prefix+'travel random. Dragons encountered will belong to the selected region.');
}};
