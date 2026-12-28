import {readDatabase} from '../lib/database.js';
import {hasStarter} from '../lib/eligibility.js';
export default {
  name: 'starter', description: 'See how to choose a starter dragon',
  async execute({ sender, reply, prefix }) {
    const player=(await readDatabase()).players?.[sender];
    if(player&&(player.starterClaimed===true||hasStarter(player)))return reply('🔒 You have already claimed your starter dragon. Starter selection is permanently closed for your account, regardless of rank.');
    return reply('🐉 Starter selection now uses *' + prefix + 'starthunt*.\n1. ' + prefix + 'starthunt\n2. ' + prefix + 'starthunt --skrill\n3. ' + prefix + 'starterdragon --skrill-choose');
  }
};
