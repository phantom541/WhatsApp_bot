import group from './group.js';
export default {name:'open',aliases:['opengroup','openchat'],description:'Allow all members to send messages',async execute(ctx){
 return group.execute({...ctx,args:['open']});
}};
