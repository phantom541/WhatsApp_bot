const DARES=['Send the last photo in your gallery.','Do 10 push-ups now.','Speak in a funny voice for the next 5 messages.','Send a voice note singing your favorite song.','Tell the group your funniest joke.','Type your next 5 messages in capital letters.','Show the last search you made on your phone.','Send a selfie with a funny face.'];
const pick=list=>list[Math.floor(Math.random()*list.length)];
export default {name:'dare',aliases:['darequestion','saysodare'],description:'Ask a random dare challenge in the group',async execute({reply}){
 return reply('🔥 *DARE*\n'+pick(DARES));
}};
