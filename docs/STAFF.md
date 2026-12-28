# Dragon Bot staff and permissions

## Required private setup
Set BOT?OWNER?NUMBERS to the creator's international phone number (digits only) in the hosting environment. Restart the bot after changing environment variables. Do not add phone numbers or auth files to public GitHub.

WhatsApp sender phone information is sometimes missing from Baileys LID messages. A role lookup fails closed when no verified phone number can be found.

## Bot roles (not WhatsApp group admins)
- Player: random regions, ordinary game commands.
- Moderator: ?ban NUMBER reason, ?unban NUMBER, ?botmode on|off|status, ?spawndragon [dragon-name], ?grant NUMBER amount, ?grant me amount, ?grantitem NUMBER item quantity, ?staffheal NUMBER, ?inspectrider NUMBER, ?stafflog, and ?travel forest|random.
- Owner: every moderator permission, plus ?staff add mod NUMBER, ?staff remove mod NUMBER, ?staffdragon NUMBER dragon-name, ?resetcooldown NUMBER.
- Creator: every owner permission, plus ?staff add owner NUMBER, ?staff remove owner NUMBER, and ?setcoins NUMBER amount.

## Safety rules
Bans block game commands and only apply to registered numbers. Mods cannot ban higher roles; the configured creator is protected. The bot off switch pauses game commands, but staff recovery commands remain accessible. All coin/item/dragon grants use atomic database writes; moderation and economy actions record an audit log of the latest 200 events.
Each ?grant operation is capped at 1,000,000 coins, and ?grantitem is capped at 20 items. Creator ?setcoins has a 100,000,000 cap. Grants are in-game currency only.

## Other progression commands
?daily gives role-scaled coins.
?quests and ?claimquest track the daily hunt, catch and victory goals.
?profile shows player ID (WhatsApp name plus a short phone suffix) and masked phone.

## Extra controls and test instructions
- Staff can use ?spawndragon [dragon-name] to spawn a random dragon or choose a species.
- Bot owners can use ?staffdragon NUMBER species-name, ?resetcooldown NUMBER, and all moderator tools.
- The creator can use ?forgedragon NUMBER LEVEL RARITY species-name, ?setdragonlevel NUMBER INDEX LEVEL, and ?setcoins NUMBER BALANCE.
- Creator staff reassignment can directly promote moderators to owners or move owners to moderators. The configured creator cannot be removed through chat.
- Bot bans also apply to moderator/owner accounts if imposed by a higher role, and lower ranks cannot overturn those bans.
- Run npm test on the hosting machine to execute the moderation integration suite; this was added to package.json.
