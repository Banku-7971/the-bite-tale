import ModifierGroupClient from "./ModifierClient";
import { listModifierGroups } from "./actions";
import type { ModifierGroupRow, ModifierOptionRow } from "./actions";

export const metadata = { title: "Modifier Groups â€” Admin" };

export default async function ModifiersPage() {
  const { groups, options } = await listModifierGroups();
  return (
    <div>
      <h1 className="font-display text-3xl font-black">Modifier Groups</h1>
      <p className="mt-1 text-sm text-sand/85">
        Groups of options customers must pick when ordering a dish â€” e.g. spice
        level, sides, toppings. Linked to dishes on the Menu page.
      </p>
      <div className="mt-6">
        <ModifierGroupClient
          initialGroups={groups as ModifierGroupRow[]}
          initialOptions={options as ModifierOptionRow[]}
        />
      </div>
    </div>
  );
}
