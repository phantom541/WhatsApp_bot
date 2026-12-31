import {readFile} from 'node:fs/promises';

const RAID_BOSS_IMAGES=Object.freeze({
  ashentitan:'../assets/raid-bosses/ashen-titan/IMG-20261231-WA1654.jpg',
  hollowking:'../assets/raid-bosses/hollow-king/IMG-20261231-WA1667.jpg',
  stormdevourer:'../assets/raid-bosses/storm-devourer/IMG-20261231-WA1678.jpg',
  abyssalserpent:'../assets/raid-bosses/abyssal-serpent/IMG-20261231-WA1687.jpg',
  worldeater:'../assets/raid-bosses/world-eater/IMG-20261231-WA1696.jpg'
});

export async function sendRaidBossImage(sock,message,bossId,caption,reply,mentions=[]){
  const path=RAID_BOSS_IMAGES[String(bossId||'').toLowerCase()];
  if(!path||!sock?.sendMessage)return reply(caption,mentions);
  try{
    const image=await readFile(new URL(path,import.meta.url));
    return await sock.sendMessage(message.key.remoteJid,{image,caption,mentions},{quoted:message});
  }catch(error){
    console.error('Raid boss image unavailable for '+bossId+':',error?.message||error);
    return reply(caption,mentions);
  }
}
