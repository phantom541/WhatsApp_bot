import {readDatabase} from '../lib/database.js';
import {riderRank} from '../lib/rider-progression.js';
import {activeTitle} from '../lib/achievements.js';
import { readFile } from 'node:fs/promises';



const line = '━━━━━━━━━━━━━━━━━━━━';
const safe = value => String(value || 'Dragon Rider').replace(/[\r\n*_~`]/g, '').slice(0, 28);

export default {
  name: 'menu',
  description: 'Open the Dragon Fall command console',
  async execute({sender, reply, prefix, sock, message}) {
    const p = (await readDatabase()).players?.[sender];
    const c = name => prefix + name;
    const header = [
      '╭━━━〔 🐉 *DRΔGØN FΔLL* 〕━━━╮',
      '       *PHANTOM CONSOLE*',
      '╰━━━━━━━━━━━━━━━━━━━━╯',
      '⚡ *DRAKON-PHANTOM* | RPG TERMINAL',
      line,
      '👤 *RIDER:* ' + safe(p?.whatsappName),
      '🏷️ *RANK:* ' + (p ? riderRank(p) : 'Unregistered'),
      '🎖️ *TITLE:* ' + (p ? activeTitle(p) : 'None'),
      '🪙 *POUCH:* ' + (p?.coins || 0),
      '🏦 *BANK:* ' + (p?.bank || 0),
      line
    ];
    const sections = [
      ['👑 *RIDER LEGACY*', [
        [c('profile'), 'Rider identity & progression'],
        [c('bank'), 'View pouch and bank balances'],
        [c('deposit 100'), 'Deposit pouch Berries into bank'],
        [c('withdraw 100'), 'Withdraw bank Berries into pouch'],
        [c('pay 500 @player'), 'Send pouch Berries to another rider'],
        [c('register'), 'Register as a rider']
      ]],
      ['🏰 *GUILDS & ALLIANCES*', [
        [c('guild'), 'Guild command guide'],
        [c('guilds'), 'List guild names only'],
        [c('guild create Eclipse'), 'Found a new guild'],
        [c('guild invite'), 'Create a member invitation'],
        [c('guild info 1'), 'View guild assets, members and full roster'],
        [c('guild top'), 'View guild rankings with leaders only'],
        [c('guild donate 1000'), 'Donate Berries to the guild treasury'],
        [c('guild upgrade'), 'Leader starts a guild project for Guild XP'],
        [c('guild mission'), 'View the weekly guild mission'],
        [c('territory'), 'View guild territory wars'],
        [c('territory challenge forest'), 'Leader declares a war for a region']
      ]],
      ['🐲 *DRAGON SANCTUARY*', [
        [c('dragons'), 'View your collection'],
        [c('dragon 1'), 'Inspect by collection number'],
        [c('species'), 'Browse the bestiary'],
        [c('types'), 'View elemental type matchups'],
        [c('classes'), 'Browse dragon classes'],
        [c('party'), 'View your six-dragon party'],
        [c('den'), 'Stored dragons'],
        [c('moves'), 'Inspect dragon moves'],
        [c('teach 1'), 'Teach a new move (replace slot 1-4)'],
        [c('evolve'), 'Evolve an eligible dragon'],
        [c('bond'), 'View dragon bond, traits and Bond Skills'],
        [c('bondskills'), 'View all Bond Skills'],
        [c('awaken 1'), 'Awaken a level 100 Soulbound dragon'],
        [c('breed'), 'View breeding parents and eggs'],
        [c('breed 1 2'), 'Breed two party dragons for an egg'],
        [c('hatch'), 'Hatch ready breeding eggs'],
        [c('sovereign'), 'View Sovereign trials for awakened dragons'],
        [c('sovereign 1 ashen'), 'Attempt a Sovereign trial'],
        [c('soul'), 'View Soul Fragments and bind them to dragons'],
        [c('corruption'), 'View and manage dragon corruption'],
        [c('fuse'), 'View fusion recipes and eligible dragons'],
        [c('personality'), 'View dynamic dragon personalities'],
        [c('nemesis'), 'Track and hunt your Nemesis rival'],
        [c('transfer'), 'Move dragons between party and den'],
        [c('gdn 2 @to @player'), 'Gift a non-starter party dragon to a tagged player or message reply'],
        [c('rest'), 'Rest party dragons only (not den)'],
        [c('heal'), 'Heal party dragons only (not den)'],
        [c('recruit'), 'Recruit a dragon into your party'],
        [c('swap'), 'Swap party positions'],
        [c('prepare'), 'Prepare for an expedition']
      ]],
      ['⚔️ *THE HUNTING GROUNDS*', [
        [c('hunt'), 'Seek wild dragons'],
        [c('spawn'), 'See the active dragon spawn'],
        [c('catch'), 'Catch or challenge a spawned dragon'],
        [c('battle'), 'Start a battle'],
        [c('battlefight 1'), 'Use a battle move (1-4, Colossus 1-6)'],
        [c('swap 2'), 'Switch active dragon'],
        [c('flee'), 'Flee from battle'],
        [c('colossus'), 'Check Colossal Beasts'],
        [c('raid'), 'Open the Dragon Raid guide'],
        [c('raid start ashentitan'), 'Open a raid lobby in this group'],
        [c('raid join'), 'Join the open raid lobby'],
        [c('raid attack 1'), 'Attack the raid boss on your turn']
      ]],
      ['🧭 *REALMS & TRAVEL*', [
        [c('regions'), 'Discover regions'],
        [c('travel'), 'Travel between unlocked regions'],
        [c('explore'), 'Explore the current region for secrets'],
        [c('explore status'), 'View exploration progress for all regions']
      ]],
      ['🌀 *THE SIX FORBIDDEN GATES*', [
        [c('dungeons'), 'Discover dungeon gates'],
        [c('dungeon'), 'View or enter a dungeon']
      ]],
      ['🎮 *PHANTOM ARCADE*', [
        [c('trivia'), 'Dragon trivia'],
        [c('pvp'), 'Player versus player (reply with '+c('pvp challenge')+')'],
        [c('tournament'), 'Group bracket event with a Berry prize'],
        [c('slot'), 'Virtual Berries slot machine'],
        [c('egghunt'), 'Hide three eggs and dig for rewards'],
        [c('guessdragon'), 'Guess a dragon from three clues'],
        [c('dice 500'), 'Open a dice duel, then another rider runs dice accept'],
        [c('memory'), 'Flip cards and match three dragon pairs'],
        [c('nest 1'), 'Open one lucky nest each day'],
        [c('race'), 'Group speed quiz with Berry prizes'],
        [c('slottourney start 500'), 'Group slot tournament for the entry pot'],
        [c('arcadelb'), 'Arcade leaderboard: top riders by wins and rewards'],
        [c('play'), 'Download a song by name or link'],
        [c('dl'), 'Download a video from a link']
      ]],
      ['🌊 *THE SEVEN EYES*', [
        [c('eyes'), 'Seven Eyes collection and Colossal progress']
      ]],
      ['💎 *REWARDS & LEGACY*', [
        [c('daily'), 'Claim daily Berries'],
        [c('quests'), 'View quests'],
        [c('claimquest'), 'Claim a completed quest'],
        [c('achievements'), 'Milestones and rewards'],
        [c('titles'), 'Unlockable titles'],
        [c('leaderboard'), 'Top riders'],
        [c('rank'), 'View your rider rank card'],
        [c('reputation'), 'View Hunter, Protector and Rider reputation'],
        [c('artifacts'), 'View and equip ancient artifacts']
      ]],
      ['🛒 *TRADER’S OUTPOST*', [
        [c('mart'), 'Supplies and evolution stones'],
        [c('shop'), 'Battle charms'],
        [c('shop'), 'Charms apply automatically when bought'],
        [c('buy'), 'Purchase an item'],
        [c('bag'), 'Your inventory'],
        [c('use'), 'Use an item']
      ]],
      ['🛡️ *STAFF & MANAGEMENT*', [
        [c('staff'), 'Staff role management'],
        [c('addmod'), 'Appoint or restore a Mod'],
        [c('addowner'), 'Appoint or restore an Owner'],
        [c('ban'), 'Issue a timed bot ban'],
        [c('unban'), 'Lift a bot ban'],
        [c('help'), 'Command and menu-section help'],
        [c('stafflog'), 'Staff audit log'],
        [c('group'), 'Group settings'],
        [c('ping'), 'Check bot response']
      ]]
    ];
    const body = sections.flatMap(([title, entries]) => [
      '',
      title,
      ...entries.map(([command, description]) => '│ ' + command + '\n╰─ ' + description)
    ]);
    const caption = [...header, ...body, '', line, '_The fire is not to be feared. It is to be wielded._', '🐉 *DRAGON FALL • END TRANSMISSION*'].join('\n');
    try {
      const source = await readFile(new URL('../assets/menu/ghost-mascot.svg', import.meta.url));
      const sharp = (await import('sharp')).default;
      const image = await sharp(source).png().toBuffer();
      return sock.sendMessage(message.key.remoteJid, { image, caption }, { quoted: message });
    } catch (error) {
      console.error('Menu mascot image unavailable:', error?.message || error);
      return reply(caption);
    }
  }
};
