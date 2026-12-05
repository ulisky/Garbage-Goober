# EcoQuest: Hackathon Plan Index

Gamified recycling app for Philadelphia. 2-hour build, 5 people, each using their own AI coding agent.

## Files
| File | What it is | Who reads it |
|---|---|---|
| [AGENTS.md](AGENTS.md) | Shared agent rules for **Codex** (and other `AGENTS.md`-compatible tools) | Codex / all agents |
| [CLAUDE.md](CLAUDE.md) | **Claude Code** instructions (imports `AGENTS.md`) | Claude Code |
| [SPEC.md](SPEC.md) | Product spec: problem, features (MVP vs stretch), Philly reference data | Everyone |
| [CONTRACTS.md](CONTRACTS.md) | **Frozen** shared contracts: folder ownership, types, routes, cross-feature APIs, points table, merge order | Everyone + every agent |
| `P1-shell-integration-pitch.md` *(not yet added)* | Scaffold, layout, Home, merging, pitch + demo | P1 (suggested: Aiden) |
| [P2-shop-scanner.md](P2-shop-scanner.md) | Barcode scan, recyclability %, greener alternatives at Target/Walmart | P2 |
| [P3-trash-sorter-ai.md](P3-trash-sorter-ai.md) | Describe or photo → category + disposal method, LLM + offline fallback | P3 (needs an OpenAI or Anthropic key) |
| [P4-dropoff-finder.md](P4-dropoff-finder.md) | Map/list of drop-offs (any city via OpenStreetMap), offline fallback, check-in | P4 |
| [P5-gamification-rewards.md](P5-gamification-rewards.md) | Points engine, levels, badges, streaks, rewards store, leaderboard | P5 |

## How to use
1. **Claude Code** automatically reads [CLAUDE.md](CLAUDE.md) and **OpenAI Codex** automatically reads [AGENTS.md](AGENTS.md). Just open the repo in your agent and tell it which role (`P1`–`P5`) you are.
2. Each agent will read `SPEC.md`, `CONTRACTS.md`, and your role's handoff file before touching code.
3. P1 pushes the scaffold by minute ~15. Everyone else preps data/prompts until then, then pulls and branches.
4. Everyone only edits their own folders (CONTRACTS.md §2). Need a shared change or a new npm package? Ask P1.

## Timeline (120 min)
| Time | What |
|---|---|
| 0:00–0:15 | P1 scaffold + stubs. Others: seed data, prompts, rules tables |
| 0:15–0:50 | Build. **P5 pushes the game engine by 0:50** |
| 0:50–1:15 | Build + polish |
| 1:15 | Merge freeze. P1 merges **P5 → P4 → P3 → P2 → P1** |
| 1:15–1:40 | Bug fixes on `main`, own folders only |
| 1:40–2:00 | Code freeze, reset demo, rehearse pitch twice |

## Who owns what
| | Feature | Folder | Branch |
|---|---|---|---|
| P1 | Shell, shared UI, Home, integration, pitch | `src/shared`, `src/components`, `src/features/home`, config, `pitch/` | `p1-shell` |
| P2 | Shop scanner + alternatives | `src/features/shop` | `p2-shop` |
| P3 | Trash sorter + AI service | `src/features/sort`, `src/services/ai` | `p3-sort` |
| P4 | Philly drop-off finder | `src/features/dropoff` | `p4-dropoff` |
| P5 | Gamification + rewards | `src/game`, `src/features/rewards` | `p5-game` |

## Dependency map
```
P2 Shop ──awardPoints──┐
P3 Sort ──awardPoints──┼──► P5 Game engine (src/game)
P4 Drop ──awardPoints──┘
P3 Sort ──DropoffMiniList──► P4 (src/features/dropoff/api.ts)
P1 Home/Layout ──useGame, GameToaster, DailyChallengeCard──► P5
```
P1's scaffold ships working stubs for every arrow, so nobody waits on anyone.

## Demo in one line
Coffee pods **5% F** → swap to steel-can coffee **+20** → "hair dryer without battery" → nearest Sanitation Convenience Center **+10** → photo of a battery **+15** → check in at the center **+50 + challenge +25 → level up to Sapling 🎉** → redeem a free coffee coupon → Neighborhood Cup.

## Bringing it back for the wrap-up
At the end, each person writes `docs/status/P<n>.md` (what works, what's mocked, known bugs, demo clicks). Bring those five files plus the repo link back to Claude for the summary.
