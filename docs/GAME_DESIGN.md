# BUNK//BELL: Campus Shift

Third-person stealth comedy at CMR College of Engineering & Technology, Kandlakoya. Stay outside attendance zones during class, move between campus areas to keep Bunk Score ticking, and plan detours for odd jobs and Pulse Nodes. Spend coins on short-lived advantages. Campus Cred tracks favors separately. A confrontation deducts 25% of the current window's earnings, adds 35 Heat, advances the clock and returns the student to a fictional classroom so the same run can continue.

## Report traceability

| Report pages | Requirements carried forward |
| --- | --- |
| 1–4 | Clockwork Campus, correct institution, evidence labels, local metre scale, lawful references, fictional interiors and DC |
| 5–8 | 09:10–13:00 class, 13:00–14:00 lunch, 14:00–16:00 class, 30-minute day, gradual suspicion, fail-forward, roles, quests, rotating Pulse, shop |
| 9–13 | Cream/yellow and blue landmark, landscaping, modular assets, readable character animation, paired audio and caption cues, remapping, Babylon/GLB, GPU and physics budgets |
| 14–18 | Independent simulation modules, configurable rules, provenance, fixed cameras, seeded QA, connected playable areas |
| 19–20 | Numerical acceptance gates and reference gaps |
| 21–32 | Master brief, no real security details, tuning, classes/lunch, DC states and navigation, economy and evidence workflow |
| 33–44 | Art and animation inventory, audio mixes, full accessibility, technical stack, crowd LOD, save schema and seeded replay |
| 45–52 | Tutorial, runtime and screenshot regressions, phased rollout, complete slice and acceptance matrix |
| 53–55 | Delivery inventory and primary reference bibliography |

## First slice gates

Playable courtyard, blue-glass main façade, academic corridor and classroom, library corner, canteen and sports court. Third-person collision, stairs, three simultaneous DC NPCs, 10–20 ambient students, a complete scoring window, lunch transition, three quests, two Pulse Nodes, four powerups, recoverable confrontation, run/settings save, remapping, captions, text scaling and reduced shake. Performance and screenshot QA are independent gates. Report aspirations include library delivery, timed canteen order, club puzzle and rhythm quests beyond the opening trio.

DC thresholds 20 notice, 45 verify, 70 approach, 100 confront. Primary/peripheral FOV 85°/140°. Sight ranges 20 m outdoors and 13 m indoors. Walking/running/sprinting sound radii 2.5/8/13 m. Sight respects walls. Hearing and sight record a position at the stimulus instant, then search there. A valid role or nearby lunch crowd lowers exposure. Being alone and sprinting at high Heat increases exposure.

Pulse starts with stock, generates every 45 seconds to capacity 3, empties into a 90-second cooldown and favors returning through multiple zones. Interacting with a quest giver begins a job. Picking up the object grants a local role, and delivery awards coins and Cred once. Idle score tapers after 24 seconds in one area. Current prototype uses full-day pacing for the default run and a shorter optional challenge for replay and browser tests.

## Phase 2 traversal and scope

The playable forecourt is now joined to a rear garden court, cafeteria and library by two short ramps off the ground-floor academic hall. The court offers an alternate route, with deeper cover at the planters and a faster center crossing. Lunch activity splits between the forecourt chai stand and rear cafeteria. The usual jobs, Pulse Nodes, shift durations, boosts, save format and recoverable confrontation rules carry forward.

Movement and camera follow the orbit direction. The default desktop view uses click-to-capture with drag available. FOV and shoulder side are adjustable. Jumping remains outside the move set so garden edges, walls and vision cover retain their intended function. The implementation keeps deterministic blocker collision and grid navigation for this ground-level slice. Havok and Recast should be reconsidered if vertically stacked walkable floors or moving platforms become acceptance requirements.
