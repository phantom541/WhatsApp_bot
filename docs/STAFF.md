# Dragon Bot staff and permissions

## Required private setup
Set BOT?OWNER?NUMBERS to the creator's international phone number (digits only) in the hosting environment. Restart the bot after changing environment variables. Do not add phone numbers or auth files to public GitHub.

WhatsApp sender phone information is sometimes missing from Baileys LID messages. A role lookup fails closed when no verified phone number can be found.

## Bot roles (not WhatsApp group admins)
- Player: random regions, ordinary game commands.
- Moderator: ?ban NUMBER reason, ?unban NUMBER, ?botmode on|off|status, ?spawndragon [dragon-name], ?grant NUMBER amount, ?grant me amount, ?grantitem NUMBER item quantity, ?staffheal NUMBER, ?inspectrider NUMBER, ?stafflog, and ?travel forest|random.
- Owner: full privileges on every COCO command. Owners bypass the starter lock, cooldowns, pause lock and group lock, and can use all staff, management and creator-style commands. They also have every moderator permission.
- Creator: every owner permission, plus creator-only protections such as the protected creator account and creator revenue.

## Safety rules
Bans block game commands and only apply to registered numbers. Mods cannot ban higher roles; the configured creator is protected. The bot off switch pauses game commands, but staff recovery commands remain accessible. All Berries/item/dragon grants use atomic database writes; moderation and economy actions record an audit log of the latest 200 events.
Each ?grant operation is capped at 1,000,000 Berries, and ?grantitem is capped at 20 items. Creator ?setBerries has a 100,000,000 cap. Grants are in-game currency only.

## Other progression commands
?daily gives role-scaled Berries.
?quests and ?claimquest track the daily hunt, catch and victory goals.
?profile shows player ID (WhatsApp name plus a short phone suffix) and masked phone.

## Extra controls and test instructions
- Staff can use ?spawndragon [dragon-name] to spawn a random dragon or choose a species.
- Bot owners can use ?staffdragon NUMBER species-name, ?resetcooldown NUMBER, and all moderator tools.
- Owners and the Creator can use ?forgedragon NUMBER LEVEL RARITY species-name, ?setdragonlevel NUMBER INDEX LEVEL, ?setBerries NUMBER BALANCE, ?creator, ?announce, ?eval, ?evalgrant, ?evalrevoke, ?cmdban, ?grant-eye, ?stafflog, ?colossus gift, and owner staff management.
- Every command has at least one alias and one shortcut. Use ?help <command> to see them.
- Creator staff reassignment can directly promote moderators to owners or move owners to moderators. The configured creator cannot be removed through chat.
- Bot bans also apply to moderator/owner accounts if imposed by a higher role, and lower ranks cannot overturn those bans.
- Run npm test on the hosting machine to execute the moderation integration suite; this was added to package.json.
