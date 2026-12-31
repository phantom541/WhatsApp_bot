const TRUTHS=['What is your most embarrassing memory?','Who in this group would you trust with a secret?','What is a habit you want to break?','What is the last lie you told?','Who is your favorite person in this group and why?','What is the most childish thing you still do?','What is the worst gift you ever received?','Have you ever pretended to like a gift?'];
const pick=list=>list[Math.floor(Math.random()*list.length)];
export default {name:'truth',aliases:['truthquestion','sayoutruth'],description:'Ask a random truth question in the group',async execute({reply}){
 return reply('💬 *TRUTH*\n'+pick(TRUTHS));
}};
