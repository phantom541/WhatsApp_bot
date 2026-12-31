import { updateDatabase } from '../lib/database.js';
import { roleOf } from '../lib/roles.js';
import { targetPlayer, logStaff, targetFromMessage } from '../lib/admin.js';
import { phoneDigits } from '../lib/identity.js';
import { grantSeaEye, formatEyeBoost } from '../lib/sea-eyes.js';

export default {
  name: 'grant-eye',
  description: 'Owner or Creator grant of a Sea Eye to a registered player',
  async execute({ phone, reply, args, prefix, message }) {
    const resolved=targetFromMessage(message,args),target=resolved.target,rest=resolved.fromContext?resolved.args:resolved.args.slice(1);
    const eyeId = String(rest[0] || '').toLowerCase();
    if (!target || !eyeId) {
      return reply('Usage: ' + prefix + 'grant-eye NUMBER blazz, tag a player, or reply to their message with '+prefix+'grant-eye blazz.\nEyes: blazz, sino, dezer, aeria, beru, vapir, zite');
    }
    const result = await updateDatabase(db => {
      if (!['owner','creator'].includes(roleOf(db, phone))) return { error: '⛔ Only an Owner or the Creator can grant a Sea Eye.' };
      const found = targetPlayer(db, target);
      if (!found) return { error: 'Player not found. The target must be registered.' };
      const granted = grantSeaEye(found.player, eyeId);
      if (granted.error) return granted;
      logStaff(db, phone, 'grant sea eye', granted.eye.name + ' granted to registered rider');
      return { playerName: found.player.whatsappName || 'Dragon Rider', eye: granted.eye, eyeBoost: granted.eyeBoost };
    });
    if (result.error) return reply(result.error);
    return reply('👁️ *CREATOR’S GRANT*\nThe Eye of ' + result.eye.name + ' (' + result.eye.power + ') has been bestowed upon ' + result.playerName + '.\nThe Seven Seas acknowledge your decree.' + (result.eyeBoost ? '\n\n' + formatEyeBoost(result.eyeBoost) : ''));
  }
};
