import { STARTER_GUIDE } from '../lib/starter-guide.js';
import { sendStarterImage } from '../lib/starter-images.js';
import { updateDatabase } from '../lib/database.js';
import { hasStarter } from '../lib/eligibility.js';
import { readDatabase } from '../lib/database.js';
import { DRAGON_CLASSES, STARTER_ROSTER, findStarterSpecies, createStarter, describeDragon, normalizeDragonName } from '../lib/dragons.js';

const CLASS_TRAITS = {
  strike: 'Fast, agile flyers with sharp reflexes and quick-hit attacks.',
  stoker: 'Fire-focused dragons built around flame, heat, and pressure.',
  boulder: 'Heavy, sturdy dragons with strong defense and earth-shaking power.',
  mystery: 'Unusual dragons that rely on stealth, tricks, and special abilities.',
  tidal: 'Water-adapted dragons with strong swimming, aquatic defense, and sonic attacks.',
  sharp: 'Precise attackers with blades, spikes, and piercing strikes.',
  tracker: 'Hunters with keen senses, strong tracking instincts, and pursuit skills.'
};

const classKeyFor = input => {
  const normalized = normalizeDragonName(input);
  return Object.entries(DRAGON_CLASSES).find(([key, value]) =>
    normalizeDragonName(key) === normalized || normalizeDragonName(value.label) === normalized
  )?.[0] || null;
};

export default {
  name: 'starthunt', description: 'Choose a starter class, browse its dragons, or preview a dragon with --name',
  async execute({ sender, reply, prefix, args, sock, message }) {
    const existing = (await readDatabase()).players?.[sender];
    if (existing && (existing.starterClaimed === true || hasStarter(existing))) return reply('🔒 You have already claimed your starter dragon. Starter selection is permanently closed for your account, regardless of rank.');
    const requested = args.join(' ').trim().replace(/^--/, '');
    const classKey = requested ? classKeyFor(requested) : null;
    const preview = requested ? findStarterSpecies(requested) : null;
    const starterPreview = preview && STARTER_GUIDE[preview.species] ? preview : null;
    if (requested && !classKey && !starterPreview) {
      return reply('Unknown starter dragon or class. Use *' + prefix + 'starthunt* to view classes, or choose a dragon with *' + prefix + 'starthunt --night-terror*.');
    }

    const result = await updateDatabase(db => {
      const player = db.players[sender];
      if (!player) return 'register';
      if (player.starterClaimed === true || hasStarter(player)) return 'owned';
      player.starterSelectionActive = true;
      player.pendingStarter = starterPreview?.species || null;
      return 'ready';
    });
    if (result === 'register') return reply('Register first with *' + prefix + 'register*, then use *' + prefix + 'starthunt*.');
    if (result === 'owned') return reply('🔒 Starter selection is permanently closed because you have already claimed your starter dragon.');

    if (classKey) {
      const dragonClass = DRAGON_CLASSES[classKey];
      const speciesList = STARTER_ROSTER[classKey] || [];
      return reply([
        '🐉 *COCO | ' + dragonClass.label.toUpperCase() + ' CLASS STARTERS*',
        '━━━━━━━━━━━━━━━━━━━━',
        dragonClass.emoji + ' *' + dragonClass.label + ' Class*',
        '*Specialty:* ' + dragonClass.specialty,
        '',
        '*BEGINNER DRAGONS*',
        ...speciesList.map((species, index) =>
          (index + 1) + '. *' + species + '*\n   ' + (STARTER_GUIDE[species]?.summary || 'A weak beginner dragon.') +
          '\n   Preview: *' + prefix + 'starthunt --' + species.toLowerCase().replace(/\\s+/g, '-') + '*'
        ),
        '',
        '📜 Preview a dragon with *' + prefix + 'starthunt --dragon-name*, then claim it with *' + prefix + 'starterdrgon --dragon-name-choose*.',
        '⚠️ Starters begin at Level 5 and cannot be traded.'
      ].join('\n'));
    }

    if (starterPreview) {
      const dragon = createStarter(starterPreview.species);
      const info = STARTER_GUIDE[starterPreview.species];
      const slug = starterPreview.species.toLowerCase().replace(/\\s+/g, '-');
      const caption = [
        '🐉 *COCO | STARTER DRAGON ENCYCLOPEDIA*',
        '━━━━━━━━━━━━━━━━━━━━',
        starterPreview.dragonClass.emoji + ' *' + starterPreview.species.toUpperCase() + '*',
        '*Class:* ' + starterPreview.dragonClass.label,
        '*Specialty:* ' + starterPreview.dragonClass.specialty,
        '',
        '📖 *ABOUT THIS DRAGON*', info.overview,
        '',
        '🌍 *HABITAT*', info.habitat,
        '',
        '🧠 *TEMPERAMENT*', info.temperament,
        '',
        '⚔️ *COMBAT STYLE*', info.style,
        '',
        '💪 *STRENGTHS*', info.strengths,
        '',
        '⚖️ *TRADE-OFF*', info.tradeoff,
        '',
        '✨ *SIGNATURE ABILITY*', info.signature,
        '',
        '📊 *YOUR LEVEL 5 STARTER STATS*',
        describeDragon(dragon),
        '',
        '🎯 *RIDER ADVICE*', info.tip,
        '',
        '🔒 Your gifted starter is non-tradable. Wild dragons of the same species can still be caught and traded.',
        '',
        '✅ *CLAIM THIS DRAGON*',
        '*' + prefix + 'starterdrgon --' + slug + '-choose*',
        '',
        '↩️ Browse starter classes: *' + prefix + 'starthunt*'
      ].join('\n');
      return sendStarterImage(sock, message, starterPreview.species, caption, reply);
    }

    const classMenu = Object.entries(DRAGON_CLASSES).map(([key, dragonClass], index) =>
      (index + 1) + '. ' + dragonClass.emoji + ' *' + dragonClass.label + ' Class* — ' +
      STARTER_ROSTER[key].length + ' starter dragons\n   Choose: *' + prefix + 'starthunt --' + key + '*'
    );
    return reply([
      '🐉 *COCO | STARTER CLASSES*',
      '━━━━━━━━━━━━━━━━━━━━',
      'Choose a class to browse its beginner dragons.',
      '',
      ...Object.entries(DRAGON_CLASSES).map(([key, dragonClass], index) =>
        (index + 1) + '. ' + dragonClass.emoji + ' *' + dragonClass.label + ' Class*\n   ' + CLASS_TRAITS[key] +
        '\n   Browse: *' + prefix + 'starthunt --' + key + '*'
      ),
      '',
      '━━━━━━━━━━━━━━━━━━━━',
      'Choose carefully. Your gifted starter is permanent and non-tradable.'
    ].join('\n'));
  }
};
