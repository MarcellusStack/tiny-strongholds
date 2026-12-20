# Tiny Strongholds · Resources

In the Hedgelands, players can fish while their first crops grow. With a windmill and kitchen, they can turn grain into bread for longer trips.

## Demo resources

| Category | Items | Source and use |
| --- | --- | --- |
| Raw materials | Wood, stone, iron ore | Gather wood from woodland and mine rock and ore deposits for construction and processing. |
| Agriculture | Vegetables, grain, flax, and their seeds | Grow food and materials on fertile fields. Save seeds for the next planting. |
| Processed goods | Planks, flour, iron ingots, cloth | Process raw materials and crops for building, cooking, crafting, or trade. |
| Food | Fish, meat, bread, cooked meals | Fish, hunt, bake, or cook to provision expeditions and settlements. Cooked meals grant temporary bonuses. |
| Special materials | Herbs, monster drops | Forage for herbs and collect rewards from encounters. Some boss drops unlock buildings. |
| Currency | Gold | Track gold in a separate counter. It takes zero slots and stays with the player after death. |

Ordinary resources have a single quality. Rare materials such as ancient wood or silver ore can appear as distinct items in future releases.

## Gathering

Keep reusable gathering tools in a dedicated tool belt. Selecting a resource automatically uses the appropriate owned tool. Upgrades can improve yield, speed up gathering, or grant access to advanced resources. Each quick or manual harvest costs one turn. Quick harvesting guarantees the baseline yield. Manual harvesting offers extra resources based on performance.

| Resource | Manual interaction | Availability |
| --- | --- | --- |
| Wood | Time the swing | Clearing woodland frees the tile for building. Trees gradually return on vacant land. |
| Ore | Hit highlighted spots | Deposits eventually run out. |
| Fish | React when the float moves | Stocks replenish over time. |
| Crops | Time the harvest | Replant after each harvest. |

## Farming

Plant seeds in a field. Show four stages as the crop grows from **planted** to **sprouting**, **growing**, and **ready to harvest**. Every elapsed world turn counts, including turns spent traveling or sleeping.

| Crop | Base growth time | Turns at 60 per day | Main use |
| --- | ---: | ---: | --- |
| Vegetables | 1 day | 60 | Food |
| Grain | 2 days | 120 | Flour and bread |
| Flax | 3 days | 180 | Cloth |

These are initial playtest values. A nearby river shortens growth time. A nearby windmill increases farm yield. Each harvest returns enough seeds to replant the same area, sometimes with a surplus. Merchants sell seeds.

## Hand crafting

Open Inventory and choose Crafting. Each craft takes one turn. The pack must have room for the result after spending ingredients. These costs are playtest defaults.

| Recipe | Available | Cost | Result |
| --- | --- | --- | --- |
| Healing mixture | From the start | 2 herbs | Use for 30 health when well fed, 25 when normal or 13 when hungry or starving. Stacks to 20. |
| Stone axe | From the start | Axe, 2 wood, 3 stone | Replaces the axe on the belt and adds 1 wood per chop. |
| Iron pickaxe | Mine any deposit | Pickaxe, 2 wood, 3 iron ore | Replaces the pickaxe on the belt and adds 1 mineral per strike. |
| Stew | Hidden until the first catch or herb harvest | 1 fish, 1 herb | One serving of stew. |

## Production chains

Players can operate every production building themselves. Choose a quantity to craft one item per turn. Allow interruption between items and keep completed items. Assigning a worker automates production.

Show basic recipes immediately and display the requirements for locked recipes. Reveal hidden recipes through exploration or special rewards.

| Input | Building | Output |
| --- | --- | --- |
| Wood | Sawmill | Planks |
| Grain | Windmill | Flour |
| Flour | Kitchen | Bread |
| Iron ore | Furnace | Iron ingots |
| Flax | Loom | Cloth |

For bread, reserve the seeds from the grain harvest for replanting. Mill the grain into flour, then use the flour in a kitchen. See [staffed production](buildings.md#recipes-and-production) for automatic supply from storage.

The first kitchen includes one portion of raw meat. Cook one meat there for one cooked meat in one turn. Stew remains available through hand crafting after discovering fish or herbs.

## Inventory and storage

The demo limits carrying capacity by slots. Strength and backpacks can add slots. Gathering tools occupy the tool belt. Start playtesting with these capacities.

| Inventory | Slots |
| --- | ---: |
| Player before bonuses | 12 |
| Chest | 20 |
| Storehouse | 50 |
| Warehouse | 100 |

| Item category | Items per slot |
| --- | ---: |
| Raw materials | 99 |
| Processed materials | 50 |
| Food | 20 |
| Seeds | 99 |
| Herbs | 50 |
| Equipment | 1 |

Items dropped on the same tile form one loot pile. The pile persists across turns and saves until collected. This includes resources left after death and excess wood from [Mass Felling](characters.md#woodcutting). Inspect a nearby pile for free. Taking an individual item or choosing **Take All** costs one turn.

## Food and recovery

The hunger meter starts full at 100 and loses one point every two turns. A full meter lasts 200 turns, or three days and 20 turns at the initial day length.

| Meter | State | Effect |
| --- | --- | --- |
| 76–100 | Well fed | Small bonus to healing received |
| 26–75 | Normal | Standard effectiveness |
| 1–25 | Hungry | Reduced effectiveness |
| 0 | Starving | Gradual health loss |

| Food | Points restored | Extra effect |
| --- | ---: | --- |
| Vegetables | 10 | — |
| Fish | 15 | — |
| Bread | 25 | — |
| Cooked meat | 35 | Restore health |
| Stew | 50 | Temporary attribute bonus |

Health recovery comes from sleep, healing foods, medicinal herbs, and potions. Walking alone restores zero health. Include basic healing mixtures in the demo and expand alchemy in a later release.

Health starts at 100. Each turn that starts starving costs one health unless you eat food. Health and hunger stay between 0 and 100. On even turns, hunger falls before food replenishes it.

Eating one food or using one herb takes one turn. Cooked meat and herbs restore 12 health when well fed, 10 when normal, and 5 when hungry or starving, based on hunger before the action. Stew grants +1 Perception (one extra tile of sight) for ten turns. Another serving refreshes the duration. Older saves start with full meters and existing cooked meals count as stew.

## Torchlight

A torch supplies 30 lit turns. Switch it off to preserve the remaining duration. See [visibility](blueprint.md#movement-and-visibility) for sight ranges.

## Later releases

Food stays fresh throughout the demo. Revisit spoilage after the MVP. Future seasons can change crop growth, resource availability, movement, daylight, and enemy behavior.
