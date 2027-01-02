import {readDatabase} from '../lib/database.js';
import {riderRank} from '../lib/rider-progression.js';
import {activeTitle} from '../lib/achievements.js';
import {readFile} from 'node:fs/promises';
import {CATEGORIES, helpReply} from './help.js';

const line = '━━━━━━━━━━━━━━━━━━━━';
const safe = value => String(value || 'Dragon Rider').replace(/[\r\n*_~`]/g, '').slice(0, 28);
const ICONS = {
  'rider legacy': '👑',
  'guilds & alliances': '🏰',
  'dragon sanctuary': '🐲',
  'the hunting grounds': '⚔️',
  'realms & travel': '🧭',
  'the six forbidden gates': '🌀',
  'phantom arcade': '🎮',
  'the seven eyes': '🌊',
  'rewards & legacy': '💎',
  'trader’s outpost': '🛒',
  'staff & management': '🛡️',
  'group & moderation': '🛠️'
};

export default {
  name: 'menu',
  aliases: ['help', 'h'],
  description: 'Show the command menu, or details for one command or category',
  async execute({sender, reply, prefix, commands, args = [], sock, message}) {
    const query = args.join(' ').trim();
    if (query) return helpReply({reply, args, prefix, commands});
    const p = (await readDatabase()).players?.[sender];
    const header = [
      '╭━━━〔 🐉 *DRΔGØN FΔLL* 〕━━━╮',
      '       *PHANTOM CONSOLE*',
      '╰━━━━━━━━━━━━━━━━━━━━╯',
      '⚡ *DRAKON-PHANTOM* | RPG TERMINAL',
      line,
      '👤 *RIDER:* ' + safe(p?.whatsappName),
      '🏷️ *RANK:* ' + (p ? riderRank(p) : 'Unregistered'),
      '🎖️ *TITLE:* ' + (p ? activeTitle(p) : 'None'),
      '🍓 *POUCH:* ' + (p?.coins || 0) + ' Berries',
      '🏦 *BANK:* ' + (p?.bank || 0) + ' Berries',
      line
    ];
    const body = Object.entries(CATEGORIES).flatMap(([category, names]) => [
      '',
      (ICONS[category] || '•') + ' *' + category.toUpperCase() + '*',
      names.map(name => prefix + name).join(' · ')
    ]);
    const caption = [...header, ...body, '', line, '_Use ' + prefix + 'h <command> for details._', '_The fire is not to be feared. It is to be wielded._', '🐉 *DRAGON FALL • END TRANSMISSION*'].join('\n');
    try {
      const source = await readFile(new URL('../assets/menu/ghost-mascot.svg', import.meta.url));
      const sharp = (await import('sharp')).default;
      const image = await sharp(source).png().toBuffer();
      return sock.sendMessage(message.key.remoteJid, {image, caption}, {quoted: message});
    } catch (error) {
      console.error('Menu mascot image unavailable:', error?.message || error);
      return reply(caption);
    }
  }
};
