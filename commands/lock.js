import group from './group.js';
export default {name:'lock',aliases:['lockgroup'],description:'Only admins can edit group info',async execute(ctx){
 return group.execute({...ctx,args:['lock']});
}};
