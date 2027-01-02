export const CATEGORIES={
 'ai & knowledge':['ai','examine','summarise','translate','brainstorm','factcheck','explain','rewrite'],
 'rider legacy':['profile','register','rank','achievements','titles','bank','deposit','withdraw','pay'],
 'guilds & alliances':['guild','guilds','territory'],
 'dragon sanctuary':['dragons','dragon','species','allcreatures','mythicals','mythicalinfo','mythicalmoves','types','classes','party','den','moves','learnset','evolve','bond','awaken','breed','hatch','sovereign','soul','corruption','fuse','personality','nemesis','transfer','rest','heal','recruit','swap','prepare'],
 'the hunting grounds':['hunt','spawn','catch','battle','battlefight','flee','colossus','raid'],
 'realms & travel':['regions','travel','explore'],
 'the six forbidden gates':['dungeons','dungeon'],
 'phantom arcade':['trivia','pvp','tournament','tch','slot','play','dl','sticker','egghunt','guessdragon','dice','memory','nest','race','slottourney','arcadelb'],
 'the seven eyes':['eyes'],
 'rewards & legacy':['daily','quests','claimquest','achievements','titles','leaderboard','rank','reputation','artifacts'],
 'trader’s outpost':['mart','shop','equipcharm','buy','bag','use'],
 'staff & management':['staff','addmod','addowner','ban','unban','stafflog','staffperks','botmode','grant','grantitem','group','creator','spawnmythical','gmythical','evalgrant','evalrevoke','eval','resetplayer','inspectrider','staffheal','staffcreature','setberries','setdragonlevel','cmdban'],
 'group & moderation':['open','close','lock','unlock','kick','add','promote','demote','mute','unmute','antilink','antispam','warn','warnings','delete','tagall','hidetag','setname','setdesc','setpp','link','revoke','welcome','goodbye','setwelcome','groupinfo','admins','members','owner','truth','dare','ship']
};
import {COMMAND_ALIASES,SHORTCUTS} from '../lib/command-aliases.js';
const META={
 guild:{aliases:['g'],category:'Guilds & Alliances',usage:'[create <name>|invite|join <code>|info [number|name]|members [number|name]|leave|list|top|promote|demote|kick|leader|disband]',cooldown:'None',description:'Found a rider guild, invite members, assign officers and inspect guild assets, member count and full roster. Rankings show only the leader.'},
 guilds:{aliases:['gs','guilddirectory'],category:'Guilds & Alliances',usage:'',cooldown:'None',description:'List all guild names only. Use guild info <number|name> to inspect a guild.'},
 play:{aliases:['song','music'],category:'Phantom Arcade',usage:'<song name or link>',cooldown:'30s for Players and Officers; Mods and above bypass',description:'Search YouTube for a song, download the audio and send it as an mp3 with the title and thumbnail. Max 16 MB. Needs yt-dlp and ffmpeg on the bot host.'},
 dl:{aliases:['video','download'],category:'Phantom Arcade',usage:'<link>',cooldown:'30s for Players and Officers; Mods and above bypass',description:'Download a video from TikTok, Instagram, YouTube, X or Facebook and send it to the chat. Max 64 MB; falls back to 360p when the file is too large. Needs yt-dlp and ffmpeg on the bot host.'},
 sticker:{aliases:['stick','makesticker'],category:'Phantom Arcade',usage:'reply to an image',cooldown:'10s for Players and Officers; Mods and above bypass',description:'Turn a replied image, or an image with the caption '+ '!sticker, into a square 512x512 WebP sticker. Max 16 MB.'},
 creator:{aliases:['console'],category:'Staff & Management',cooldown:'None',description:'Creator-only player asset console. Inspect riders, set gold/bank/XP, adjust dragon levels, grant dragons and items.'},
 eval:{aliases:['exec'],category:'Staff & Management',usage:'<JavaScript code>',cooldown:'None',description:'Run JavaScript in COCO runtime. Creator or explicitly granted eval users only; private chat only.'},
 evalgrant:{aliases:['grant-eval'],category:'Staff & Management',usage:'@player or reply',cooldown:'None',description:'Creator-only grant of eval access to a trusted player.'},
 evalrevoke:{aliases:['revoke-eval'],category:'Staff & Management',usage:'@player or reply',cooldown:'None',description:'Creator-only revoke eval access from a player.'},
 bank:{aliases:['balance'],category:'Rider Legacy',cooldown:'None',description:'View your pouch and bank balances.'},
 moves:{aliases:['skills','moveset'],category:'Dragon Sanctuary',usage:'[dragon number]',cooldown:'None',description:'View equipped moves, reserve moves and a waiting move unlock.'},
 learnset:{aliases:['learnsets','movepool','movelist'],category:'Dragon Sanctuary',usage:'<dragon name | bestiary number> | list [page] | colossus [name] | types',cooldown:'None',description:'Browse any dragon moveset. Shows the random learn level, element type, power, accuracy and description of every move.'},
 allcreatures:{aliases:['creaturelist','allspecies'],category:'Dragon Sanctuary',usage:'[page] | get',cooldown:'None',description:'Paginated list of every dragon and Colossus. Creator only: allcreatures get gives the Creator every creature at level 100, max stats, 2,000,000 XP and best moves.'},
 teach:{aliases:['learn'],category:'Dragon Sanctuary',usage:'<slot 1-4 | old move name>',cooldown:'None',description:'Teach the waiting move by replacing one equipped move. Offer lasts 60 seconds.'},
 remove:{aliases:[],category:'Dragon Sanctuary',usage:'--<old move name>',cooldown:'None',description:'Forget a named equipped move when a dragon is waiting to learn a new move.'},
 battlefight:{aliases:['fight','attack'],category:'The Hunting Grounds',usage:'<slot>',cooldown:'None',description:'Use a battle move. Dragons use slots 1-4; Colossal Beasts use slots 1-6.'},
 swap:{aliases:['switch'],category:'Dragon Sanctuary',usage:'<slot 1-6> | <slotA> <slotB>',cooldown:'None',description:'Switch your active dragon, or rearrange party positions with two numbers.'},
 pvp:{aliases:['duel'],category:'Phantom Arcade',usage:'challenge | accept | decline | cancel | status',cooldown:'None',description:'Duel another rider in a group. Reply to them with !pvp challenge.'},
 tournament:{aliases:['tourney'],category:'Phantom Arcade',usage:'start | join | begin | status | cancel',cooldown:'None',description:'Short group bracket for 2 to 8 riders. Matches use PvP. The champion wins Berries.'},
 deposit:{category:'Rider Legacy',usage:'<amount>',cooldown:'None',description:'Move a positive whole amount from pouch to bank.'},
 withdraw:{category:'Rider Legacy',usage:'<amount>',cooldown:'None',description:'Move a positive whole amount from bank to pouch.'},
 pay:{category:'Rider Legacy',usage:'<amount> @player | reply with <amount>',cooldown:'None',description:'Send Berries from your pouch to a tagged or replied-to registered rider.'},
 give:{aliases:['givecreature','giftcreature'],category:'Dragon Sanctuary',usage:'<party position> (tag or reply to recipient)',cooldown:'None',description:'Give a creature from your party to a tagged or replied-to registered rider. If their party is full, it goes to their Den.'},
 slot:{aliases:['bet'],category:'Phantom Arcade',usage:'<amount>',cooldown:'10s for Players and Officers; Mods and above bypass',description:'Spin a 3x3 slot machine. Bet 100-20,000 Berries; cherry pays 1x, clover pays 3x and money pays 5x.'},
 mart:{category:'Trader’s Outpost',usage:'[1–7] or --category=<name>',cooldown:'None',description:'Browse seven premium-priced pages or filter by healing, battle, capture, evolution, training or rare supplies.'},
 shop:{category:'Trader’s Outpost',cooldown:'None',description:'Browse four charms from 3,000,000 Berries. Bought charms apply automatically to party position 1 for +30%.'},
 rest:{category:'Dragon Sanctuary',cooldown:'5m for Players and Officers; Mods and above bypass',description:'Restore HP and PP to party dragons only. Den dragons are not included.'},
 heal:{category:'Dragon Sanctuary',cooldown:'160s for Players and Officers; Mods and above bypass'},
 trivia:{category:'Phantom Arcade',usage:'[1|2|3]',cooldown:'2m for Players and Officers; Mods and above bypass',description:'Answer dragon trivia. Correct answers award 500 gold.'},
 spawn:{category:'The Hunting Grounds',usage:'',cooldown:'60s for Players and Officers; Mods and above bypass',description:'Spawn a wild dragon.'},
 hunt:{category:'The Hunting Grounds',usage:'',cooldown:'60s for Players and Officers; Mods and above bypass',description:'Search for a wild dragon.'},
 ban:{category:'Staff & Management',usage:'<player or reply> <reason> <duration>',cooldown:'None',description:'Issue a timed bot ban. Durations: 30m, 12h, 7d.'},
 addmod:{category:'Staff & Management',usage:'@player [banwitheld override] or reply',cooldown:'None',description:'Assign a Mod role. Creator-only override can restore a disciplined staff member.'},
 addowner:{category:'Staff & Management',usage:'@player [banwitheld override] or reply',cooldown:'None',description:'Assign an Owner role. Creator-only override can restore a disciplined staff member.'},
 staffspawn:{category:'Staff & Management',usage:'<dragon name>',cooldown:'60s for Officers; Mods and above bypass',description:'Spawn a named wild dragon.'},
 resetcooldown:{category:'Staff & Management',usage:'@player or reply',cooldown:'None',description:'Clear a rider’s command cooldowns. Owner or Creator access required.'},
 reputation:{aliases:['rep','renown'],category:'Rewards & Legacy',cooldown:'None',description:'View the three rider reputation tracks: Hunter, Protector and Rider. Reputation grows from captures, wins, dungeon floors, PvP, tournaments and Bond Treats.'},
 artifacts:{aliases:['artifact','relics'],category:'Rewards & Legacy',usage:'[equip|unequip <name|id>]',cooldown:'None',description:'View ancient artifacts and equip up to three. Artifacts drop from dungeon bosses and Colossi and give small permanent stat bonuses.'},
 bond:{aliases:['bonds'],category:'Dragon Sanctuary',usage:'[<slot 1-6>|skills]',cooldown:'None',description:'View dragon bond titles, personality traits, Bond Skills and Awakening status. Traits unlock at Trusted bond (25).'},
 bondskills:{aliases:['bsk'],category:'Dragon Sanctuary',cooldown:'None',description:'List Bond Skills for your party. A Soulbound dragon (bond 100) can use its Bond Skill once per wild battle with !battlefight bond.'},
 awaken:{aliases:['awk'],category:'Dragon Sanctuary',usage:'<party slot 1-6>',cooldown:'None',description:'Awaken a level 100 dragon with Soulbound bond. Awakening gives +10% attack, defense and speed and raises Bond Skill power.'},
 raid:{aliases:['raids','rd'],category:'The Hunting Grounds',usage:'start <boss>|join|begin|attack <slot|bond>|status|leave|rewards',cooldown:'None',description:'Team up with 1 to 5 riders against a shared raid boss with phases. Rewards follow damage share.'},
 breed:{aliases:['breeding','br'],category:'Dragon Sanctuary',usage:'[<slotA> <slotB>|info <slot>]',cooldown:'5m after breeding',description:'Breed two healthy party dragons at level 20+ with Trusted bond. Eggs inherit genes and a trait, and can carry a rare mutation.'},
 hatch:{aliases:['eggs','hx'],category:'Dragon Sanctuary',usage:'',cooldown:'None',description:'Hatch breeding eggs that are ready. Hatchlings join your party or den.'},
 explore:{aliases:['exploration','expedition','ex'],category:'Realms & Travel',usage:'[status]',cooldown:'2m for Players and Officers; Mods and above bypass',description:'Explore your current region for Berries, items and secrets. Secrets unlock at 25, 50, 75 and 100 progress and raise active dragon bond.'},
 territory:{aliases:['territories','war','tw'],category:'Guilds & Alliances',usage:'[info <region>|challenge <region>]',cooldown:'None',description:'Seasonal guild territory wars. Leaders spend guild treasury Berries to challenge a region; members earn war points from normal activity.'},
 sovereign:{aliases:['sovereigns','trial','trials','sov'],category:'Dragon Sanctuary',usage:'[<slot> <trial>]',cooldown:'None',description:'Endgame trials for awakened level 100 Soulbound dragons. Spend a raid material to win a Sovereign title and +10% ATK, DEF and SPD.'},
 soul:{aliases:['souls','fragments','fragment','so'],category:'Dragon Sanctuary',usage:'[bind <slot> <fragment>|evolve <slot>|info <slot>]',cooldown:'None',description:'Collect Soul Fragments from legendary battles and level-100 milestones. Bind them for hidden traits and abilities, awaken ancient species and unlock a secret evolution.'},
 egghunt:{aliases:['egg','dig'],category:'Phantom Arcade',usage:'[<1-3>]',cooldown:'30m after each hunt',description:'Hide three dragon eggs, then dig one spot for Berries, dragon XP for your active dragon, or an item. One egg is a dud.'},
 guessdragon:{aliases:['guess','identify'],category:'Phantom Arcade',usage:'[<dragon name>]',cooldown:'60s after each riddle',description:'Guess a dragon species from three clues. You get 3 tries and 2 minutes. A fast answer in 10 seconds gives bonus Berries.'},
 dice:{aliases:['roll','diceduel'],category:'Phantom Arcade',usage:'<bet> | accept | cancel',cooldown:'Lobby lasts 2m',description:'Dice duel another rider in the same chat. Open a bet with dice <bet>, then the other rider runs dice accept. Highest roll wins the pot. Ties reroll. The bot takes a 5% cut.'},
 memory:{aliases:['match','flip'],category:'Phantom Arcade',usage:'[<card1> <card2>]',cooldown:'3 games per day',description:'Flip two cards at a time to match three dragon pairs in 5 tries. Paid in 60 Berries for 4 tries or fewer, or 25 Berries in 5 tries.'},
 nest:{aliases:['luckynest','lucky'],category:'Phantom Arcade',usage:'[<1-3>]',cooldown:'Once per day',description:'Open one of three lucky nests each day for Berries, dragon XP for your active dragon, or an item. A 7-day streak doubles the reward.'},
 race:{aliases:['speedquiz','quizrace'],category:'Phantom Arcade',usage:'[<1|2|3>]',cooldown:'Round lasts 2m',description:'Group speed quiz. Start a question with race, then everyone answers with race 1, 2 or 3. The first three correct answers win 30, 20 and 10 Berries.'},
 slottourney:{aliases:['slottournament','spinwar'],category:'Phantom Arcade',usage:'start <entry> | join | begin | status | cancel',cooldown:'Lobby lasts 5m',description:'Group slot tournament for 2 to 6 riders. Each rider gets 5 scored spins at the entry amount; the highest total wins the entry pot.'},
 arcadelb:{aliases:['arcadeleaderboard','arcadeboard'],category:'Phantom Arcade',usage:'',cooldown:'None',description:'Phantom Arcade leaderboard. Top 10 riders by total mini-game wins, then by total Berries won from mini-games. Shows win counts for each game.'},
 corruption:{aliases:['corrupt','corrupted','cor'],category:'Dragon Sanctuary',usage:'[purify|stabilize|embrace <slot>]',cooldown:'None',description:'Manage dragon corruption. Corrupted dragons gain a mutation, ability and changed battle behavior. Purify, stabilize or embrace the power.'},
 fuse:{aliases:['fusion','fs'],category:'Dragon Sanctuary',usage:'[<slotA> <slotB>|recipes]',cooldown:'10m after fusion',description:'Fuse two compatible level 40+ party dragons with Trusted bond into a unique Mythic species. Costs Berries and a Fusion Core. Both parents are preserved.'},
 personality:{aliases:['personalities','nature','natures','per'],category:'Dragon Sanctuary',usage:'[<slot>|help]',cooldown:'None',description:'View each dragon dynamic personality: Fierce, Loyal, Cunning, Guardian, Wild or Ancient. Each one changes gameplay.'},
 nemesis:{aliases:['rival','nemeses','nm'],category:'Dragon Sanctuary',usage:'[hunt|dismiss]',cooldown:'5m after a hunt',description:'Track your Nemesis rival dragon. A wild dragon that defeats you grows stronger and remembers the battle. Hunt it for revenge, Berries and a Soul Fragment.'}
};
Object.assign(META,{
 ai:{aliases:['ask','cocoai','examine','describe','askimage','summarise','summary','translate','brainstorm','factcheck','explain','rewrite'],category:'AI & Knowledge',usage:'<question> | search <question> | status | reset | image',cooldown:'None',description:'Ask COCO with Gemini and Groq fallback; examine attached or replied-to images; summarise text; translate; brainstorm; explain topics; rewrite text; or fact-check claims with Tavily web research.'},
 kick:{category:'Group & Moderation',usage:'@member or reply',cooldown:'None',description:'Remove a member from the group. WhatsApp group admins and COCO staff can issue it; the bot must be a group admin.'},
 add:{category:'Group & Moderation',usage:'@contact or reply; number if not taggable',cooldown:'None',description:'Add a contact to the group. Tag or reply when possible; use a country-code number for contacts who cannot be tagged.' WhatsApp group admins and COCO staff can issue it.'},
 promote:{category:'Group & Moderation',usage:'@member or reply',cooldown:'None',description:'Make a member a group admin.'},
 demote:{category:'Group & Moderation',usage:'@member or reply',cooldown:'None',description:'Remove group admin rights from a member.'},
 mute:{category:'Group & Moderation',usage:'',cooldown:'None',description:'Mute the group: only admins can send messages.'},
 unmute:{category:'Group & Moderation',usage:'',cooldown:'None',description:'Unmute the group: all members can send messages.'},
 antilink:{category:'Group & Moderation',usage:'on | off',cooldown:'None',description:'Delete links posted by non-admin members.'},
 antispam:{category:'Group & Moderation',usage:'on | off',cooldown:'None',description:'Delete rapid repeated messages from non-admin members.'},
 warn:{category:'Group & Moderation',usage:'@member [reason]',cooldown:'None',description:'Warn a member. Three warnings remove the member.'},
 warnings:{category:'Group & Moderation',usage:'@member or reply',cooldown:'None',description:'Show warnings and reasons for a member.'},
 delete:{category:'Group & Moderation',usage:'reply to a message',cooldown:'None',description:'Delete the message you replied to.'},
 tagall:{category:'Group & Moderation',usage:'[message]',cooldown:'None',description:'Mention everyone in the group.'},
 hidetag:{category:'Group & Moderation',usage:'<message>',cooldown:'None',description:'Mention everyone without showing tags.'},
 setname:{category:'Group & Moderation',usage:'<new name>',cooldown:'None',description:'Change the group name.'},
 setdesc:{category:'Group & Moderation',usage:'<description>',cooldown:'None',description:'Change the group description.'},
 setpp:{category:'Group & Moderation',usage:'reply to an image',cooldown:'None',description:'Set the group picture from a replied image.'},
 link:{category:'Group & Moderation',usage:'',cooldown:'None',description:'Get the group invite link.'},
 revoke:{category:'Group & Moderation',usage:'',cooldown:'None',description:'Reset the group invite link.'},
 welcome:{category:'Group & Moderation',usage:'on | off',cooldown:'None',description:'Turn welcome messages on or off.'},
 goodbye:{category:'Group & Moderation',usage:'on | off',cooldown:'None',description:'Turn goodbye messages on or off.'},
 setwelcome:{category:'Group & Moderation',usage:'<text with {user} and {group}>',cooldown:'None',description:'Set the welcome message text.'},
 groupinfo:{category:'Group & Moderation',usage:'',cooldown:'None',description:'Show the group summary, settings and owner.'},
 admins:{category:'Group & Moderation',usage:'',cooldown:'None',description:'List the group admins.'},
 members:{category:'Group & Moderation',usage:'',cooldown:'None',description:'Show the group member count and list.'},
 owner:{category:'Group & Moderation',usage:'',cooldown:'None',description:'Show the group owner.'},
 truth:{category:'Group & Moderation',usage:'',cooldown:'None',description:'Ask a random truth question in the group.'},
 dare:{category:'Group & Moderation',usage:'',cooldown:'None',description:'Ask a random dare challenge in the group.'},
 ship:{category:'Group & Moderation',usage:'@user1 @user2',cooldown:'None',description:'Show a fun love score for two members.'}
});
const normalize=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
function categoryFor(name){for(const [category,names] of Object.entries(CATEGORIES))if(names.includes(name))return category;return 'Other';}
export function helpReply({reply,args,prefix,commands}){
 const query=args.join(' ').trim();
 if(!query)return reply('📘 *COCO HELP*\nUse '+prefix+'h <command> for command details, or '+prefix+'h <category> for a category list.\nExample: '+prefix+'h slot\n'+Object.keys(CATEGORIES).map(x=>'• '+x).join('\n'));
 const key=normalize(query),entry=[...commands.values()].find(c=>normalize(c.name)===key||(c.aliases||[]).some(a=>normalize(a)===key));
 if(entry){
  const meta=META[entry.name]||{};
  const aliases=[...new Set([...(meta.aliases||[]),...(entry.aliases||[]),...(COMMAND_ALIASES[entry.name]||[]),...(SHORTCUTS[entry.name]?[SHORTCUTS[entry.name]]:[])])];
  const usage=meta.usage??(entry.name==='battlefight'?'<slot>':entry.name==='buy'?'<item> [quantity]':entry.name==='ban'?'<player> <reason> <duration>':'');
  const cooldown=meta.cooldown||'No fixed cooldown listed';
  const description=meta.description||entry.description||'No description available.';
  return reply('🎐 *Command:* '+entry.name+'\n🎴 *Aliases:* '+(aliases.join(', ')||'None')+'\n⌨️ *Shortcut:* '+(SHORTCUTS[entry.name]||'None')+'\n🔗 *Category:* '+(meta.category||categoryFor(entry.name))+'\n⏰ *Cooldown:* '+cooldown+'\n🎗 *Usage:* '+prefix+entry.name+(usage?' '+usage:'')+'\n🧧 *Description:* '+description);
 }
 const category=Object.keys(CATEGORIES).find(x=>normalize(x)===key||normalize(x).includes(key)||key.includes(normalize(x)));
 if(category){
  const lines=CATEGORIES[category].map(name=>{const c=commands.get(name);return c?'• '+prefix+name+' | '+(c.description||'No description'):'• '+prefix+name;});
  return reply('📚 *'+category.toUpperCase()+'*\n'+lines.join('\n')+'\n\nUse '+prefix+'h <command> for full details.');
 }
 return reply('No command or menu section found for "'+query+'". Try '+prefix+'menu or '+prefix+'h slot.');
}
