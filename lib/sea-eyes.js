export const SEA_EYES = Object.freeze([
  { id: 'blazz', name: 'Blazz', sea: 'Fire Sea', power: 'Fire', beastId: 'death', beastName: 'Death the Wolf' },
  { id: 'sino', name: 'Sino', sea: 'Ice Sea', power: 'Ice', beastId: 'orchestra', beastName: 'Orchestra of the Doom Echo' },
  { id: 'dezer', name: 'Dezer', sea: 'Sand Sea', power: 'Sand', beastId: 'goldhuneenay', beastName: 'Goldhuneenay the Inexhaustible' },
  { id: 'aeria', name: 'Aeria', sea: 'Storm Sea', power: 'Storm', beastId: 'siegwurm', beastName: 'Siegwurm the Sky Ruler' },
  { id: 'beru', name: 'Beru', sea: 'Water Sea', power: 'Water', beastId: 'ctarnidd', beastName: 'Ctarnidd of the Abyss' },
  { id: 'vapir', name: 'Vapir', sea: 'Shadow Sea', power: 'Shadows', beastId: 'lycagon', beastName: 'Lycagon the Nightslayer' },
  { id: 'zite', name: 'Zite', sea: 'Star Sea', power: 'Stars', beastId: 'wethermon', beastName: 'Wethermon the Tombguard' }
]);

export const EYE_BEAST_BOOST=Object.freeze({maxHp:0.30,attack:0.30,defense:0.30,speed:0.30});
const EYE_COMBAT_TYPES=Object.freeze({Fire:'ember',Ice:'frost',Sand:'stone',Storm:'storm',Water:'tide',Shadows:'shadow',Stars:'cosmic'});
const beastKey=value=>String(value||'').toLowerCase().replace(/[^a-z0-9]/g,'');
export function linkedBeastOf(player,eye){
  if(!eye||!Array.isArray(player?.dragons))return null;
  const ids=new Set([beastKey(eye.beastId),beastKey(eye.beastName)]);
  return player.dragons.find(d=>d&&typeof d==='object'&&(
    ids.has(beastKey(d.colossusId))||ids.has(beastKey(d.species))||ids.has(beastKey(d.name))||ids.has(beastKey(d.colossusName))
  ))||null;
}
// When a rider owns an Eye and its linked Colossus, that beast receives a permanent 30% boost and its Eye element.
export function applyEyeBoost(player,eye){
  const beast=linkedBeastOf(player,eye);
  if(!beast)return null;
  if(!Array.isArray(beast.eyeBoosts))beast.eyeBoosts=[];
  if(beast.eyeBoosts.includes(eye.id))return null;
  const boosts={};
  for(const [stat,factor] of Object.entries(EYE_BEAST_BOOST)){
    const before=Math.max(0,Number(beast[stat])||0);
    if(before<=0)continue;
    const after=Math.max(before+1,Math.round(before*(1+factor)));
    beast[stat]=after;
    if(stat==='maxHp')beast.hp=Math.min(after,Math.max(1,Number(beast.hp)||after)+(after-before));
    boosts[stat]={from:before,to:after};
  }
  beast.eyeBoosts.push(eye.id);
  beast.element=eye.power;
  beast.eyeElement=eye.power;
  beast.combatType=EYE_COMBAT_TYPES[eye.power]||beast.combatType||'neutral';
  return {beast:beast.species||eye.beastName,eyeId:eye.id,eyeName:eye.name,element:eye.power,combatType:beast.combatType,boosts};
}
export function formatEyeBoost(boost){
  if(!boost)return '';
  const labels={maxHp:'❤️ Max HP',attack:'⚔️ Attack',defense:'🛡️ Defense',speed:'⚡ Speed'};
  const lines=Object.entries(boost.boosts||{}).map(([stat,pair])=>'┃ '+labels[stat]+': '+pair.from+' → '+pair.to+' (+'+(pair.to-pair.from)+')');
  if(!lines.length)return '';
  return ['╭━━━『 👁️ SEA EYE BLESSING 』━━━╮','┃ 👑 '+boost.beast+' absorbed the power of the Eye of '+boost.eyeName+'.','┃ 💠 Element: '+(boost.element||'Unknown'),...lines,'╰━━━━━━━━━━━━━━━━━━━╯'].join('\n');
}
export function normalizeEyes(player) {
  if (!Array.isArray(player.seaEyes)) player.seaEyes = [];
  if (!Array.isArray(player.colossalBeastsDefeated)) player.colossalBeastsDefeated = [];
  player.colossalBeastsDefeated = [...new Set(player.colossalBeastsDefeated.filter(Boolean))];

  // Preserve every currently owned Eye, including Creator grants and legacy earned Eyes.
  const legacyEarned = Array.isArray(player.beastEarnedEyes) ? player.beastEarnedEyes : [];
  const defeatedEyes = SEA_EYES
    .filter(eye => player.colossalBeastsDefeated.some(key => key === eye.beastId || key === eye.beastName))
    .map(eye => eye.id);
  player.seaEyes = [...new Set([...player.seaEyes, ...legacyEarned, ...defeatedEyes])]
    .filter(id => SEA_EYES.some(eye => eye.id === id));
  player.beastEarnedEyes = [];
  // Apply owned Eyes to linked Colossi even when the Eye was granted first.
  for(const eye of SEA_EYES)if(player.seaEyes.includes(eye.id))applyEyeBoost(player,eye);
}

export function recordColossusDefeat(player, beast) {
  normalizeEyes(player);
  const beastKey = beast?.colossusId || beast?.species || beast?.id;
  if (!beastKey) {
    return { newDefeat: false, defeated: player.colossalBeastsDefeated.length, awarded: [], error: 'Missing Colossus identifier.' };
  }

  if (player.colossalBeastsDefeated.includes(beastKey)) {
    return { newDefeat: false, defeated: player.colossalBeastsDefeated.length, awarded: [] };
  }

  player.colossalBeastsDefeated.push(beastKey);
  const eye = SEA_EYES.find(item => item.beastId === beastKey || item.beastName === beastKey);
  const awarded = [];

  // The milestone is based on unique Colossus defeats, not on how many Eyes remain unowned.
  let eyeBoost = null;
  if (eye && !player.seaEyes.includes(eye.id)) {
    player.seaEyes.push(eye.id);
    awarded.push(eye);
    eyeBoost = applyEyeBoost(player, eye);
  }

  return {
    newDefeat: true,
    defeated: player.colossalBeastsDefeated.length,
    awarded,
    beast: beast?.species || eye?.beastName || String(beastKey),
    eye: eye || null,
    eyeBoost
  };
}

export function grantSeaEye(player, eyeId) {
  normalizeEyes(player);
  const eye = SEA_EYES.find(item => item.id === String(eyeId || '').toLowerCase());
  if (!eye) return { error: 'Unknown Eye. Choose: ' + SEA_EYES.map(item => item.id).join(', ') + '.' };
  if (player.seaEyes.includes(eye.id)) return { error: 'This player already owns the Eye of ' + eye.name + '.' };
  player.seaEyes.push(eye.id);
  return { eye, eyeBoost: applyEyeBoost(player, eye) };
}

export function eyeCollection(player) {
  normalizeEyes(player);
  return SEA_EYES.map(eye => ({ ...eye, owned: player.seaEyes.includes(eye.id) }));
}
