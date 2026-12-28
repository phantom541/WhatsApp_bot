import {readDatabase} from '../lib/database.js';
import {roleOf,roleRank} from '../lib/roles.js';

export default {
  name: 'restart',
  aliases: ['reboot'],
  description: 'Safely reconnect COCO to WhatsApp',
  async execute({phone,reply,args,prefix,sock}) {
    if (roleRank(roleOf(await readDatabase(),phone)) < 1) {
      return reply('⛔ Staff access required to restart COCO.');
    }
    if (args.length) return reply('Usage: *' + prefix + 'restart*');
    await reply('🔄 *COCO RESTART INITIATED*\n\nThe WhatsApp connection will close and reconnect in approximately 3 seconds. Player data and linked-device credentials will be preserved.');
    setTimeout(() => {
      try {
        sock.end(new Error('COCO manual restart requested by staff'));
      } catch (error) {
        console.error('Manual COCO restart failed:', error?.message || error);
      }
    }, 1200);
  }
};
