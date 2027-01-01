import {readFile} from 'node:fs/promises';
import {join} from 'node:path';

const FILES=Object.freeze({
 astravolt:'file_00000000d68c9211a9873660c1c5525b.png',
 infernox:'file_00000000de949211916ae2dce451fc6f.png',
 worldshatter:'file_000000000d2c921180469e128a2c7b60.png',
 eidolune:'file_0000000066189211b64f56d7600102f4.png',
 abyssara:'file_000000004ae49211857a83d7cbee6a97.png',
 voidreaver:'file_00000000ba989211a63789ac8d0f8791.png',
 omniscale:'file_0000000042349211b1369fd75f37d4ef.png',
 primordrax:'file_000000003c649211810856e54e217ede.png',
 aetherion:'file_000000002d909211a9fffedf92212647.png',
 nyxaroth:'file_00000000acb89211abbe611e573bd5aa.png'
});

const slugify=value=>String(value||'').toLowerCase().replace(/[^a-z0-9]/g,'');

export async function sendMythicalArtwork(sock,jid,species,caption,message){
 const slug=slugify(species);
 const filename=FILES[slug];
 if(!filename)return false;
 let image;
 try{
  image=await readFile(join(process.cwd(),'assets','mythicals',slug,filename));
 }catch(error){
  if(error?.code==='ENOENT')return false;
  throw error;
 }
 await sock.sendMessage(jid,{image,caption},{quoted:message});
 return true;
}
