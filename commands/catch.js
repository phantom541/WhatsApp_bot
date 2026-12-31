import {recordQuest} from '../lib/quests.js';
import {captureChance} from '../lib/capture.js';
import {randomInt} from 'node:crypto';
import {updateDatabase,readDatabase} from '../lib/database.js';
import {normalizeDragonName} from '../lib/dragons.js';
import {createCapturedDragon} from '../lib/dragon-factory.js';
import {addDragon,activeDragon,setBattleLead} from '../lib/collection.js';
import {winXp,awardXp,battleXpShare} from '../lib/progression.js';
import {groupId,world,claimEncounter,beginBattle,endBattle,touchBattle} from '../lib/world-events.js';
import {createBattleState} from '../lib/battle-state.js';
import {mentionTag} from '../lib/battle-announcement.js';
export default {name:'catch',requiresStarter:true,description:'Catch or battle a wild dragon',async execute({sender,reply,args,prefix,message,sock}){
 const name=args.join(' ').trim(),group=groupId(message.key.remoteJid);
 const r=await updateDatabase(db=>{const p=db.players[sender];let e=p.activeEncounter;if(group){const claim=claimEncounter(db,group,sender);if(claim.error)return {error:claim.error};e=claim.encounter;if(!p.activeEncounter||p.activeEncounter.id!==e.id)p.activeEncounter={...e};}
 if(!e)return {error:'No wild dragon. Use '+prefix+'hunt.'};
 if(!name){delete p.pendingBattleSwitch;const lead=setBattleLead(p);if(!lead)return {error:'Your first party slot must contain a healthy dragon or Colossus before battle can begin. Rearrange your party or recover with '+prefix+'rest.'};if(group&&!beginBattle(db,group,sender,'wild'))return {error:'Another player is battling.'};p.activeBattle=createBattleState({kind:'wild',encounterId:e.id});if(group)touchBattle(db,group,sender);return {battle:true,species:e.species,dragon:lead.species}}
 if(normalizeDragonName(name.replace(/-/g,' '))!==normalizeDragonName(e.species))return {error:'The wild dragon is '+e.species+'.'};return {error:'Defeat it first, then use '+prefix+'capture '+e.species+' <Mart capture item>. Direct recruitment is disabled.'};
 if(e.isColossus)return {error:'Colossal Beasts cannot be caught. Use '+prefix+'catch without a name to battle it.'};
 if(group&&world(db).battles[group]&&world(db).battles[group].player!==sender)return {error:'Another player is battling.'};
 const penalty={Common:0,Uncommon:5,Rare:12,Epic:20,Legendary:30,Mythic:45}[e.rarity]||0,chance=Math.max(3,captureChance(e)-penalty);e.captureTool=null;
 if(randomInt(100)>=chance)return {failed:true,chance};
 const d=createCapturedDragon(e);if(!d)return {error:'Unknown dragon.'};const location=addDragon(p,d),xp=winXp(e.level)*(e.lucky?2:1),dragonXpGain=battleXpShare(xp);p.xp=(p.xp||0)+xp;const active=activeDragon(p),milestones=active?awardXp(active,dragonXpGain):[];p.activeEncounter=null;p.activeBattle=null;p.wildCatches=(Number(p.wildCatches)||0)+1;if(group)endBattle(db,group,'captured');recordQuest(p,'catch');return {caught:true,species:d.species,location,xp,dragonXpGain,milestones}});
 if(r.error)return reply(r.error);if(r.battle){const text=['⚔️ *BATTLE STARTED*','',mentionTag(sender)+"'s *"+(r.dragon||'Unknown')+'* vs *Wild '+r.species+'*','', 'Use '+prefix+'battle fight to see your moves, then '+prefix+'battlefight 1-4 to attack.'].join('\n');if(sock?.sendMessage)return sock.sendMessage(message.key.remoteJid,{text,mentions:[sender]},{quoted:message});return reply(text);}if(r.failed)return reply('🐉 Catch failed! Chance '+r.chance+'%.');return reply('🎉 Caught '+r.species+'! Sent to '+r.location+'. Rider XP +'+r.xp+', dragon XP +'+r.dragonXpGain+'.');
}};