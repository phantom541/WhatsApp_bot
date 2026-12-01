# Commands

Bot name: **COCO**.

- `/Bot` introduces the bot: `Hi my name is coco`.
- `_bot` is also accepted when using the default command prefix.

Default prefix: `_` (change using `BOT_PREFIX`).

- `_ping` checks connectivity.
- `_menu` shows commands.
- `_register` creates a profile with 100 starter coins.
- `_profile` shows player progress.
- `_classes` lists all seven dragon classes.
- `_classes strike` displays known species in a class.
- `_starthunt` starts selection and lists seven classes with their species.
- `_starthunt --skrill` previews a dragon without claiming it. Multiword names work, e.g. `_starthunt --night-fury`.
- `_starterdrgon --skrill-choose` confirms the previously previewed dragon. For multiword names, use e.g. `_starterdrgon --night-fury-choose`.
- `_starter` displays guidance for the new selection process; it cannot claim a dragon.
- `_dragons` lists your collection.
- `_dragon 1` inspects the first dragon.

Only one free starter can be claimed. Starters are marked `isStarter: true`, `tradable: false`, and cannot be traded. Future trading code must use `isDragonTradable` from `lib/dragons.js` and must also protect existing legacy starters. Hunting and battles require a starter dragon. Spawning is not implemented yet.

- `_hunt` finds a random wild dragon encounter (60-second hunt cooldown).
- `_battle` attacks the current wild encounter. Wild dragons retaliate; victory grants coins and XP and can level up your dragon.
- `_flee` leaves your current encounter.
- `_rest` restores dragon HP outside combat (5-minute rest cooldown).

This is an initial combat prototype; capture, items, PvP, and balancing remain future work.

## Combat and capture update
- `_hunt` finds a wild encounter.
- `_catch <dragon-name>` attempts to capture the encountered species. Higher-level dragons are harder to catch; successful catches award victory-equivalent XP and auto-place the dragon in party (six slots) or den.
- `_catch` without a name enters the battle menu.
- `_battle` lists actions; `_battle fight` lists four equipped moves; `_battle item` points to the bag.
- `_battlefight 2` uses move slot two and advances combat.
- `_swap 2` switches to party slot two, ending the turn.
- `_flee` forfeits without XP.
- `_recruit party` or `_recruit den` collects a defeated wild dragon.
- `_bag` shows inventory; item use is not implemented yet.
- `_moves 1` shows the first dragon's moves and available replacements.
- `_replacemove 1 2 Dragon Breath` replaces the second move permanently using a credit earned every ten levels, including level 100.

XP scales with enemy level. Defeat grants a smaller XP award. Each dragon has sixteen possible moves, four equipped at a time, and cannot relearn a discarded move. Level cap is 100. Starter dragons remain non-tradable. Combat and capture mechanics require live testing and balancing.

## Capture equipment
- `_mart 3` shows seven capture supplies.
- `_buy strongnet 1` purchases a supply.
- `_hunt` finds an encounter.
- `_prepare strongnet` consumes one Strong Net and adds 22 percentage points to the next catch attempt for that encounter.
- `_catch skrill` attempts to catch the encountered Skrill; the prepared bonus is used once even on failure.
- Capture bonuses: Basic Net +10, Strong Net +22, Master Net +40, Bait +8, Rare Bait +15, Sleep Dust +18, Calming Herb +12. Chance caps at 95%.
- Only one prepared supply can be active per encounter. Catching without supplies still works. These supplies currently affect capture probability, not wild spawn rarity.

## Hunting regions and rarity
- `_regions` lists seven hunting regions.
- `_travel forest` selects a region outside encounters.
- `_hunt` finds wild dragons with level ranges determined by the selected region.
- Rarities: Common, Uncommon, Rare, Epic, Legendary. Higher rarities have stronger wild stats and lower capture odds.
- Buying Rare Bait and holding it in inventory consumes one on the next hunt, improving the odds of a rarer encounter.
- `_prepare strongnet` still improves catch chance.

## Region permissions, complete Mart and Shop, and collection
- Normal players receive a fresh random region on every _hunt and _spawn.
- In a WhatsApp group, admins and superadmins can override their own region via _travel forest; _travel random removes the override.
- Bot owners can use _travel anywhere when their international numbers are set in the BOT_OWNER_NUMBERS environment variable (comma separated, no plus signs).
- _mart 1 through _mart 7 show 49 items; _shop shows 4 charms; _buy <id> [quantity] purchases them.
- _use <id> [dragon collection index] heals, revives, applies temporary battle tonics, or uses training materials and certain rare treasures.
- _prepare <capture id> uses a capture modifier against the active wild dragon.
- Rare Bait in the bag automatically improves the next _hunt rarity roll and is consumed. It can alternatively be prepared as a capture modifier.
- _evolve <collection index> <stone id> consumes a compatible stone and permanently ascends a dragon at levels 10, 30 and 60; max stage 3.
- _equipcharm <collection index> <charm id> equips purchased Power, Guard, Swift or Wisdom charms. _equipcharm 1 none removes one. You need one owned copy per simultaneously equipped dragon.
- _party, _den and _transfer <collection index> party|den manage the six-slot party.
- _regions shows the seven random hunting locations.
- _spawn creates an extra personal wild encounter, with a separate five-minute cooldown.
- Moves remain permanently replaceable only through the established level milestones, not through training items.


## Dragon spawn fee
- `_spawn` and named staff spawns (`_staffspawn` / `_spawn <dragon-name>`) cost 10,000 coins per spawn.
- The fee is deducted from the spawning player's pouch (`coins`) only. The bank is never accessed.
- If the pouch has less than 10,000 coins, spawning is rejected and no coins are deducted.

## Global guild system
Guilds are shared across COCO, not tied to a single WhatsApp group. Each rider can belong to one guild. Only Mods, Owners and the Creator can create guilds.
- `_guild create <name>` creates a guild. The creator becomes Leader.
- `_guild list` and `_guild info [name]` browse guilds and rosters.
- `_guild join <name>` joins an open guild or accepts an invitation.
- Reply to or mention a player with `_guild invite` to invite them.
- `_guild open` / `_guild private` controls recruitment.
- `_guild promote`, `_guild demote`, `_guild kick`, and `_guild transfer` manage ranks and membership. Use these while replying to or mentioning the target.
- `_guild deposit <amount>` adds pouch coins to the shared guild bank. `_guild withdraw <amount>` is restricted to Leaders and Co-Leaders.
- `_guild upgrade` spends guild-bank coins to increase guild level and member capacity.
- `_guild missions` displays daily guild objectives. `_guild claim` awards 5,000 guild-bank coins and 500 Guild XP after 10 hunts, 5 captures and 3 PvP victories.
- `_guild war challenge <name>`, `_guild war accept`, `_guild war reject`, `_guild war status`, and `_guild war end` manage guild wars. PvP wins between members of the two guilds count toward the war score.
- `_guild leaderboard` ranks guilds by war wins and Guild XP.

Guild creation is currently free. Guild levels increase member capacity, up to 50 members at level 9 and above. Guild Bank funds are separate from members' personal wealth. Guild info displays combined member wealth as a separate total; it does not add that amount to the Guild Bank. Guild upgrades cost 1,000 coins multiplied by the current guild level.
