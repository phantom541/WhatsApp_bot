import {updateDatabase,readDatabase} from '../lib/database.js';
import {roleOf} from '../lib/roles.js';
import {targetPlayer,logStaff} from '../lib/admin.js';
import {phoneDigits} from '../lib/identity.js';
import {createCapturedDragon} from '../lib/dragon-factory.js';
import {dragonSpeciesInfo} from '../lib/dragons.js';
import {recordMythicalAcquisition} from '../lib/mythicals.js';
import {equipTopMythicalMoves} from '../lib/moves.js';
import {addDragon,ensureCollection} from '../lib/collection.js';
import {ALL_GOODS} from '../lib/catalog.js';
import {giveItem} from '../lib/items.js';

const clean=value=>String(value??'').replace(/[\r\n*_\x60~]/g,'').slice(0,60);
const amount=(value,max)=>{const n=Number(value);return Number.isSafeInteger(n)&&n>=0&&n<=max?n:null;};

export default {
 name:'creator',
 aliases:['console'],
 description:'Owner and Creator player asset administration console',
 async execute({phone,reply,args,prefix,message}){
  if(!['owner','creator'].includes(roleOf(await readDatabase(),phone)))return reply('⛔ Owner or Creator access only.');
  const action=(args[0]||'help').toLowerCase();
  if(action==='help')return reply(
   '🛠️ *COCO CREATOR CONSOLE*\n'+
   prefix+'creator inspect <number>\n'+
   prefix+'creator Berries <number> <amount>\n'+
   prefix+'creator bank <number> <amount>\n'+
   prefix+'creator xp <number> <amount>\n'+
   prefix+'creator dragonlevel <number> <slot> <level>\n'+
   prefix+'creator dragon <number> <species name>\n'+
   prefix+'creator item <number> <item-id> [quantity]\n\n'+
   'All changes are Creator-only and recorded in the staff audit log.'
  );
  const target=phoneDigits(args[1]||'');
  if(target.length<8||target.length>15)return reply('Provide the registered player’s full international number.');
  if(action==='inspect'){
   const db=await readDatabase(),found=targetPlayer(db,target);
   if(!found)return reply('Player not found.');
   const p=found.player;
   return reply('🔎 *PLAYER ASSET INSPECTION*\n'+
    'Name: '+clean(p.whatsappName||'Unknown')+'\n'+
    'Pouch: '+(p.coins||0)+' Berries\nBank: '+(p.bank||0)+' Berries+'\n'+
    'Rider XP: '+(p.riderXp||0)+'\nDragons: '+(p.dragons?.length||0)+'\n'+
    'Den: '+(p.den?.length||0)+'\nItems: '+Object.keys(p.inventory||{}).length+' types\n'+
    'Achievements claimed: '+(p.achievementsClaimed?.length||0)+'\n'+
    'Colossal Beast records: '+(p.colossalBeasts?.length||0)+'\n'+
    'No phone number is displayed.'
   );
  }
  const result=await updateDatabase(db=>{
   if(!['owner','creator'].includes(roleOf(db,phone)))return 'Owner or Creator access only.';
   const found=targetPlayer(db,target);if(!found)return 'Player not found.';
   const p=found.player;
   if(action==='gold'||action==='berries'||action==='bank'||action==='xp'){
    const value=amount(args[2],action==='xp'?1000000000:1000000000000);
    if(value===null)return 'Amount must be a whole number within the allowed range.';
    const field=action==='gold'||action==='berries'?'coins':action==='bank'?'bank':'riderXp';
    p[field]=value;
    logStaff(db,phone,'creator-'+action,target+' = '+value);
    return '✅ '+(action==='gold'||action==='berries'?'Pouch Berries':action==='bank'?'Bank balance':'Rider XP')+' set to '+value+'.';
   }
   if(action==='dragonlevel'){
    const slot=amount(args[2],1000),level=amount(args[3],100);
    if(!slot||!level||level<1)return 'Usage: '+prefix+'creator dragonlevel NUMBER SLOT LEVEL (1–100).';
    ensureCollection(p);
    const d=p.dragons?.[slot-1];
    if(!d)return 'No dragon found in that party/den slot.';
    const difference=level-(d.level||1);
    d.level=level;d.xp=0;
    d.maxHp=Math.max(1,(d.maxHp||1)+difference*8);
    d.hp=Math.min(d.maxHp,Math.max(1,(d.hp||1)+difference*8));
    d.attack=Math.max(1,(d.attack||1)+difference*2);
    d.defense=Math.max(1,(d.defense||1)+difference);
    d.speed=Math.max(1,(d.speed||1)+Math.floor(difference/3));
    logStaff(db,phone,'creator-dragonlevel',target+' slot '+slot+' level '+level);
    return '🐉 '+clean(d.species)+' is now level '+level+'.';
   }
   if(action==='dragon'){
    const species=args.slice(2).join(' ');
    const metadata=dragonSpeciesInfo(species);
    if(metadata?.mythical&&roleOf(db,phone)!=='creator')return '⛔ Only the Creator can grant Mythical dragons.';
    const dragon=createCapturedDragon({species,level:metadata?.mythical?100:10});
    if(!dragon)return 'Unknown dragon species. Check '+prefix+'classes.';
    if(dragon.mythical){equipTopMythicalMoves(dragon);recordMythicalAcquisition(dragon,'creator-dragon',phoneDigits(phone));}
    dragon.isStarter=false;dragon.tradable=true;
    const location=addDragon(p,dragon);
    logStaff(db,phone,'creator-dragon',dragon.species+' to '+target);
    return '🐉 Granted '+dragon.species+' to '+location+'.';
   }
   if(action==='item'){
    const item=(args[2]||'').toLowerCase(),count=amount(args[3]||1,100);
    if(!ALL_GOODS[item]||!count||count<1)return 'Usage: '+prefix+'creator item NUMBER ITEM-ID [quantity]. Max 100.';
    giveItem(p,item,count);
    logStaff(db,phone,'creator-item',item+' x'+count+' to '+target);
    return '🎁 Granted '+count+' '+ALL_GOODS[item].name+'.';
   }
   return 'Unknown action. Use '+prefix+'creator help.';
  });
  return reply(result);
 }
};
