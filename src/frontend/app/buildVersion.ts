// The build a page is of, as Anomalías says it (RF-AN-05): its entry file's hash, «…/assets/index-Ab12Cd34.js» →
// «Ab12Cd34».
export const buildVersion = /-([\w-]{8})\.js$/.exec(import.meta.url)?.[1] ?? "dev";
