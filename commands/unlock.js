import group from './group.js';
export default {name:'unlock',aliases:['unlockgroup'],description:'Allow members to edit group info',async execute(ctx){
 return group.execute({...ctx,args:['unlock']});
}};
