// Traffic, lights and pedestrians have to see each other, but world.js creates them one by one: they meet here. (owner: vehicles agent)
export const live = { traffic: null, people: null, crossing: [], scene: null }; // crossing = people on the road right now; scene = {x, z, t} last crash
