import { sendStarterImage } from '../lib/starter-images.js';
import { updateDatabase, readDatabase } from '../lib/database.js';
import { addDragon } from '../lib/collection.js';
import { createStarter, findStarterSpecies, describeDragon, normalizeDragonName } from '../lib/dragons.js';
import { hasStarter } from '../lib/eligibility.js';
export default {
  name: 'starterdrgon', aliases: ['starterdragon', 'choosestarter'], description: 'Confirm a previewed starter: --dragon-name-choose',
  async execute({ sender, reply, prefix, args, sock, message }) {
    const existing=(await readDatabase()).players?.[sender];
    if(existing&&(existing.starterClaimed===true||hasStarter(existing)))return reply('🔒 You have already claimed your starter dragon. Starter selection is permanently closed for your account, regardless of rank.');
    const raw = args.join(' ').trim();
    if (!raw.startsWith('--') || !/-choose$/i.test(raw)) return reply('Usage: *' + prefix + 'starterdrgon --skrill-choose*. First preview with *' + prefix + 'starthunt --skrill*.');
    const name = raw.slice(2).replace(/-choose$/i, '');
    const found = findStarterSpecies(name);
    if (!found) return reply('Unknown dragon. See *' + prefix + 'starthunt* for available dragons.');
    const result = await updateDatabase(db => {
      const player = db.players[sender];
      if (!player) return { error: 'Register first with *' + prefix + 'register*.' };
      if (!Array.isArray(player.dragons)) player.dragons = [];
      if (player.starterClaimed === true || hasStarter(player)) return { error: '🔒 You have already claimed your starter dragon. Starter selection is permanently closed for your account, regardless of rank.' };
      if (!player.starterSelectionActive || !player.pendingStarter) return { error: 'First preview a dragon with *' + prefix + 'starthunt --' + name + '*.' };
      if (normalizeDragonName(player.pendingStarter) !== normalizeDragonName(found.species)) return { error: 'You previewed *' + player.pendingStarter + '*. Preview *' + found.species + '* before choosing it.' };
      const dragon = createStarter(found.species);
      addDragon(player, dragon);
      player.starterClaimed = true;
      player.starterSelectionActive = false;
      player.pendingStarter = null;
      player.starterDragonId = dragon.id;
      return { dragon };
    });
    if (result.error) return reply(result.error);
    return sendStarterImage(sock, message, result.dragon.species, '🎉 *Starter dragon confirmed!*\n\n' + describeDragon(result.dragon) + '\n\nStarter dragons cannot be traded.', reply);
  }
};
