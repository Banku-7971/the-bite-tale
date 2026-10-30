"use client";

import { useState, useTransition, useCallback } from "react";
import {
  Plus,
  Trash2,
  Pencil,
  X,
  Save,
  Loader2,
  Menu,
  ChevronDown,
} from "lucide-react";
import { saveModifierGroup, deleteModifierGroup, listModifierGroups } from "./actions";

type Group = {
  id: string;
  name: string;
  min_select: number;
  max_select: number;
};

type Option = {
  id: string;
  group_id: string;
  name: string;
  price_inr: number;
  sort_order: number;
};

const inputCls =
  "w-full rounded-xl border border-cream/15 bg-night px-4 py-2.5 text-sm outline-none transition placeholder:text-sand/65 focus:border-gold/70";

const labelCls =
  "block text-xs font-bold uppercase tracking-wider text-sand/85 mt-2";

export default function ModifierGroupClient({
  initialGroups,
  initialOptions,
}: {
  initialGroups: Group[];
  initialOptions: Option[];
}) {
  const [groups, setGroups] = useState<Group[]>(initialGroups);
  const [options, setOptions] = useState<Option[]>(initialOptions);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [f, setF] = useState({
    name: "",
    min_select: 0,
    max_select: 1,
    options: [{ name: "", price: 0 }],
  });
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const optionsFor = (groupId: string) =>
    options.filter((o) => o.group_id === groupId).sort((a, b) => a.sort_order - b.sort_order);

  function optionsJson() {
    return f.options
      .map((o) => ({ name: o.name, price: o.price }))
      .filter((o) => o.name.trim().length > 0);
  }

  function openAdd() {
    setEditingId(null);
    setF({ name: "", min_select: 0, max_select: 1, options: [{ name: "", price: 0 }] });
    setMsg(null);
    setFormOpen(true);
  }

  function openEdit(group: Group) {
    const gOpts = optionsFor(group.id);
    setEditingId(group.id);
    setF({
      name: group.name,
      min_select: group.min_select,
      max_select: group.max_select,
      options: gOpts.length
        ? gOpts.map((o) => ({ name: o.name, price: o.price_inr }))
        : [{ name: "", price: 0 }],
    });
    setMsg(null);
    setFormOpen(true);
  }

  function addOption() {
    setF((prev) => ({ ...prev, options: [...prev.options, { name: "", price: 0 }] }));
  }

  function removeOption(idx: number) {
    setF((prev) => ({
      ...prev,
      options: prev.options.filter((_, i) => i !== idx),
    }));
  }

  function setField(key: string, value: string | number) {
    setF((prev) => ({ ...prev, [key]: value }));
  }

  function setOptionField(optIdx: number, key: "name" | "price", value: string | number) {
    setF((prev) => ({
      ...prev,
      options: prev.options.map((o, i) =>
        i === optIdx ? { ...o, [key]: value } : o
      ),
    }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);

    const fd = new FormData();
    if (editingId) fd.set("id", editingId);
    fd.set("name", f.name);
    fd.set("min_select", String(f.min_select));
    fd.set("max_select", String(f.max_select));
    fd.set("options_json", JSON.stringify(optionsJson()));

    startTransition(async () => {
      const res = await saveModifierGroup(fd);
      if (!res.ok) {
        setMsg({ ok: false, text: res.error ?? "Save failed." });
        return;
      }
      setMsg({ ok: true, text: editingId ? "Modifier group updated." : "Modifier group created." });
      setFormOpen(false);
      setEditingId(null);
      setF({ name: "", min_select: 0, max_select: 1, options: [{ name: "", price: 0 }] });
      await refresh();
    });
  }

  async function remove(groupId: string, name: string) {
    if (!window.confirm(`Delete modifier group "${name}"? Dishes using it will lose this modifier.`))
      return;
    startTransition(async () => {
      const res = await deleteModifierGroup(groupId);
      if (!res.ok) {
        setMsg({ ok: false, text: res.error ?? "Delete failed." });
        return;
      }
      setMsg({ ok: true, text: "Modifier group deleted." });
      await refresh();
    });
  }

  async function refresh() {
    const res = await listModifierGroups();
    setGroups(res.groups);
    setOptions(res.options);
  }

  return (
    <div>
      {/* â”€â”€ Toolbar â”€â”€ */}
      <div className="flex flex-wrap items-center gap-3">
        <button
          onClick={openAdd}
          className="flex items-center gap-2 rounded-full bg-gold px-6 py-2.5 text-sm font-bold text-[#221809] transition hover:brightness-110"
        >
          <Plus className="h-4 w-4" strokeWidth={3} /> Add modifier group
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
        {groups.length === 0 ? (
          <li className="rounded-2xl border border-dashed border-cream/15 p-10 text-center text-sm text-sand/85">
            No modifier groups yet. Add your first one above â€” e.g. â€œSpice
            Levelâ€ with Mild / Medium / Spicy.
          </li>
        ) : (
          groups.map((g) => {
            const gOpts = optionsFor(g.id);
            return (
              <li
                key={g.id}
                className="flex items-center gap-3 rounded-2xl border p-3 transition border-cream/10 bg-card"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold">{g.name}</p>
                  <p className="text-xs text-sand/90">
                    Pick {g.min_select}â€“{g.max_select} Â·{" "}
                    {gOpts.length
                      ? gOpts.map((o) => `${o.name} â‚¹${o.price_inr}`).join(", ")
                      : "no options yet"}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => openEdit(g)}
                    className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-cream/5 transition hover:bg-cream/10"
                    aria-label={`Edit ${g.name}`}
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => remove(g.id, g.name)}
                    className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-sand/90 transition hover:bg-chili/20 hover:text-chili"
                    aria-label={`Delete ${g.name}`}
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
              {editingId ? "Edit modifier group" : "New modifier group"}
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
              Group name
              <input
                value={f.name}
                maxLength={60}
                required
                onChange={(e) => setField("name", e.target.value)}
                placeholder="e.g. Spice Level"
                className={`${inputCls} mt-1.5`}
              />
            </label>

            <label className={`${labelCls} sm:col-span-2`}>
              How many must the customer pick?
              <div className="mt-1.5 flex gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-sand/85">Min:</span>
                  <input
                    type="number"
                    value={f.min_select}
                    min={0}
                    max={9}
                    onChange={(e) => setField("min_select", Number(e.target.value) || 0)}
                    className="w-16 rounded-xl border border-cream/15 bg-night px-3 py-2 text-sm outline-none focus:border-gold/70"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-sand/85">Max:</span>
                  <input
                    type="number"
                    value={f.max_select}
                    min={1}
                    max={20}
                    onChange={(e) => setField("max_select", Number(e.target.value) || 1)}
                    className="w-16 rounded-xl border border-cream/15 bg-night px-3 py-2 text-sm outline-none focus:border-gold/70"
                  />
                </div>
              </div>
            </label>

            <label className={`${labelCls} sm:col-span-2`}>
              Options (one per row)
              <p className="mt-1 text-[11px] font-medium text-sand/85">
                Each option can add â‚¹ to the dish price. Leave price 0 for no
                extra charge.
              </p>
              <div className="mt-1.5 space-y-2">
                {f.options.map((o, i) => (
                  <div key={i} className="flex gap-2">
                    <input
                      value={o.name}
                      maxLength={60}
                      onChange={(e) => setOptionField(i, "name", e.target.value)}
                      placeholder="Option name"
                      className="flex-1 rounded-xl border border-cream/15 bg-night px-4 py-2.5 text-sm outline-none focus:border-gold/70"
                    />
                    <input
                      type="number"
                      value={o.price}
                      min={0}
                      max={500}
                      onChange={(e) => setOptionField(i, "price", Number(e.target.value) || 0)}
                      placeholder="â‚¹"
                      className="w-24 rounded-xl border border-cream/15 bg-night px-3 py-2.5 text-sm outline-none focus:border-gold/70"
                    />
                    <button
                      type="button"
                      onClick={() => removeOption(i)}
                      disabled={f.options.length === 1}
                      className="shrink-0 rounded-full p-1.5 text-sand/90 transition hover:bg-chili/20 hover:text-chili disabled:opacity-40"
                      aria-label="Remove option"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={addOption}
                  className="flex items-center gap-1.5 rounded-full border border-leaf/40 bg-leaf/10 px-3 py-1.5 text-xs font-bold text-leaf transition hover:bg-leaf/20"
                >
                  <Plus className="h-3 w-3" /> Add option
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
            {editingId ? "Save changes" : "Create group"}
          </button>
        </form>
      )}
    </div>
  );
}
