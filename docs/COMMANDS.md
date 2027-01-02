# Commands

Bot name: **COCO**.

- `!bot` introduces the bot: `Hi my name is coco`.

Default prefix: `!` (fixed; no environment override).

## Aliases, shortcuts and owner privileges

- Every command has at least one alias and one short shortcut. For example `!p` is `!profile`, `!ht` is `!hunt`, `!cc` is `!cococheck`, `!ee` is `!eval`, `!ge` is `!grant-eye` and `!sdl` is `!setdragonlevel`. Use `!help <command>` to see the aliases and shortcut of a command.
- Owners and the Creator have full privileges on every command. They bypass the starter requirement, the bot pause lock and group deactivation. Owner-only, staff-only and creator-style management commands accept the Owner role.

- `!ping` checks connectivity.
- `!menu` shows the command list. Group admin tools are in the `group & moderation` section.
- `!menu` shows the command list. `!help` and `!h` are aliases of `!menu`. Use `!h <command>` for details of one command.
- `!register` creates a profile with 100 starter Berries.
- `!profile` shows player progress.
- `!pay <amount> @player` sends Berries from your pouch to another registered rider. Reply to their message with `!pay <amount>`, or use their number: `!pay <amount> <country-code+number>`. The amount must be a whole number from 1 to 1,000,000,000. Only pouch Berries are used; bank Berries are not touched. You cannot pay yourself, and the command fails if your pouch balance is too low.
- `!rank` generates a visual rider rank card using COCO's 12-rank, 42-phase progression and current rider XP.
- `!classes` lists all seven dragon classes.
- `!classes strike` displays known species in a class.
- `!starthunt` starts selection and lists seven classes with their species.
- `!starthunt --skrill` previews a dragon without claiming it. Multiword names work, e.g. `!starthunt --night-fury`.
- `!starterdrgon --skrill-choose` confirms the previously previewed dragon. For multiword names, use e.g. `!starterdrgon --night-fury-choose`. Starters begin at dragon Level 5.
- `!starter` displays guidance for the new selection process; it cannot claim a dragon.
- `!dragons` lists your collection.
- `!dragon 1` inspects the first dragon.

Only one free starter can be claimed. Starters begin at Level 5 and are marked `isStarter: true`, `tradable: false`, and cannot be traded. Future trading code must use `isDragonTradable` from `lib/dragons.js` and must also protect existing legacy starters. Hunting and battles require a starter dragon. Spawning costs 50,000 Berries from the pouch; the fee is credited to the creator account.

- `!hunt` finds a random wild dragon encounter. Hunting, spawning, healing and resting have no global command cooldown.
- `!battle` attacks the current wild encounter. Wild dragons retaliate; victory grants Berries and XP and can level up your dragon.
- `!flee` leaves your current encounter.
- `!rest` restores HP and move PP for party dragons only. Den dragons are not included.

Combat, capture, item use, PvP, and economy are implemented in code; balance and live gameplay still need testing.

## Combat and capture update
- `!hunt` finds a wild encounter.
- `!catch <dragon-name>` attempts to capture the encountered species. Higher-level dragons are harder to catch; successful catches award victory-equivalent XP and auto-place the dragon in party (six slots) or den.
- `!catch` without a name enters the battle menu.
- `!battle` lists actions; `!battle fight` lists four equipped moves; `!battle item` points to the bag.
- `!battlefight 2` uses move slot two and advances combat.
- `!swap 2` switches to party slot two, ending the turn.
- `!flee` forfeits without XP.
- `!recruit party` or `!recruit den` collects a defeated wild dragon.
- After you defeat a wild dragon, use `!capture <item name>` to catch it. If you do not want to catch it, use `!capture release` (also `!capture free`, `!capture skip`, or `!battle capture release`). This lets the dragon go and clears the wait. Starting a new `!hunt` also releases an ignored dragon.
- `!bag` shows inventory; 
- `!moves 1` shows the first dragon's moves and available replacements.
- `!teach 1-4` teaches the waiting move by replacing that slot. `!teach` can also accept the exact old move name. `!remove --Dragon Breath` forgets the named equipped move. The choice expires after 60 seconds.
- When a dragon levels up, COCO first sends a Dragon Scroll with the new move name, its description and its stats. Different species learn their moves at different levels. Night Fury learns Plasma Blast at level 60 with 250 power and 100 accuracy.
- Dragons use 4 battle move slots. Colossal Beasts use all 6 of their move slots. COCO detects Colossal Beasts by their identity and shows the correct limit in menus and battles.

XP scales with enemy level. Defeat grants a smaller XP award. Each dragon has sixteen possible moves, four equipped at a time, and cannot relearn a discarded move. At levels 10, 20, 30, and so on through 100, COCO offers the next available move. The player has 60 seconds to choose an equipped move to replace with `!remove --Move Name`. Level cap is 100. Each Colossus has exactly six selectable moves with distinct accuracy values. Dragons only use slots 1-4; Colossal Beasts use slots 1-6. Starter dragons remain non-tradable. Combat and capture mechanics require live testing and balancing.

## Capture equipment
- `!mart 3` shows seven capture supplies.
- `!buy strongnet 1` purchases a supply.
- `!hunt` finds an encounter.
- `!prepare strongnet` consumes one Strong Net and adds 22 percentage points to the next catch attempt for that encounter.
- `!catch skrill` attempts to catch the encountered Skrill; the prepared bonus is used once even on failure.
- Capture bonuses: Basic Net +10, Strong Net +22, Master Net +40, Bait +8, Rare Bait +15, Sleep Dust +18, Calming Herb +12. Chance caps at 95%.
- Only one prepared supply can be active per encounter. Catching without supplies still works. These supplies currently affect capture probability, not wild spawn rarity.

## Hunting regions and rarity
- `!regions` lists seven hunting regions.
- `!travel forest` selects a region outside encounters.
- `!hunt` finds wild dragons with level ranges determined by the selected region.
- Rarities: Common, Uncommon, Rare, Epic, Legendary. Higher rarities have stronger wild stats and lower capture odds.
- Buying Rare Bait and holding it in inventory consumes one on the next hunt, improving the odds of a rarer encounter.
- `!prepare strongnet` still improves catch chance.

## Region permissions, complete Mart and Shop, and collection
- Normal players receive a fresh random region on every !hunt and !spawn.
- In a WhatsApp group, admins and superadmins can override their own region via !travel forest; !travel random removes the override.
- Bot owners can use !travel anywhere when their international numbers are set in the BOT_OWNER_NUMBERS environment variable (comma separated, no plus signs).
- !mart 1 through !mart 7 show 49 items; !shop shows 4 charms; !buy <id> [quantity] purchases them.
- !use <id> [dragon collection index] heals, revives, applies temporary battle tonics, or uses training materials and certain rare treasures.
- !prepare <capture id> uses a capture modifier against the active wild dragon.
- Rare Bait in the bag automatically improves the next !hunt rarity roll and is consumed. It can alternatively be prepared as a capture modifier.
- !evolve <collection index> <stone id> consumes a compatible stone and permanently ascends a dragon at levels 10, 30 and 60; max stage 3.
- Charms are permanent rider upgrades. Buying a charm applies it automatically to whatever dragon or Colossal Beast is in party position 1. Each charm gives +30% to its stat (attack, defense, speed or battle XP). The boost moves to the next creature placed in party position 1. A rider can buy another charm at any time and the bonus stacks. `!equipcharm <charm id>` only activates old charms left in a bag.
- !party, !den and !transfer <collection index> party|den manage the six-slot party.
- !regions shows the seven random hunting locations.
- !spawn creates an extra personal wild encounter, with a separate five-minute cooldown.
- Moves remain permanently replaceable only through the established level milestones, not through training items.


## Sea Eye beast blessing
- When a rider earns a Sea Eye and owns its linked Colossal Beast, that beast gets a permanent +30% bonus to Max HP, Attack, Defense and Speed, and gains the Eye's element. COCO sends a Sea Eye Blessing message with the old and new stats.
- Each Eye boosts its linked beast only once.

## Dragon spawn fee
- `!spawndragon` (also `!spawn`) costs 50,000 Berries per spawn. Staff may choose a species with `!spawndragon <dragon-name>`; non-staff arguments are ignored and a random dragon is spawned.
- The fee is deducted from the spawning player's pouch balance only, then credited to the primary creator's registered account. If the creator has not registered yet, the amount is held as pending creator revenue and credited on registration.
- The bank is never accessed. If the pouch has less than 50,000 Berries, spawning is rejected and no Berries are deducted.
- Every Mart item costs at least 10,000 Berries. Charms start at 3,000,000 Berries; Power, Guard and Swift Charms cost 3,000,000 and Wisdom Charm costs 3,750,000. All `!buy` payments are credited to the creator account.

## Dragon Bond, Reputation and Artifacts

- **Dragon Bond:** every dragon has a bond score from 0 to 100. Bond grows from battles won together: +2 for a wild win, +1 per dungeon floor, +3 for a dungeon boss and +3 for a PvP win. Bond Treat still adds +10. Bond tiers are Wary (0), Trusted (25, +5%), Loyal (50, +10%), Bonded (75, +15%) and Soulbound (100, +20%). The tier bonus applies to attack, defense and speed of that dragon in battle. It stacks with charms. `!dragon <name|number>` shows the bond line.
- **Rider Reputation:** three tracks. Hunter grows from captures (+3), dungeon floors (+1), dungeon bosses (+3) and Colossi (+4). Protector grows from wins with half HP or more (+1) and from using a Bond Treat (+1). Rider grows from wild wins (+1), dungeon floors (+1), dungeon bosses (+2), Colossi (+3), PvP wins (+2) and tournament wins (+5). Each track has ranks: Novice (0), Skilled (25), Expert (75), Master (150), Legend (300). `!reputation` (also `!rep`) shows all three tracks. `!profile` shows a compact summary.
- **Ancient Artifacts:** six artifacts give small permanent bonuses to attack, defense or speed for all your dragons. A rider can equip up to three. Artifacts drop from dungeon floor-15 bosses (35% chance) and Colossi (50% chance). Each artifact can be owned only once, and a new artifact auto-equips when a free slot exists. `!artifacts` lists all artifacts and the active bonus. `!artifacts equip <name|id>` and `!artifacts unequip <name|id>` manage your slots. `!profile` shows the equipped count.

## Dragon Raids, Guild Progression and Bond Awakening

- **Dragon Raids:** up to 5 riders in one WhatsApp group share one boss HP pool. `!raid start <boss>` opens a lobby, `!raid join` joins it (3-minute lobby), `!raid begin` starts the fight (leader only), `!raid attack <1-4|bond>` attacks on your turn, `!raid status` shows HP, phase, turn and damage, `!raid leave` leaves a lobby, and `!raid rewards` shows drops and your record. Bosses: The Ashen Titan, The Hollow King, The Storm Devourer, The Abyssal Serpent and The World Eater. Each boss has 2 or 3 phases; new phases hit harder. The boss strikes back after each attack. A raid fails if nobody acts for 2 minutes. Rewards follow damage share: Berries, a rare material (top damage always gets one, other riders have a 40% chance), Reputation (Hunter +4, Rider +3), Bond +3 for the active dragon, Rider XP and +50 Guild XP for the guild.
- **Guild progression:** guild XP grows from members' activity: wild win +5, capture +5, dungeon floor +3, dungeon boss +15, PvP win +15, raid win +50, tournament win +30. Guild levels are 1 to 10 (thresholds 0, 200, 500, 1000, 2000, 3500, 5500, 8000, 11000, 15000 XP). Each level above 1 gives +3% Berries from wild and PvP wins, up to +27%. `!guild donate <amount>` moves Berries from your pouch into the guild treasury. `!guild upgrade` lets the leader spend 1000 treasury Berries for +100 Guild XP. Each week the guild gets one shared mission (for example win 60 wild battles together). Completing it adds 1000 Berries to the treasury. `!guild mission` shows progress, and `!guild info` shows level, treasury, perk, mission and roster.
- **Bond traits:** every dragon has one bond personality: Fierce (+3% attack), Stoic (+3% defense), Swift (+3% speed) or Keen (+2% attack and speed). The trait is picked from the dragon's species and ID and unlocks at Trusted bond (25). `!bond` lists party bonds and traits, `!bond <slot>` shows one dragon, and `!bondskills` lists Bond Skills.
- **Bond Skill:** at Soulbound (bond 100) a dragon unlocks a Bond Skill (200 power, 100% accuracy). Use it once per wild battle with `!battlefight bond` (no PP cost) or once per raid with `!raid attack bond`. Bond Skills are not available in PvP.
- **Awakening:** `!awaken <party slot>` awakens a level 100 dragon with Soulbound bond. The form depends on its trait: Inferno Sovereign, Iron Sovereign, Storm Sovereign or Astral Sovereign. Awakening gives a permanent +10% attack, defense and speed, and raises the Bond Skill to 260 power.

## Dragon Genetics, Exploration, Territory Wars and Sovereigns

- **Breeding:** `!breed` shows party readiness and eggs. `!breed <slotA> <slotB>` breeds two healthy party dragons that are level 20 or higher and have Trusted bond (25). Breeding costs 3,000 Berries and has a 5-minute cooldown. You can hold up to 3 eggs. An egg hatches after 2 minutes with `!hatch`. Children inherit genes from either parent and one parent bond trait. The genome has attack, defense and speed genes from -5 to +5; genes guide inheritance and do not change stats by themselves. `!breed info <slot>` shows one dragon genome, parent species and mutation.
- **Mutations:** each egg has a 12% chance to carry one mutation: Emberblood (+6% attack), Ironhide (+6% defense), Stormwing (+6% speed), Prismscale (+3% attack, defense and speed) or Twinheart (+4% attack and speed). A mutation gives a small permanent stat bonus and shows on `!dragon`.
- **Exploration:** `!explore` explores your current region (`!travel` sets it). You gain 6 to 11 progress points, Berries or a common item. Each region has four secrets at 25, 50, 75 and 100 progress. Each new secret gives Berries, an item and +1 bond for your active dragon. Exploration has a 2-minute cooldown. `!explore status` shows progress and secret counts for all seven regions.
- **Territory Wars:** `!territory` lists the seven regions, owners and active wars. `!territory info <region>` shows one region. A guild leader starts a war with `!territory challenge <region>`, which costs 500 Berries from the guild treasury. A guild can fight in one war at a time. While the war runs, guild members earn war points from normal activity: wild win +1, capture +1, dungeon floor +1, dungeon boss +3, PvP win +2, raid win +5, tournament win +3 and Sovereign trial win +5. The attacker captures the region at 200 points, or when the 7-day war ends with more points than the defender. Each owned region gives the guild +2% Berries from wild and PvP wins.
## Hidden Systems: Soul, Corruption, Fusion, Personalities and Nemesis

- **Dynamic Dragon Personalities:** every dragon has one deterministic personality from its species and ID. Fierce gives +6% attack. Loyal gives +50% bond gain from Trusted (25) upward. Cunning gives +7 move accuracy. Guardian gives +6% defense. Wild gives a 12% chance each attack for a +30% damage surge. Ancient gives +25 percentage points to rare drops. `!personality` lists party personalities, `!personality <slot>` shows one and `!personality help` lists all effects. Two dragons of the same species can have different personalities.
- **Dragon Soul Inheritance:** Soul Fragments drop from Colossus and Alpha victories, dungeon boss victories, level-100 dragon milestones and when a dragon faints to a boss. There are seven class fragments plus species-exclusive fragments for Night Fury, Red Fury and Alpha Dragon. `!soul` shows your fragments, codex and party souls. `!soul bind <slot> <fragment>` consumes one fragment and grants its hidden trait (+stat bonuses) and unique ability (+12% damage on moves of the ability type). Binding three fragments awakens the dragon's Ancient form (+8% ATK/DEF/SPD). Collect all seven class fragments in the codex, then bind three fragments to a dragon and use `!soul evolve <slot>` to unlock the secret Soulforged evolution (+12% ATK/DEF/SPD). Species-exclusive fragments only work on their species. Class fragments can be bound to any dragon; their drop depends on the defeated dragon's class.
- **Dragon Corruption:** exploring Volcanic Ridge, Ancient Ruins and Tidal Depths adds corruption exposure to the active dragon. Boss and Alpha battles also expose the active dragon. At 50/100 exposure a dragon becomes Corrupted: it gains a corruption mutation (Voidscale, Ashwing, Gloomhide or Riftheart), a unique ability and changed battle behavior (+attack, lower defense, a chance of backlash that costs 5% HP when attacking). `!corrupt` shows party status and materials. `!corrupt purify <slot>` spends 1 Purifying Dew to cleanse corruption and keep +5% defense. `!corrupt stabilize <slot>` spends 1 Void Crystal to keep the mutation and gain +8% ATK/DEF/SPD with no backlash. `!corrupt embrace <slot>` accepts max power (+20% attack, +8% speed, -10% defense, 10% backlash). Purifying Dew can be found while exploring corrupted regions; Void Crystals drop from corrupted dragons in battle.
- **Dragon Fusion:** `!fuse` shows recipes and eligibility. `!fuse <slotA> <slotB>` fuses two healthy level 40+ party dragons with Trusted bond (25). It costs 5,000 Berries, 1 Fusion Core and has a 10-minute cooldown. Both original dragons are preserved. Each recipe creates a unique Mythic species with its own ability: Ember + Storm = Stormfire Dragon, Frost + Shadow = Nightfrost Dragon, Stone + Metal = Ironclad Dragon, Ember + Tide = Steamscale Dragon, Bloom + Shadow = Thornshade Dragon, Ember + Frost = Glacierflame Dragon, Shadow + Tide = Voidtide Dragon. Fusion Cores drop from Colossi and dungeon bosses. Fused species appear in `!dragon` and bestiary search.
- **Nemesis System:** a wild dragon that defeats your whole party becomes your Nemesis with a random trait (Vengeful, Ironclad, Swift, Relentless, Venomous or Ancient). It grows stronger each time it wins (level +1, +12% HP, +10% attack and a new trait every other win). A defeated wild dragon can also survive and return as your Nemesis. `!nemesis` shows your rival, `!nemesis hunt` starts a Nemesis encounter (5-minute cooldown; begin the fight with `!catch`), and `!nemesis dismiss` lets the rival go. Defeating your Nemesis gives Berries and a Soul Fragment; after two defeats or a failed escape roll the rivalry ends. Every Nemesis victory also awards a Soul Fragment.

## Mini-games (Phantom Arcade rewards)
- **Egg Hunt:** `!egghunt` hides three eggs in the current hunt. `!egghunt <1-3>` digs one spot. One egg is a dud. Other spots give 10-40 Berries, 15-40 dragon XP for your active dragon, or a common item. Cooldown: 30 minutes. Aliases: `egg`, `dig`. Shortcut: `eh`.
- **Guess the Dragon:** `!guessdragon` shows three clues about a dragon species. `!guessdragon <name>` answers. You get 3 tries and 2 minutes. A correct answer pays 20 Berries, plus 10 Berries more if you answer within 10 seconds. Cooldown: 60 seconds after each riddle. Aliases: `guess`, `identify`. Shortcut: `gg`.
- **Dice Duel:** `!dice <100-20000>` opens a duel in the current chat. Another rider runs `!dice accept`. Both roll two dice and the higher total wins. Ties reroll. The winner gets the pot minus a 5% cut. The challenger can run `!dice cancel`. The invite lasts 2 minutes. Aliases: `roll`, `diceduel`. Shortcut: `dc`.
- **Memory Match:** `!memory` starts a game with 6 hidden cards (3 pairs). `!memory <card1> <card2>` flips two cards. You get 5 tries. Paid in 60 Berries if you finish in 4 tries or fewer, or 25 Berries in 5 tries. Limit: 3 games per day. Aliases: `match`, `flip`. Shortcut: `mm`.
- **Lucky Nest:** `!nest` shows three nests. `!nest <1-3>` opens one nest per day. Rewards are 10-30 Berries, 20-50 dragon XP for your active dragon, or a common item. A 7-day streak doubles the reward. Aliases: `luckynest`, `lucky`. Shortcut: `ns`.
- **Speed Quiz Race:** In a WhatsApp group, `!race` starts a question. Players answer with `!race 1`, `2` or `3`. The first three correct answers win 30, 20 and 10 Berries. A wrong answer locks you out of that round. The round lasts 2 minutes. Aliases: `speedquiz`, `quizrace`. Shortcut: `ra`.
- **Slot Tournament:** In a WhatsApp group, `!slottourney start <100-5000>` opens a lobby for 5 minutes. Riders join with `!slottourney join`. The host or staff runs `!slottourney begin`. Each rider with enough Berries pays the entry and gets 5 scored spins. The highest total wins the entry pot. Up to 6 riders. `!slottourney status` and `!slottourney cancel` also work. Aliases: `slottournament`, `spinwar`. Shortcut: `stn`.
- **Arcade Leaderboard:** `!arcadelb` shows the top 10 riders ranked by total mini-game wins, then by total Berries won from mini-games. It also shows win counts for each game. Each mini-game saves your win count per game in your player profile. Aliases: `arcadeleaderboard`, `arcadeboard`. Shortcut: `alb`.

## Media commands

- **Sticker:** reply to an image with `!sticker` (or send an image with the caption `!sticker`). COCO downloads the image and sends back a square 512x512 WebP sticker. Max image size: 16 MB. Aliases: `stick`, `makesticker`. Shortcut: `stk`. Cooldown: 10 seconds.
- **Download video:** `!dl <link>` checks the link, downloads the video and sends it to the chat. Works with TikTok, Instagram, YouTube, X and Facebook links. If the file is too large for 720p, COCO retries at 360p. Max size: 64 MB; larger videos get an error message. Aliases: `video`, `download`. Shortcut: `vd`. Cooldown: 30 seconds.
- **Play music:** `!play <song name>` searches YouTube for the best match, downloads the audio and sends it as an mp3 with the title and thumbnail. Links also work. Max size: 16 MB. Aliases: `song`, `music`. Shortcut: `ply`. Cooldown: 30 seconds.
- All three use commands have a cooldown for Players and Officers. Mods and above bypass it. A failed download sends an error message. They need `yt-dlp` and `ffmpeg` on the bot host.

## Dragon Sovereigns (continued)

- **Dragon Sovereigns:** `!sovereign` lists five trials: Trial of Ash (`ashen`, 1 Volcanic Ore), Trial of Tides (`tidal`, 1 Ocean Heart), Trial of Storms (`storm`, 1 Sky Shard), Trial of Shadows (`shadow`, 1 Fury Crystal) and Trial of the World (`world`, 1 Ancient Scale). `!sovereign <slot> <trial>` needs an awakened level 100 dragon with Soulbound bond. The trial is a solo battle of up to 12 rounds. On victory the material is consumed, the dragon gains a Sovereign title and +10% attack, defense and speed, and the rider gets 5,000 Berries, 500 Rider XP, Hunter +5, Rider +5 and +60 Guild XP. On defeat the material is lost and the dragon drops to 1 HP.
