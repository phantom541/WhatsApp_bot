// Shared dragon-themed move descriptions and display helpers.
import {MOVE_TYPES} from './move-types.js';
export const TYPE_ICONS=Object.freeze({
 storm:'⚡',ember:'🔥',stone:'🪨',shadow:'🌑',tide:'🌊',metal:'⚔️',steel:'⚙️',
 bloom:'🌿',venom:'☠️',frost:'❄️',earth:'🪨',mystery:'✨',fire:'🔥',water:'🌊'
});
// Short one-line descriptions for each move type.
export const TYPE_LINES=Object.freeze({
 storm:'Strikes the foe with crackling lightning.',
 ember:'Burns the target with roaring flame.',
 stone:'Crushes the foe with heavy living rock.',
 shadow:'Hits the foe with void-black shadow.',
 tide:'Smashes the target with surging tidal force.',
 metal:'Slices the foe with razor-edged metal.',
 steel:'Crushes the target with forged steel force.',
 bloom:'Lashes the foe with snapping thorned vines.',
 venom:'Poisons the target with a corrosive venom cloud.',
 frost:'Freezes the foe with a blast of polar ice.',
 earth:'Shakes the foe with a rolling quake.',
 mystery:'Hits the foe with strange twisting magic.',
 fire:'Burns the target with roaring flame.',
 water:'Smashes the target with a surging wave.'
});
export function typeIcon(type){
 const key=String(type||'mystery').toLowerCase();
 return TYPE_ICONS[key]||MOVE_TYPES[key]?.icon||'✨';
}
export function describeMove(name,type='shadow',power=20){
 const key=String(type||'shadow').toLowerCase();
 return TYPE_LINES[key]||MOVE_TYPES[key]?.line||TYPE_LINES.mystery;
}
export const withDescription=move=>({...move,description:move?.description||describeMove(move?.name,move?.type,move?.power)});
