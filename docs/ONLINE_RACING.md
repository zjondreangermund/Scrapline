# Online challenges and continuous tuning

Race a Friend lists connected browser sessions, showing nickname, selected car and availability. Names are nicknames, not authenticated accounts. The existing code-based flow is retained. Presence updates only when the name, car or availability changes, checked every two seconds. Disconnect removes the session and cancels pending invitations.

Challenges expire after 30 seconds. Only the recipient may accept; rejecting, leaving or becoming busy cancels the invitation. Each racer can have one pending invitation, with a five-second sending cooldown. Acceptance creates a private two-seat FriendRoom on the existing service, protected by participant-specific random tokens. Race simulation, ready checks and reconnect behavior remain unchanged. No extra Railway service or external subscription is required; additional connected users still use the existing service's resources.

Each tuning slider uses integer positions 0–10000, displayed as 0.00–100.00. Neutral is 50.00; endpoints preserve the former tuning trade-offs. Saved discrete settings migrate to their corresponding endpoint or midpoint. Physics uses the same bounded values on server and client. Copy Exact Positions includes the car and all four displayed values. Players can reproduce a shared setup; sliders provide finer control rather than guaranteeing unique setups.

Validation: `node tests/online_racers.mjs`, `node tests/time_slip_tuning.mjs`, and `npm test`.
