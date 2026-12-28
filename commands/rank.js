import {readDatabase} from '../lib/database.js';
import {playerTag} from '../lib/identity.js';
import {
  riderRank,
  riderPhase,
  riderPhaseCount,
  riderXpNeeded,
  RIDER_LEVEL_CAP
} from '../lib/rider-progression.js';
import sharp from 'sharp';

const escapeXml = value => String(value ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&apos;');

const safeText = value => String(value ?? '')
  .replace(/[\r\n*_~`]/g, '')
  .slice(0, 42);

function rankCard(player) {
  const level = Math.max(1, Math.min(RIDER_LEVEL_CAP, Number(player.riderLevel) || 1));
  const phase = riderPhase(player);
  const ascended = level === RIDER_LEVEL_CAP && phase === riderPhaseCount(level);
  const currentXp = Math.max(0, Number(ascended ? player.ascensionXp : player.riderXp) || 0);
  const requiredXp = ascended ? currentXp : riderXpNeeded(level, phase);
  const progress = ascended ? 1 : Math.max(0, Math.min(1, currentXp / Math.max(1, requiredXp)));
  const name = safeText(player.whatsappName || 'Dragon Rider').slice(0, 28);
  const tag = safeText(player.playerId || playerTag(player.whatsappName, player.phoneNumber));
  const rank = safeText(riderRank(player));
  const xpLabel = ascended
    ? currentXp.toLocaleString('en-US') + ' ASCENSION XP'
    : currentXp.toLocaleString('en-US') + ' / ' + requiredXp.toLocaleString('en-US');

  const svg = `<svg width="960" height="300" viewBox="0 0 960 300" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#10264f"/>
        <stop offset="1" stop-color="#071326"/>
      </linearGradient>
      <linearGradient id="accent" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#16b8d4"/>
        <stop offset="1" stop-color="#4b78ff"/>
      </linearGradient>
      <linearGradient id="bar" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#14b8a6"/>
        <stop offset="1" stop-color="#55d6ff"/>
      </linearGradient>
      <clipPath id="avatar"><circle cx="142" cy="150" r="94"/></clipPath>
    </defs>
    <rect width="960" height="300" fill="#070b20"/>
    <rect x="16" y="16" width="928" height="268" rx="18" fill="url(#bg)" stroke="#9b7bea" stroke-width="2"/>
    <path d="M16 16H944V24H16Z" fill="url(#accent)"/>
    <circle cx="142" cy="150" r="101" fill="#0b1930" stroke="#b78cff" stroke-width="5"/>
    <g clip-path="url(#avatar)">
      <rect x="48" y="56" width="188" height="188" fill="#1d3b63"/>
      <circle cx="142" cy="142" r="72" fill="#254d78" opacity=".7"/>
      <path d="M73 198L104 147L128 167L151 111L178 153L211 198Z" fill="#0b1c34"/>
      <path d="M97 117L118 88L133 113L147 77L164 112L185 93L180 148L159 171L126 171L103 150Z" fill="#d9eef4" stroke="#68c9d5" stroke-width="5" stroke-linejoin="round"/>
      <path d="M116 128L128 137L139 126L150 137L165 126" fill="none" stroke="#10243f" stroke-width="7" stroke-linecap="round"/>
      <path d="M119 159L142 178L166 159" fill="none" stroke="#10243f" stroke-width="7" stroke-linecap="round"/>
      <path d="M89 193L108 166L126 180L142 198L158 180L177 166L196 193" fill="none" stroke="#5be0df" stroke-width="7" stroke-linecap="round"/>
    </g>
    <text x="275" y="78" fill="#c4b5fd" font-size="18" font-weight="700" letter-spacing="4">✧ COCO / ASTRAL RANK ✧</text>
    <text x="275" y="132" fill="#ffffff" font-size="34" font-weight="700">${escapeXml(name)}</text>
    <text x="276" y="164" fill="#b8a8e8" font-size="19">${escapeXml(tag)}</text>
    <text x="900" y="132" text-anchor="end" fill="#ffffff" font-size="25" font-weight="700">${escapeXml(rank)}</text>
    <text x="275" y="207" fill="#e9d5ff" font-size="19" font-weight="600">💠 SOUL EXPERIENCE</text>
    <text x="900" y="207" text-anchor="end" fill="#ffffff" font-size="20" font-weight="700">${escapeXml(xpLabel)}</text>
    <rect x="275" y="224" width="625" height="25" rx="13" fill="#30264b"/>
    <rect x="275" y="224" width="${Math.round(625 * progress)}" height="25" rx="13" fill="url(#bar)"/>
    <text x="275" y="270" fill="#c4b5fd" font-size="14" letter-spacing="2">${ascended ? 'MAXIMUM RANK REACHED' : 'PHASE ' + phase + ' OF ' + riderPhaseCount(level) + '  •  ' + Math.round(progress * 100) + '%'}</text>
    <text x="900" y="270" text-anchor="end" fill="#8ea9ca" font-size="14" letter-spacing="2">NEXUS LINK  /  ACTIVE</text>
  </svg>`;

  return sharp(Buffer.from(svg)).png().toBuffer();
}

export default {
  name: 'rank',
  description: 'View your COCO rider rank and experience progress',
  async execute({sender, reply, message, sock, prefix}) {
    const db = await readDatabase();
    const player = db.players?.[sender];
    if (!player) return reply('Register first with ' + prefix + 'register.');

    const image = await rankCard(player);
    return sock.sendMessage(message.key.remoteJid, {
      image,
      caption: '✧ 𝐑𝐈𝐃𝐄𝐑 𝐀𝐒𝐂𝐄𝐍𝐒𝐈𝐎𝐍 ✧\\n\\n🏆 *' + safeText(riderRank(player)) + '*\\n💠 Soul progression synchronized\\n\\n⌬ COCO / ASTRAL RANK SYSTEM'
    }, {quoted: message});
  }
};
