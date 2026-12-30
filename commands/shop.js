import {CHARMS} from '../lib/catalog.js';
export default {name:'shop',requiresStarter:true,description:'View four performance charms',async execute({reply,prefix}){
 return reply('✨ *Dragon Charm Shop | Page 1/1*\n\n'+Object.values(CHARMS).map((x,i)=>(i+1)+'. *'+x.name+'* ('+x.id+') - '+x.price.toLocaleString('en-US')+' Berries\n'+x.description).join('\n\n')+'\n\n🛒 Buy: '+prefix+'buy powercharm 1\n✅ Bought charms apply automatically to party position 1 (dragon or Colossal Beast).\n💎 You can buy another charm any time.');
}};