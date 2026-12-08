export const tuning = {
  walk: 2.45, run: 4.05, sprint: 5.65, crouch: 1.58,
  vision: { primary: 85, peripheral: 140, outdoor: 20, indoor: 13, closeGain: 18, gain: 11, peripheralGain: 0.35, grace: 1.2, decay: 8 },
  hearing: { walk: 2.5, run: 8, sprint: 13, crouch: 0.65, distraction: 10 },
  pulse: { interval: 45, capacity: 3, dormancy: 90 },
  commons: { range:2.1, cred:10, breakHeat:8, lunchHeat:14, awarenessLimit:22 },
  locomotion: { start:13, stop:23, turn:10, cameraLead:.24 },
  jump:{ impulse:5.5, gravity:12.8, buffer:.115, body:1.72, landing:.17, hardSpeed:6.1, hardTravel:4.85, takeoffRadius:5, softRadius:6, hardRadius:10 },
  techFest: { offerUntil:810, latestDelivery:950, minimumSeconds:{ volunteer:150, fast:110, social:120 } },
  idleAfter: 24, baseScore: 2, confrontationHeat: 35, lostWindowFraction: 0.25
};

export const items = [
  { id: "chai", name: "Chai Rush", cost: 20, seconds: 20, detail: "Move 15% faster. A sprint carries farther." },
  { id: "proxy", name: "Proxy Ping", cost: 30, seconds: 12, detail: "Mark nearby DC positions on your campus map." },
  { id: "cool", name: "Cool Head", cost: 25, seconds: 15, detail: "Suspicion drains 50% faster once you break contact." },
  { id: "quiet", name: "Quiet Sole", cost: 30, seconds: 20, detail: "Cut the distance your footsteps carry by 60%." }
] as const;
export type Item = typeof items[number]["id"];
