const controllers = new Map<string, AbortController>();
let activeCampaignId: string | null = null;

export function beginCampaign(id: string) {
  if (activeCampaignId) {
    throw new Error("Another send is already running. Wait for it to finish, or cancel it first.");
  }
  const controller = new AbortController();
  controllers.set(id, controller);
  activeCampaignId = id;
  return controller;
}

export function cancelCampaign(id: string) {
  controllers.get(id)?.abort();
}

export function finishCampaign(id: string) {
  controllers.delete(id);
  if (activeCampaignId === id) activeCampaignId = null;
}

export function getActiveCampaignId() {
  return activeCampaignId;
}
