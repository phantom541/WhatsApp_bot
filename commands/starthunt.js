import { STARTER_GUIDE, STARTER_ORDER } from '../lib/starter-guide.js';
import { sendStarterImage } from '../lib/starter-images.js';
import { updateDatabase } from '../lib/database.js';
import { hasStarter } from '../lib/eligibility.js';
import { DRAGON_CLASSES, STARTER_ROSTER, findStarterSpecies, createStarter, describeDragon } from '../lib/dragons.js';
export default {
  name: 'starthunt', description: 'Explore starter classes or preview a dragon with --name',
  async execute({ sender, reply, prefix, args, sock, message }) {
    const requested = args.join(' ').trim();
    const preview = requested ? findStarterSpecies(requested) : null;
    const starterPreview = preview && STARTER_GUIDE[preview.species] ? preview : null;
    if (requested && !starterPreview) return reply('Unknown dragon. Use *' + prefix + 'starthunt* to see all available species. Example: *' + prefix + 'starthunt --skrill*.');
    const result = await updateDatabase(db => {
      const player = db.players[sender];
      if (!player) return 'register';
      if (hasStarter(player) || player.starterClaimed) return 'owned';
      player.starterSelectionActive = true;
      player.pendingStarter = preview?.species || null;
      return 'ready';
    });
    if (result === 'register') return reply('Register first with *' + prefix + 'register*, then use *' + prefix + 'starthunt*.');
    if (result === 'owned') return reply('🐉 You already have a starter dragon. Use *' + prefix + 'dragons* to view it.');
    if (starterPreview) {
      const dragon = createStarter(starterPreview.species);
      const info = STARTER_GUIDE[starterPreview.species];
      const slug = starterPreview.species.toLowerCase().replace(/\s+/g, '-');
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
        '📊 *YOUR LEVEL 1 STARTER STATS*',
        describeDragon(dragon),
        '',
        '🎯 *RIDER ADVICE*', info.tip,
        '',
        '🔒 Your gifted starter is non-tradable. Wild dragons of the same species can still be caught and traded.',
        '',
        '✅ *CLAIM THIS DRAGON*',
        '*' + prefix + 'starterdrgon --' + slug + '-choose*',
        '',
        '↩️ View all 28 starters: *' + prefix + 'starthunt*'
      ].join('\n');
      return sendStarterImage(sock, message, starterPreview.species, caption, reply);
    }
    const lineup=Object.entries(STARTER_ROSTER).flatMap(([key,speciesList])=>{
      const dragonClass=DRAGON_CLASSES[key];
      return [dragonClass.emoji+' *'+dragonClass.label.toUpperCase()+' CLASS*',...speciesList.map((species,index)=>{
        const info=STARTER_GUIDE[species],slug=species.toLowerCase().replace(/\\s+/g,'-');
        return (index+1)+'. *'+species+'*\\n   '+info.summary+'\\n   🔎 *'+prefix+'starthunt --'+slug+'*';
      }), ''];
    });
    return reply([
      '🐉 *COCO | THE 28 WEAK STARTERS*',
      '━━━━━━━━━━━━━━━━━━━━',
      'Choose one of 28 very weak beginner dragons. COCO keeps the seven dragon classes; there are no regions.',
      '',
      ...lineup,
      '━━━━━━━━━━━━━━━━━━━━',
      '📜 *HOW TO CHOOSE*',
      '1️⃣ Preview a dragon using *'+prefix+'starthunt --dragon-name*.',
      '2️⃣ Inspect its image, details, and Level 1 starter stats.',
      '3️⃣ Claim it with *'+prefix+'starterdrgon --dragon-name-choose*.',
      '',
      '⚠️ Only one gifted starter per rider. Starters begin at Level 1 and cannot be traded.'
    ].join('\\n'));

  }
};
