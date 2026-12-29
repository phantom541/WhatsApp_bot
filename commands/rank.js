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

async function rankCard(player, avatarBuffer, liveName) {
  const level = Math.max(1, Math.min(RIDER_LEVEL_CAP, Number(player.riderLevel) || 1));
  const phase = riderPhase(player);
  const ascended = level === RIDER_LEVEL_CAP && phase === riderPhaseCount(level);
  const currentXp = Math.max(0, Number(ascended ? player.ascensionXp : player.riderXp) || 0);
  const requiredXp = ascended ? currentXp : riderXpNeeded(level, phase);
  const progress = ascended ? 1 : Math.max(0, Math.min(1, currentXp / Math.max(1, requiredXp)));
  const name = safeText(liveName || player.whatsappName || 'Dragon Rider').slice(0, 28);
  const tag = safeText(player.playerId || playerTag(player.whatsappName, player.phoneNumber));
  const rank = safeText(riderRank(player)).toUpperCase();
  const xpLabel = ascended
    ? currentXp.toLocaleString('en-US') + ' / MAX XP'
    : currentXp.toLocaleString('en-US') + ' / ' + requiredXp.toLocaleString('en-US') + ' XP';
  const avatarData = avatarBuffer
    ? 'data:image/png;base64,' + (await sharp(avatarBuffer).resize(162, 162, {fit:'cover'}).png().toBuffer()).toString('base64')
    : '';

  const avatarMarkup = avatarData
    ? '<image href="' + avatarData + '" x="61" y="60" width="162" height="162" preserveAspectRatio="xMidYMid slice" clip-path="url(#avatar)"/>'
    : '<circle cx="142" cy="141" r="81" fill="#283548"/><circle cx="142" cy="119" r="30" fill="#9AA3B2"/><path d="M84 200Q88 158 142 158Q196 158 200 200Z" fill="#9AA3B2"/>';

  const svg = `<svg width="934" height="282" viewBox="0 0 934 282" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <clipPath id="avatar"><circle cx="142" cy="141" r="81"/></clipPath>
    </defs>
    <rect width="934" height="282" fill="#14171F"/>
    <rect x="24" y="24" width="886" height="234" rx="20" fill="#1E2330"/>
    ${avatarMarkup}
    <circle cx="142" cy="141" r="84" fill="none" stroke="#168000" stroke-width="7"/>
    <text x="250" y="108" fill="#FFFFFF" font-size="${Math.max(20, 32 - Math.max(0, name.length - 15) * 0.7)}" font-weight="700" font-family="DejaVu Sans, Arial, sans-serif">${escapeXml(name)}</text>
    <text x="700" y="108" text-anchor="end" fill="#9AA3B2" font-size="22" font-weight="400" font-family="DejaVu Sans, Arial, sans-serif">#${escapeXml(tag)}</text>
    <text x="878" y="76" text-anchor="end" fill="#168000" font-size="30" font-weight="700" font-family="DejaVu Sans, Arial, sans-serif">LVL ${level}</text>
    <text x="260" y="143" fill="#9AA3B2" font-size="20" font-weight="700" font-family="DejaVu Sans, Arial, sans-serif">◆</text>
    <text x="286" y="143" fill="#9AA3B2" font-size="21" font-weight="700" letter-spacing="2" font-family="DejaVu Sans, Arial, sans-serif">${escapeXml(rank)}</text>
    <text x="878" y="143" text-anchor="end" fill="#CBD2DF" font-size="22" font-weight="500" font-family="DejaVu Sans, Arial, sans-serif">${escapeXml(xpLabel)}</text>
    <rect x="260" y="163" width="618" height="27" rx="14" fill="#2D3446"/>
    <rect x="260" y="163" width="${Math.round(618 * progress)}" height="27" rx="14" fill="#168000"/>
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

    const image = await rankCard(player, avatarBuffer, message.pushName);
    return sock.sendMessage(message.key.remoteJid, {
      image,
      caption: '✧ 𝐑𝐈𝐃𝐄𝐑 𝐀𝐒𝐂𝐄𝐍𝐒𝐈𝐎𝐍 ✧\n\n🏆 *' + safeText(riderRank(player)) + '*\n💠 Soul progression synchronized\n\n⌬ COCO / ASTRAL RANK SYSTEM'
    }, {quoted: message});
  }
};
