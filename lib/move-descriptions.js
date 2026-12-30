// Shared dragon-themed move descriptions and display helpers.
export const TYPE_ICONS=Object.freeze({
 storm:'⚡',ember:'🔥',stone:'🪨',shadow:'🌑',tide:'🌊',metal:'⚔️',steel:'⚙️',
 bloom:'🌿',venom:'☠️',frost:'❄️',earth:'🪨',mystery:'✨',fire:'🔥',water:'🌊'
});
export const TYPE_LORE=Object.freeze({
 storm:'a crackling storm front',
 ember:'a roaring blaze',
 stone:'a crushing slab of living rock',
 shadow:'a shroud of void-black shadow',
 tide:'a surging wall of tidal force',
 metal:'a razor-edged metal surge',
 steel:'a grinding wall of forged steel',
 bloom:'a snapping thorned vine',
 venom:'a corrosive venom cloud',
 frost:'a freezing blast of polar ice',
 earth:'a rolling quake of ancient earth',
 mystery:'a twisting veil of strange magic'
});
export function typeIcon(type){return TYPE_ICONS[String(type||'mystery').toLowerCase()]||'✨'}
export function describeMove(name,type='shadow',power=20){
 const key=String(type||'shadow').toLowerCase();
 const lore=TYPE_LORE[key]||TYPE_LORE.shadow;
 const strength=power>=200?'cataclysmic':power>=120?'devastating':power>=60?'powerful':'swift';
 const colossus=power>=180?' This strike can crack even Colossus-grade defenses.':'';
 return `${name} gathers ${lore} into a ${strength} ${key} attack.${colossus}`.replace(/\s+/g,' ').trim();
}
export const withDescription=move=>({...move,description:move?.description||describeMove(move?.name,move?.type,move?.power)});
