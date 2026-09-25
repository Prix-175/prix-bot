/* Day20 release switch. One source is bundled into bot, API and website.
   No environment override: old billing/test flags cannot accidentally enable checkout.
   Saved plans and subscriptions are not changed. */
export const FREE_ACCESS_MODE = true;
// Capacity limits protect the service; these are the same for every server, never paid gates.
export const FREE_SERVICE_LIMITS = Object.freeze({
 blockedWords:10000, ticketPanels:250, ticketQuestions:25, rolePanels:250, logRetentionDays:365
});
export function commercialPathPaused(path){
 const p=path.split('?')[0].replace(/\/$/,'');
 return FREE_ACCESS_MODE && (/^\/v1\/(?:account\/subscription|owner\/(?:subscriptions|checkout-sandbox|test-tier))(?:\/|$)/.test(p) || /^\/v1\/guilds\/[^/]+\/billing(?:\/|$)/.test(p));
}
