import type { Round } from "./types";

export type ZoomRound = Round & {
  viewZoom: number;
  choices: readonly [string, string, string, string];
  fact: string;
};

// Keep this set stable so a scorecard always replays the same five rounds.
export const zoomRounds: readonly ZoomRound[] = [
  {
    id: 1, type: "city", lat: 38.6265, lng: -90.1847, viewZoom: 12.25,
    clue: "A national park hugs this Mississippi River waterfront. Which city is it?",
    choices: ["Memphis", "St. Louis", "Baton Rouge", "New Orleans"], answer: "St. Louis",
    fact: "Gateway Arch National Park sits between downtown St. Louis and the Mississippi River.",
  },
  {
    id: 2, type: "landmark", lat: 37.8199, lng: -122.4783, viewZoom: 12.15,
    clue: "A suspension bridge spans the narrow entrance to this bay. Which bridge is it?",
    choices: ["Chesapeake Bay Bridge", "Mackinac Bridge", "Verrazzano-Narrows Bridge", "Golden Gate Bridge"], answer: "Golden Gate Bridge",
    fact: "The bridge crosses the Golden Gate strait, linking San Francisco and Marin County.",
  },
  {
    id: 3, type: "landmark", lat: 36.8791, lng: -111.5172, viewZoom: 12.95,
    clue: "Look for the nearly complete loop carved by the Colorado River. What is this bend called?",
    choices: ["Horseshoe Bend", "Dead Horse Point", "Goosenecks State Park", "Lees Ferry"], answer: "Horseshoe Bend",
    fact: "The river makes a roughly 270-degree turn here in Glen Canyon, near Page, Arizona.",
  },
  {
    id: 4, type: "landmark", lat: 28.6084, lng: -80.6043, viewZoom: 12.05,
    clue: "Look for the launch pads along the Atlantic shore. Which space center launched the Apollo moon missions?",
    choices: ["Johnson Space Center", "Wallops Flight Facility", "Kennedy Space Center", "Vandenberg Space Force Base"], answer: "Kennedy Space Center",
    fact: "Apollo 11 lifted off from Launch Complex 39A on Florida’s Atlantic coast.",
  },
  {
    id: 5, type: "landmark", lat: 43.0794, lng: -79.0756, viewZoom: 12.7,
    clue: "An island splits the river just before the water drops. Which falls are on this international border?",
    choices: ["American Falls, Idaho", "Niagara Falls", "Snoqualmie Falls", "Great Falls of the Potomac"], answer: "Niagara Falls",
    fact: "Goat Island separates the American Falls from Horseshoe Falls on the U.S.–Canada border.",
  },
];
