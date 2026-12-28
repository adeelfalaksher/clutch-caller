// Non-reconstructable, broad historical cohorts from official hackathon metadata.
// Descriptive outcomes, not predictions, recommendations or causal effects.
export const HISTORICAL_CONTEXT=Object.freeze([
  {
    "title": "lol",
    "side": "red",
    "games": 73,
    "wins": 40,
    "rate": 54.8
  },
  {
    "title": "lol",
    "side": "blue",
    "games": 69,
    "wins": 50,
    "rate": 72.5
  },
  {
    "title": "val",
    "side": "defender",
    "games": 33,
    "wins": 16,
    "rate": 48.5
  },
  {
    "title": "val",
    "side": "attacker",
    "games": 33,
    "wins": 17,
    "rate": 51.5
  }
]);
export const sourceMeta=Object.freeze({validGames:3680,minimumCohort:20,sourceBlob:"b4161bb5b31ef47bce33b02bb1603a06e0ae7f2b",source:"https://github.com/cloud9esports/stl-hackathon-2026-grid-starter"});
export function contextFor(seed,round){return HISTORICAL_CONTEXT[(Math.abs(Math.trunc(seed))%HISTORICAL_CONTEXT.length+round)%HISTORICAL_CONTEXT.length];}
