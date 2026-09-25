/* Build a free runtime view without writing over the owner's stored catalog. */
import {FREE_ACCESS_MODE,FREE_SERVICE_LIMITS} from './access-mode.js';
import {COMMAND_CATALOG} from './command-catalog.js';
export function runtimeCatalog(catalog){
 if(!FREE_ACCESS_MODE)return catalog;
 return {...catalog,freeAccess:true,billingEnabled:false,promos:[],tiers:[{
  id:'free',code:'FREE',name:'Prix Free',description:'All available commands and advanced customization are free during the current release.',
  color:'#9671ff',priority:0,active:true,seasonal:false,startsAt:null,endsAt:null,prices:[],
  limits:{...FREE_SERVICE_LIMITS},commandIds:COMMAND_CATALOG.map(c=>c.id),commandPolicies:{}
 }]};
}
