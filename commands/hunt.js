import {updateDatabase} from '../lib/database.js';
import {randomInt} from 'node:crypto';
import {roleOf} from '../lib/roles.js';
import {generateWild,REGIONS,rarityHint} from '../lib/regions.js';
import {recordQuest} from '../lib/quests.js';
import {ensureCollection} from '../lib/collection.js';
import {consumeItem,inventoryCount} from '../lib/items.js';
import {groupId,createSpawn,world} from '../lib/world-events.js';
export default {name:'hunt',requiresStarter:true,description:'Find a wild dragon',async execute({sender,reply,prefix,phone,message}){
 const group=groupId(message.key.remoteJid);const r=await updateDatabase(db=>{const p=db.players[sender];if(p.pendingRecruit)return {error:'Recruit your defeated dragon first.'};if(p.activeEncounter)return {existing:p.activeEncounter};p.pendingCapture=null;if(group&&(world(db).spawns[group]||world(db).battles[group]))return {error:'A dragon spawn or battle is already active in this group.'};const role=roleOf(db,phone);ensureCollection(p);if(!p.dragons.some(d=>p.party.includes(d.id)&&d.hp>0))return {error:'No healthy party dragon.'};if(!p.region||!REGIONS[p.region])p.region='berk';const region=p.region;const boost=inventoryCount(p,'rarebait')?15:0;if(boost)consumeItem(p,'rarebait');const e=generateWild(region,boost,!!db.wildMode);if(randomInt(100)<10)e.lucky=true;if(group){if(!createSpawn(db,group,e,sender))return {error:'This group is busy.'}}else p.activeEncounter=e;recordQuest(p,'hunt');return {encounter:e}});if(r.error)return reply(r.error);const e=r.encounter||r.existing;const tags=[e.isAlpha?'👑 Alpha dragon':null,e.lucky?'🍀 LUCKY SPAWN — double XP and Berries':null].filter(Boolean);return reply('🌲 *Wild dragon!* '+e.species+' | Level '+e.level+' | HP '+e.hp+'\n💠 Rarity: '+(e.rarity||'Unknown')+' — '+rarityHint(e.rarity)+(tags.length?'\n'+tags.join('\n'):'')+'\n'+(group?'⏳ Five minutes before it disappears unless battling.\n':'')+'Use '+prefix+'catch '+e.species+' or '+prefix+'catch to battle.');
}};