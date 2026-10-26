import ComboClient from "./ComboClient";
import { listComboGroups } from "./actions";
import type { ComboGroupRow, ComboItemRow } from "./actions";

export const metadata = { title: "Combo Meals — Admin" };

export default async function CombosPage() {
  const { combos, items } = await listComboGroups();
  return (
    <div>
      <h1 className="font-display text-3xl font-black">Combo Meals</h1>
      <p className="mt-1 text-sm text-sand/60">
        Bundled meals (e.g. “Bowl + Drink”). Set a discount off the individual
        prices. Appears on the menu as its own orderable item.
      </p>
      <div className="mt-6">
        <ComboClient
          initialCombos={combos as ComboGroupRow[]}
          initialItems={items as ComboItemRow[]}
        />
      </div>
    </div>
  );
}
