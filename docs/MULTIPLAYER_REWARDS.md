# Multiplayer service credits

A completed quarter-mile win pays 100 CR; an 800 m win pays 150 CR.
Both racers must finish. Draws, aborted races, DNFs and disconnect forfeits do
not pay. There is no entry fee or deduction from the losing player.

The authoritative room issues the winner, amount and a unique receipt per round.
The browser saves it immediately, before the finish replay. Repeated snapshots,
reconnection and refreshing cannot apply the same receipt twice. Rematches use
new receipts. Credits go to the raced car's existing service wallet, including
when restoring a room while another car is selected.

This uses the existing device-local, per-car service ledger; it is not an
account-wide or transferable currency. Parts and engine swaps remain free
selections in this version; these rewards do not introduce purchase prices.
Online physics continues to start from its own condition and does not trust
saved garage condition or balances.

## Balance against current repair prices

| Example | Repair cost | Quarter-mile wins needed from zero |
| --- | ---: | ---: |
| Clean run, perfect launch, no poor shifts, tyres at 35 | 3 CR | Less than one |
| Wheelspin launch, five poor shifts, tyres at 70 | 72 CR | One |
| Turbo engine overheated to 80% cooling/gasket/induction condition | 520 CR | Six |
| Replace tyres at the 40% condition floor | 240 CR | Three |
| Gearbox at the 40% condition floor | 540 CR | Six |

Examples use the service ledger formulas, not real vehicle repair prices.
Routine wear stays affordable; serious heat/limiter abuse takes several wins
to recover. Single-player's existing 75 CR completion award is unchanged.
