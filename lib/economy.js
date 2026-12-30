import {PRIMARY_CREATOR_NUMBER} from './roles.js';
import {phoneDigits} from './identity.js';
import {CHARMS} from './catalog.js';
import {partyDragon} from './collection.js';

export function creditCreatorRevenue(db,amount,source='purchase'){
 const value=Number(amount);
 if(!Number.isSafeInteger(value)||value<=0)throw new Error('Creator revenue must be a positive whole number.');
 const entries=Object.entries(db.players||{});
 const creator=entries.find(([,p])=>phoneDigits(p?.phoneNumber)===PRIMARY_CREATOR_NUMBER)||entries.find(([jid])=>phoneDigits(jid)===PRIMARY_CREATOR_NUMBER);
 if(creator){const player=creator[1];player.coins=Math.max(0,Number(player.coins)||0)+value;return {pending:false,balance:player.coins};}
 db.creatorRevenuePending=Math.max(0,Number(db.creatorRevenuePending)||0)+value;
 return {pending:true,balance:db.creatorRevenuePending};
}
export function collectPendingCreatorRevenue(db,phone,player){
 if(phoneDigits(phone)!==PRIMARY_CREATOR_NUMBER)return 0;
 const pending=Math.max(0,Number(db.creatorRevenuePending)||0);
 if(!pending)return 0;
 player.coins=Math.max(0,Number(player.coins)||0)+pending;db.creatorRevenuePending=0;return pending;
}
function number(value){const n=Number(value)||0;return Number.isInteger(n)?String(n):n.toFixed(1);}
export function charmPurchaseSummary(p,key,prefix='!'){
 const charm=CHARMS[key];if(!charm)return '';
 const lead=partyDragon(p,1);
 if(!lead)return '✨ *CHARM EFFECT*\nNo dragon is currently in party position 1. The charm only benefits the dragon placed in that position.\nEquip: '+prefix+'equipcharm 1 '+key;
 let improvement;
 if(charm.stat==='xp')improvement='✨ Battle XP: +10% (100 XP becomes 110 XP for the party lead).';
 else{const base=Number(lead[charm.stat])||0,boosted=base*(1+charm.bonus),labels={attack:'⚔️ Attack',defense:'🛡️ Defense',speed:'⚡ Speed'};improvement=labels[charm.stat]+': '+number(base)+' → '+number(boosted)+' (+'+number(boosted-base)+').';}
 return ['✨ *CHARM EFFECT PREVIEW*','🐉 Affected dragon: *'+lead.species+'* (Party position 1)',improvement,'Only the dragon in party position 1 receives this bonus.','Equip: '+prefix+'equipcharm 1 '+key].join('\n');
}
