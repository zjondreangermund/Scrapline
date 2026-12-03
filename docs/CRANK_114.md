# CRANK Alpha 1.14: manufacturer scrolling and repair recovery

The Garage manufacturer row now remains within the viewport's grid track. It explicitly permits native horizontal panning, overriding the older vertical-only touch rule. Left/right buttons scroll the row and show disabled end states; a mouse wheel can also move an overflowing row. Opening Garage, viewport changes and added manufacturers refresh the controls. The catalogue remains Garage-only and hidden while the menu or another overlay is open.

Clutch service, gearbox service and tyre replacement can now be completed with insufficient service CR. The button shows the unpaid amount that will come from future race earnings. Existing CR is spent first; only the remainder enters the existing saved repair balance. Prices and wear effects are unchanged. Solo completion rewards and multiplayer awards repay this balance before increasing the wallet. Upgrades are not covered. Blown-engine recovery retains its existing rule, and the repair balance limit cannot silently erase a bill.

Players reopen the app/site, enter Garage to use the manufacturer arrows or sideways swipe, and open Workshop to select the required service. The update enables these choices; it does not edit a player's balance or repair a car without their selection.

Validation covers arrow end states, wheel/native horizontal event handling, resize/reopen, selection isolation, partial/zero-CR repair quotes, costs, saved balances, repayment, duplicate reward handling and the actual workshop repair buttons. Existing garage navigation, engine failure/rebuild, workshop/dyno and install/update checks pass. Physical-device swipe behavior remains to be reviewed on a phone.
