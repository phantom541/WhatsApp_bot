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

async function rankCard(player, avatarBuffer) {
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
    : currentXp.toLocaleString('en-US') + ' / ' + requiredXp.toLocaleString('en-US') + ' PHASE XP';

  let avatarData = '';
  if (avatarBuffer) {
    const png = await sharp(avatarBuffer).resize(128, 128, {fit:'cover'}).png().toBuffer();
    avatarData = 'data:image/png;base64,' + png.toString('base64');
  }

  const avatarMarkup = avatarData
    ? '<image href="' + avatarData + '" x="808" y="38" width="112" height="112" preserveAspectRatio="xMidYMid slice" clip-path="url(#avatar)"/>'
    : '<circle cx="864" cy="94" r="55" fill="#1d3b63"/><path d="M830 120Q832 76 864 76Q896 76 898 120Z" fill="#8bd8e8"/><circle cx="864" cy="62" r="20" fill="#d9eef4"/>';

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
      <clipPath id="avatar"><circle cx="864" cy="94" r="55"/></clipPath>
    </defs>
    <rect width="960" height="300" fill="#070b20"/>
    <rect x="16" y="16" width="928" height="268" rx="18" fill="url(#bg)" stroke="#9b7bea" stroke-width="2"/>
    <path d="M16 16H944V24H16Z" fill="url(#accent)"/>
    <text x="275" y="58" fill="#c4b5fd" font-size="17" font-weight="700" letter-spacing="2">🪪 RIDER ID  /  ${escapeXml(tag)}</text>
    <text x="275" y="105" fill="#c4b5fd" font-size="16" font-weight="700" letter-spacing="3">✧ COCO / ASTRAL RANK ✧</text>
    <text x="275" y="151" fill="#ffffff" font-size="34" font-weight="700">${escapeXml(name)}</text>
    <text x="780" y="177" text-anchor="end" fill="#ffffff" font-size="22" font-weight="700">${escapeXml(rank)}</text>
    <text x="275" y="198" fill="#e9d5ff" font-size="18" font-weight="600">💠 SOUL EXPERIENCE</text>
    <text x="780" y="198" text-anchor="end" fill="#ffffff" font-size="18" font-weight="700">${escapeXml(xpLabel)}</text>
    <rect x="275" y="216" width="505" height="23" rx="12" fill="#30264b"/>
    <rect x="275" y="216" width="${Math.round(505 * progress)}" height="23" rx="12" fill="url(#bar)"/>
    <text x="275" y="265" fill="#c4b5fd" font-size="14" letter-spacing="2">${ascended ? 'MAXIMUM RANK REACHED' : 'PHASE ' + phase + ' OF ' + riderPhaseCount(level) + '  •  ' + Math.round(progress * 100) + '%'}</text>
    ${avatarMarkup}
    <circle cx="864" cy="94" r="59" fill="none" stroke="#b78cff" stroke-width="5"/>
    <text x="864" y="178" text-anchor="middle" fill="#8ea9ca" font-size="12" letter-spacing="2">RIDER PROFILE</text>
    <text x="780" y="265" text-anchor="end" fill="#8ea9ca" font-size="13" letter-spacing="2">NEXUS LINK  /  ACTIVE</text>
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

    let avatarBuffer = null;
    try {
      const url = await sock.profilePictureUrl(sender, 'image');
      if (url) {
        const response = await fetch(url);
        if (response.ok) avatarBuffer = Buffer.from(await response.arrayBuffer());
      }
    } catch (error) {
      console.warn('Rank avatar unavailable:', error?.message || error);
    }

    const image = await rankCard(player, avatarBuffer);
    return sock.sendMessage(message.key.remoteJid, {
      image,
      caption: '✧ 𝐑𝐈𝐃𝐄𝐑 𝐀𝐒𝐂𝐄𝐍𝐒𝐈𝐎𝐍 ✧\n\n🏆 *' + safeText(riderRank(player)) + '*\n💠 Soul progression synchronized\n\n⌬ COCO / ASTRAL RANK SYSTEM'
    }, {quoted: message});
  }
};
