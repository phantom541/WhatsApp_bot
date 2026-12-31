import group from './group.js';
export default {name:'close',aliases:['closegroup'],description:'Only admins can send messages',async execute(ctx){
 return group.execute({...ctx,args:['close']});
}};
