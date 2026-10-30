"use client";

import { useState, useTransition } from "react";
import { Plus, Trash2, Pencil, X, Save, Loader2 } from "lucide-react";
import { saveComboGroup, deleteComboGroup, listComboGroups } from "./actions";

type Combo = {
  id: string;
  name: string;
  discount_inr: number;
};

type ComboItem = {
  id: string;
  combo_id: string;
  menu_item_id: string;
  menu_item_name: string;
  qty: number;
  sort_order: number;
};

const inputCls =
  "w-full rounded-xl border border-cream/15 bg-night px-4 py-2.5 text-sm outline-none transition placeholder:text-sand/60 focus:border-gold/70";

const labelCls =
  "block text-xs font-bold uppercase tracking-wider text-sand/85 mt-2";

export default function ComboClient({
  initialCombos,
  initialItems,
}: {
  initialCombos: Combo[];
  initialItems: ComboItem[];
}) {
  const [combos, setCombos] = useState<Combo[]>(initialCombos);
  const [items, setItems] = useState<ComboItem[]>(initialItems);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [f, setF] = useState({
    name: "",
    discount_inr: 0,
    items: [{ menu_item_id: "", qty: 1 }],
  });
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  // All dishes available to pick for combo components.
  const allDishes = [
    ...new Set(items.map((i) => ({ id: i.menu_item_id, name: i.menu_item_name }))),
  ];

  const itemsFor = (comboId: string) =>
    items.filter((i) => i.combo_id === comboId).sort((a, b) => a.sort_order - b.sort_order);

  function openAdd() {
    setEditingId(null);
    setF({ name: "", discount_inr: 0, items: [{ menu_item_id: "", qty: 1 }] });
    setMsg(null);
    setFormOpen(true);
  }

  function openEdit(combo: Combo) {
    const cItems = itemsFor(combo.id);
    setEditingId(combo.id);
    setF({
      name: combo.name,
      discount_inr: combo.discount_inr,
      items: cItems.length
        ? cItems.map((i) => ({ menu_item_id: i.menu_item_id, qty: i.qty }))
        : [{ menu_item_id: "", qty: 1 }],
    });
    setMsg(null);
    setFormOpen(true);
  }

  function addItem() {
    setF((prev) => ({ ...prev, items: [...prev.items, { menu_item_id: "", qty: 1 }] }));
  }

  function removeItem(idx: number) {
    setF((prev) => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== idx),
    }));
  }

  function setField(key: string, value: string | number) {
    setF((prev) => ({ ...prev, [key]: value }));
  }

  function setItemField(idx: number, key: "menu_item_id" | "qty", value: string | number) {
    setF((prev) => ({
      ...prev,
      items: prev.items.map((it, i) => (i === idx ? { ...it, [key]: value } : it)),
    }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);

    const fd = new FormData();
    if (editingId) fd.set("id", editingId);
    fd.set("name", f.name);
    fd.set("discount_inr", String(f.discount_inr));
    fd.set(
      "items_json",
      JSON.stringify(
        f.items
          .map((it) => ({ menu_item_id: it.menu_item_id, qty: it.qty }))
          .filter((it) => it.menu_item_id)
      ),
    );

    startTransition(async () => {
      const res = await saveComboGroup(fd);
      if (!res.ok) {
        setMsg({ ok: false, text: res.error ?? "Save failed." });
        return;
      }
      setMsg({ ok: true, text: editingId ? "Combo updated." : "Combo created." });
      setFormOpen(false);
      setEditingId(null);
      setF({ name: "", discount_inr: 0, items: [{ menu_item_id: "", qty: 1 }] });
      await refresh();
    });
  }

  async function remove(comboId: string, name: string) {
    if (
      !window.confirm(
        `Delete combo "${name}"? It will no longer appear on the menu.`,
      )
    )
      return;
    startTransition(async () => {
      const res = await deleteComboGroup(comboId);
      if (!res.ok) {
        setMsg({ ok: false, text: res.error ?? "Delete failed." });
        return;
      }
      setMsg({ ok: true, text: "Combo deleted." });
      await refresh();
    });
  }

  async function refresh() {
    const res = await listComboGroups();
    setCombos(res.combos);
    setItems(res.items);
  }

  return (
    <div>
      {/* â”€â”€ Toolbar â”€â”€ */}
      <div className="flex flex-wrap items-center gap-3">
        <button
          onClick={openAdd}
          className="flex items-center gap-2 rounded-full bg-gold px-6 py-2.5 text-sm font-bold text-[#221809] transition hover:brightness-110"
        >
          <Plus className="h-4 w-4" strokeWidth={3} /> Add combo meal
        </button>
      </div>

      {msg && (
        <p
          role="status"
          className={`mt-4 rounded-xl border px-4 py-3 text-sm ${
            msg.ok
              ? "border-leaf/40 bg-leaf/10 text-leaf"
              : "border-chili/50 bg-chili/10 text-chili"
          }`}
        >
          {msg.text}
        </p>
      )}

      {/* â”€â”€ List â”€â”€ */}
      <ul className="mt-5 space-y-2.5">
        {combos.length === 0 ? (
          <li className="rounded-2xl border border-dashed border-cream/15 p-10 text-center text-sm text-sand/85">
            No combos yet. Add your first one â€” e.g. â€œBowl + Drink Comboâ€ with a
            â‚¹20 discount.
          </li>
        ) : (
          combos.map((c) => {
            const cItems = itemsFor(c.id);
            const total =
              cItems.reduce(
                (sum, it) =>
                  sum +
                  (allDishes.find((d) => d.id === it.menu_item_id)?.name
                    ? 0
                    : 0),
                0,
              ) + 0; // placeholder â€” prices resolved on frontend
            return (
              <li
                key={c.id}
                className="flex items-center gap-3 rounded-2xl border p-3 transition border-cream/10 bg-card"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold">{c.name}</p>
                  <p className="text-xs text-sand/90">
                    {cItems.length} item{cItems.length === 1 ? "" : "s"} Â·{" "}
                    {c.discount_inr > 0 ? `â‚¹${c.discount_inr} off` : "No discount"} Â·
                    {cItems.map((i) => i.qty + "Ã— " + i.menu_item_name).join(", ")}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => openEdit(c)}
                    className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-cream/5 transition hover:bg-cream/10"
                    aria-label={`Edit ${c.name}`}
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => remove(c.id, c.name)}
                    className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-sand/90 transition hover:bg-chili/20 hover:text-chili"
                    aria-label={`Delete ${c.name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </li>
            );
          })
        )}
      </ul>

      {/* â”€â”€ Editor â”€â”€ */}
      {formOpen && (
        <form
          onSubmit={submit}
          className="mt-5 rounded-2xl border border-gold/30 bg-card p-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold">
              {editingId ? "Edit combo meal" : "New combo meal"}
            </h2>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="grid h-9 w-9 place-items-center rounded-full bg-cream/5 hover:bg-cream/10"
              aria-label="Close form"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className={labelCls}>
              Combo name
              <input
                value={f.name}
                maxLength={80}
                required
                onChange={(e) => setField("name", e.target.value)}
                placeholder="e.g. Bowl + Drink Combo"
                className={`${inputCls} mt-1.5`}
              />
            </label>

            <label className={labelCls}>
              Discount (â‚¹)
              <input
                type="number"
                value={f.discount_inr}
                min={0}
                max={5000}
                onChange={(e) => setField("discount_inr", Number(e.target.value) || 0)}
                placeholder="0"
                className={`${inputCls} mt-1.5`}
              />
              <p className="mt-1 text-[11px] font-medium text-sand/85">
                Subtracted from the sum of the itemsâ€™ individual prices.
              </p>
            </label>

            <label className={`${labelCls} sm:col-span-2`}>
              Items in this combo
              <p className="mt-1 text-[11px] font-medium text-sand/85">
                Pick from your existing menu items. Set qty for multiples.
              </p>
              <div className="mt-1.5 space-y-2">
                {f.items.map((it, i) => (
                  <div key={i} className="flex gap-2">
                    <input
                      value={it.menu_item_id}
                      onChange={(e) =>
                        setItemField(i, "menu_item_id", e.target.value)
                      }
                      list="combo-dish-list"
                      placeholder="Choose a dishâ€¦"
                      className="flex-1 rounded-xl border border-cream/15 bg-night px-4 py-2.5 text-sm outline-none focus:border-gold/70"
                    />
                    <datalist id="combo-dish-list">
                      {allDishes.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name}
                        </option>
                      ))}
                    </datalist>
                    <input
                      type="number"
                      value={it.qty}
                      min={1}
                      max={20}
                      onChange={(e) => setItemField(i, "qty", Number(e.target.value) || 1)}
                      placeholder="1"
                      className="w-20 rounded-xl border border-cream/15 bg-night px-3 py-2.5 text-sm outline-none focus:border-gold/70"
                    />
                    <button
                      type="button"
                      onClick={() => removeItem(i)}
                      disabled={f.items.length === 1}
                      className="shrink-0 rounded-full p-1.5 text-sand/90 transition hover:bg-chili/20 hover:text-chili disabled:opacity-40"
                      aria-label="Remove item"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={addItem}
                  className="flex items-center gap-1.5 rounded-full border border-leaf/40 bg-leaf/10 px-3 py-1.5 text-xs font-bold text-leaf transition hover:bg-leaf/20"
                >
                  <Plus className="h-3 w-3" /> Add item
                </button>
              </div>
            </label>
          </div>

          <button
            type="submit"
            disabled={pending}
            className="mt-4 flex items-center gap-2 rounded-full bg-gold px-7 py-3 text-sm font-bold text-[#221809] transition hover:brightness-110 disabled:opacity-60"
          >
            {pending && <Loader2 className="h-4 w-4 animate-spin" />}
            {editingId ? "Save changes" : "Create combo"}
          </button>
        </form>
      )}
    </div>
  );
}
