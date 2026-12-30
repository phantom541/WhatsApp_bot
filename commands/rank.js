import {readDatabase} from '../lib/database.js';
import {playerTag} from '../lib/identity.js';
import {
  riderRank,
  riderPhase,
  riderPhaseCount,
  riderXpNeeded,
  riderScore,
  RIDER_LEVEL_CAP
} from '../lib/rider-progression.js';

const escapeXml = value => String(value ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&apos;');

const safeText = value => String(value ?? '')
  .replace(/[\r\n*_~`]/g, '')
  .slice(0, 42);

const fmt = value => Math.max(0, Number(value) || 0).toLocaleString('en-US');

function totalRiderXp(player) {
  const level = Math.max(1, Math.min(RIDER_LEVEL_CAP, Math.floor(Number(player.riderLevel) || 1)));
  const phase = riderPhase(player);
  let total = 0;
  for (let current = 1; current < level; current++) {
    for (let step = 1; step <= riderPhaseCount(current); step++) total += riderXpNeeded(current, step);
  }
  for (let step = 1; step < phase; step++) total += riderXpNeeded(level, step);
  total += Math.max(0, Number(player.riderXp) || 0);
  if (level === RIDER_LEVEL_CAP && phase === riderPhaseCount(level)) {
    total += Math.max(0, Number(player.ascensionXp) || 0);
  }
  return total;
}

function nextRank(player) {
  const level = Math.max(1, Math.min(RIDER_LEVEL_CAP, Math.floor(Number(player.riderLevel) || 1)));
  const phase = riderPhase(player);
  if (level === RIDER_LEVEL_CAP && phase === riderPhaseCount(level)) return null;
  const next = {...player};
  if (phase < riderPhaseCount(level)) next.riderPhase = phase + 1;
  else {
    next.riderLevel = level + 1;
    next.riderPhase = 1;
  }
  return riderRank(next);
}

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
    ? 'data:image/png;base64,' + (await (await import('sharp')).default(avatarBuffer).resize(162, 162, {fit:'cover'}).png().toBuffer()).toString('base64')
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

  const sharp = (await import('sharp')).default;
  return sharp(Buffer.from(svg)).png().toBuffer();
}

export default {
  name: 'rank',
  description: 'View your COCO rider rank and experience progress',
  async execute({sender, reply, message, sock, prefix}) {
    const db = await readDatabase();
    const player = db.players?.[sender];
    if (!player) return reply('Register first with ' + prefix + 'register.');

    const players = Object.values(db.players || {}).filter(Boolean);
    const sorted = [...players].sort((a, b) =>
      riderScore(b) - riderScore(a) ||
      totalRiderXp(b) - totalRiderXp(a) ||
      String(a.whatsappName || '').localeCompare(String(b.whatsappName || ''))
    );
    const standing = Math.max(1, sorted.findIndex(p => p === player || (
      p.phoneNumber && player.phoneNumber && p.phoneNumber === player.phoneNumber
    )) + 1);
    const level = Math.max(1, Math.min(RIDER_LEVEL_CAP, Math.floor(Number(player.riderLevel) || 1)));
    const phase = riderPhase(player);
    const maxPhase = riderPhaseCount(level);
    const ascended = level === RIDER_LEVEL_CAP && phase === maxPhase;
    const currentXp = Math.max(0, Number(ascended ? player.ascensionXp : player.riderXp) || 0);
    const neededXp = ascended ? currentXp : riderXpNeeded(level, phase);
    const percent = ascended ? 100 : Math.max(0, Math.min(100, Math.floor(currentXp / Math.max(1, neededXp) * 100)));
    const barLength = 10;
    const filled = ascended ? barLength : Math.round(percent / 100 * barLength);
    const bar = '▰'.repeat(filled) + '▱'.repeat(barLength - filled);
    const upcoming = nextRank(player);
    const nextText = upcoming
      ? '➡️ *Next Rank:* ' + upcoming + ' _(' + fmt(Math.max(0, neededXp - currentXp)) + ' XP away)_'
      : '➡️ *Next Rank:* ✨ Ascended Rider _(Max rank reached)_';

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

    const caption = [
      '━━━━━━━━━━━━━━',
      '🏮 *Dragon Rider:* ' + safeText(message.pushName || player.whatsappName || 'Dragon Rider') + '  #' + safeText(player.playerId || playerTag(player.whatsappName, player.phoneNumber)),
      '🎖️ *Rank:* *' + safeText(riderRank(player)) + '* _(Phase ' + phase + '/' + maxPhase + ' | Lv.' + level + '/' + RIDER_LEVEL_CAP + ')_',
      '🎏 *Experience:* ' + fmt(currentXp) + ' / ' + (ascended ? 'MAX XP' : fmt(neededXp)),
      '📊 `' + bar + '` (' + percent + '%)',
      '🏆 *Standing:* #' + standing + ' of ' + players.length,
      nextText
    ].join('\n');
    let image = null;
    try {
      image = await rankCard(player, avatarBuffer, message.pushName);
    } catch (error) {
      console.warn('Rank card image unavailable:', error?.message || error);
    }
    if (image) {
      try {
        return await sock.sendMessage(message.key.remoteJid, {image, caption}, {quoted: message});
      } catch (error) {
        console.warn('Rank card image send failed:', error?.message || error);
      }
    }
    return reply(caption);
  }
};
