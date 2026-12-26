import type { Page } from "@playwright/test";

/** Octets réellement reçus sur le réseau, hors musique (mesure du navigateur). */
export async function measureWeight(page: Page): Promise<() => number> {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Network.enable");
  const music = new Set<string>();
  let bytes = 0;
  cdp.on("Network.requestWillBeSent", (e) => { if (/\.mp3($|\?)/.test(e.request.url)) music.add(e.requestId); });
  cdp.on("Network.loadingFinished", (e) => { if (!music.has(e.requestId)) bytes += e.encodedDataLength; });
  return () => bytes;
}
