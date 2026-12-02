# Engine failure (Alpha 0.91)

Engine damage can now reach 0% instead of stopping at 25%. A motor that reaches
0% blows: combustion torque stops, the tachometer falls to zero, launch/shift
boosts stop and the car coasts under drag. It cannot restart by releasing the
pedal, cooling down, refreshing, or resetting the race. Healthy engines retain
the existing deterministic heat/wear calculations; there is no random failure.

Failure presentation is a single original bang / metal clatter / pressure hiss,
followed by rising smoke from the engine assembly (or the model's engine-bay
location). Bench testing uses the removed motor itself. Smoke is limited to
24 sprites per engine and resources are released on exit, restart and repair.
Normal engine audio stops; the sound respects mute and page visibility.

The HUD, result panel and workshop explain the recorded cause:

- Sustained limiter abuse: rotating assembly damage.
- Overheating: head-gasket / cooling failure.
- Already exhausted condition: engine at 0%.

These are game failure categories, not real vehicle diagnoses.

Damage and cause are saved immediately per car and fitted motor, including the
2JZ. Repair the affected components, or choose the complete engine rebuild.
Broken motors cannot enter a new solo or multiplayer race. The authoritative
multiplayer simulation shares failure state, stops a failed car, records DNF
when it stops before the line, and blocks a rematch in that room until racers
leave and repair. Multiplayer failure is also saved to the raced car's local
service record. As before, new rooms use server-owned fresh race condition;
the server does not trust local balances or health. There is no payout for a
DNF under the existing multiplayer reward policy.

## Recovery with insufficient CR

A complete rebuild of a blown engine explicitly offers
“PAY REMAINDER FROM RACE EARNINGS” if the player lacks enough credits. Existing
credits pay first and the unpaid amount remains visible as a per-car rebuild
balance. Future solo awards and multiplayer prizes repay this amount before
adding spendable credits. The debt and reward receipts persist through reloads.
This keeps the repair cost while allowing a zero-balance player to resume.
Other services still require available credits, and no real money is involved.
