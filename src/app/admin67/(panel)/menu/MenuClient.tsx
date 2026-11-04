"use client";

import Image from "next/image";
import { useMemo, useRef, useState, useTransition } from "react";
import {
  Check,
  ClipboardPaste,
  Eye,
  EyeOff,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { formatINR, type Category, type MenuItem } from "@/lib/dishes";
import { deleteDish, saveDish } from "./menu-actions";
import { setAllDishesAvailable, setDishAvailable } from "../status-actions";
import { getDishModifierGroupIds } from "../modifiers/actions";

type Msg = { ok: boolean; text: string } | null;
type Filter = "all" | "live" | "hidden";
type ModifierGroup = { id: string; name: string };

const empty = {
  name: "",
  price: "",
  description: "",
  category_id: "",
  tags: "",
  modifier_group_ids: "",
  is_veg: false,
  is_bestseller: false,
  is_available: true,
};

type AddOnRow = { name: string; price: string };

export default function MenuClient({
  items,
  cats,
  modifierGroups,
}: {
  items: MenuItem[];
  cats: Category[];
  modifierGroups: ModifierGroup[];
}) {
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [f, setF] = useState(empty);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [msg, setMsg] = useState<Msg>(null);
  const [pending, startTransition] = useTransition();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const fileRef = useRef<HTMLInputElement>(null);
  const pasteRef = useRef<HTMLDivElement>(null);
  const [selectedModifierIds, setSelectedModifierIds] = useState<string[]>([]);
  const [addOnRows, setAddOnRows] = useState<AddOnRow[]>([]);

  const liveCount = items.filter((i) => i.is_available).length;
  const hiddenCount = items.length - liveCount;

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((it) => {
      if (filter === "live" && !it.is_available) return false;
      if (filter === "hidden" && it.is_available) return false;
      if (q && !`${it.name} ${it.description}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [items, query, filter]);

  function openAdd() {
    setEditingId(null);
    setF({ ...empty });
    setAddOnRows([]);
    setSelectedModifierIds([]);
    setPhotoFile(null);
    setPhotoPreview(null);
    setMsg(null);
    setFormOpen(true);
  }

  async function openEdit(item: MenuItem) {
    setEditingId(item.id);
    setF({
      name: item.name,
      price: String(item.price_inr),
      description: item.description,
      category_id: item.category_id ?? "",
      tags: (item.tags ?? []).join(", "),
      modifier_group_ids: "",
      is_veg: item.is_veg,
      is_bestseller: item.is_bestseller,
      is_available: item.is_available,
    });
    setAddOnRows(
      (item.add_ons ?? []).map((a) => ({ name: a.name, price: String(a.price) }))
    );
    try {
      const ids = await getDishModifierGroupIds(item.id);
      setSelectedModifierIds(ids);
    } catch {
      setSelectedModifierIds([]);
    }
    setPhotoFile(null);
    setPhotoPreview(item.image_url);
    setMsg(null);
    setFormOpen(true);
  }

  function onPhoto(file: File | undefined) {
    if (!file) return;
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  }

  /** Dropped/pasted/selected image → sets the photo. Anything that is not an
   * already-small JPEG goes through the canvas shrink step first so it always
   * clears the 2MB storage cap (big AI PNGs and phone screenshots included). */
  async function acceptFile(file: File) {
    if (file.type === "image/jpeg" && file.size <= 1.8 * 1024 * 1024) {
      onPhoto(file);
      return;
    }
    if (!file.type.startsWith("image/")) return;
    const bitmap = await createImageBitmap(file);
    const max = 1200;
    const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
    const w = Math.round(bitmap.width * scale);
    const h = Math.round(bitmap.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(bitmap, 0, 0, w, h);
    bitmap.close();
    canvas.toBlob((out) => {
      if (!out) return;
      onPhoto(new File([out], "dish-photo.jpg", { type: "image/jpeg" }));
    }, "image/jpeg", 0.85);
  }

  /** Pull the first image out of a paste event's clipboard data. */
  function imageFrom(data: DataTransfer | null): File | null {
    if (!data) return null;
    for (const item of Array.from(data.items)) {
      if (item.kind === "file" && item.type.startsWith("image/")) {
        const f = item.getAsFile();
        if (f) return f;
      }
    }
    return Array.from(data.files).find((f) => f.type.startsWith("image/")) ?? null;
  }

  /** Ctrl+V inside the paste box. */
  async function onPasteBox(e: React.ClipboardEvent) {
    const file = imageFrom(e.clipboardData);
    if (!file) return;
    e.preventDefault();
    await acceptFile(file);
  }

  function onDropFile(e: React.DragEvent) {
    e.preventDefault();
    const file = imageFrom(e.dataTransfer);
    if (file) void acceptFile(file);
  }

  /** One-click: read the image straight from the clipboard. If the browser
   * refuses, focus the paste box so Ctrl+V works instead. */
  async function pasteFromClipboard() {
    try {
      if (!navigator.clipboard?.read) throw new Error("no api");
      const items = await navigator.clipboard.read();
      for (const item of items) {
        const type = Array.from(item.types).find((t) => t.startsWith("image/"));
        if (!type) continue;
        const blob = await item.getType(type);
        await acceptFile(new File([blob], "pasted-image", { type }));
        return;
      }
      setMsg({ ok: false, text: "No image in the clipboard — copy one first." });
    } catch {
      setMsg({ ok: false, text: "Straight paste blocked — click the box and press Ctrl+V." });
      pasteRef.current?.focus();
    }
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const fd = new FormData();
    if (editingId) fd.set("id", editingId);
    fd.set("name", f.name);
    fd.set("price", f.price);
    fd.set("description", f.description);
    fd.set("category_id", f.category_id);
    fd.set("tags", f.tags);
    fd.set(
      "addons",
      addOnRows
        .map((r) => `${r.name.trim()} | ${r.price.trim()}`)
        .filter((line) => !line.startsWith(" | "))
        .join("\n")
    );
    fd.set("modifier_group_ids", selectedModifierIds.join(","));
    if (f.is_veg) fd.set("is_veg", "on");
    if (f.is_bestseller) fd.set("is_bestseller", "on");
    if (!f.is_available) fd.set("is_available", "off");
    if (photoFile) fd.set("photo", photoFile);

    startTransition(async () => {
      const res = await saveDish(fd);
      if (!res.ok) {
        setMsg({ ok: false, text: res.error ?? "Save failed." });
        return;
      }
      setMsg({
        ok: true,
        text: editingId ? "Dish updated." : "Dish added to the menu.",
      });
      setFormOpen(false);
      setEditingId(null);
      setF(empty);
      setAddOnRows([]);
      setPhotoFile(null);
      setPhotoPreview(null);
    });
  }

  function remove(id: string, name: string) {
    if (!window.confirm(`Delete "${name}" from the menu?`)) return;
    startTransition(async () => {
      const res = await deleteDish(id);
      setMsg(
        res.ok
          ? { ok: true, text: "Dish deleted." }
          : { ok: false, text: res.error ?? "Delete failed." }
      );
    });
  }

  function flip(id: string, v: boolean, name: string) {
    startTransition(async () => {
      const res = await setDishAvailable(id, v);
      setMsg(
        res.ok
          ? { ok: true, text: `${name} is now ${v ? "live" : "hidden"}.` }
          : { ok: false, text: res.error ?? "Could not update the dish." }
      );
    });
  }

  function bulk(available: boolean) {
    if (
      !window.confirm(
        available
          ? "Make every dish live on the site?"
          : "Hide every dish from the site? Customers will not be able to order."
      )
    )
      return;
    startTransition(async () => {
      const res = await setAllDishesAvailable(available);
      setMsg(
        res.ok
          ? {
              ok: true,
              text: available ? "All dishes are live." : "All dishes are hidden.",
            }
          : { ok: false, text: res.error ?? "Could not update the menu." }
      );
    });
  }

  const inputCls =
    "w-full rounded-xl border border-cream/15 bg-night px-4 py-2.5 text-sm outline-none transition placeholder:text-sand/65 focus:border-gold/70";
  // Same look, but without w-full — inside a flex row the width must come
  // from flex-1 / fixed sizes or the browser collapses the name box.
  const addOnInputCls =
    "rounded-xl border border-cream/15 bg-night px-3 py-2.5 text-sm outline-none transition placeholder:text-sand/65 focus:border-gold/70";

  return (
    <div>
      {/* ── Toolbar ── */}
      <div className="flex flex-wrap items-center gap-3">
        <button
          onClick={openAdd}
          className="flex items-center gap-2 rounded-full bg-gold px-6 py-2.5 text-sm font-bold text-[#221809] transition hover:brightness-110"
        >
          <Plus className="h-4 w-4" strokeWidth={3} /> Add new dish
        </button>

        <span className="inline-flex items-center gap-2 rounded-full border border-leaf/40 bg-leaf/10 px-4 py-2 text-xs font-bold text-leaf">
          <Eye className="h-3.5 w-3.5" /> {liveCount} live
        </span>
        <span className="inline-flex items-center gap-2 rounded-full border border-cream/15 bg-card px-4 py-2 text-xs font-bold text-sand/85">
          <EyeOff className="h-3.5 w-3.5" /> {hiddenCount} hidden
        </span>

        <div className="ml-auto flex flex-wrap gap-2">
          <button
            onClick={() => bulk(true)}
            disabled={pending || hiddenCount === 0}
            className="rounded-full border border-leaf/40 px-4 py-2 text-xs font-bold text-leaf transition hover:bg-leaf/10 disabled:opacity-40"
          >
            Show all
          </button>
          <button
            onClick={() => bulk(false)}
            disabled={pending || liveCount === 0}
            className="rounded-full border border-chili/40 px-4 py-2 text-xs font-bold text-chili transition hover:bg-chili/10 disabled:opacity-40"
          >
            Hide all
          </button>
        </div>
      </div>

      {/* ── Filters ── */}
      <div className="mt-5 flex flex-col gap-3 sm:flex-row">
        <label className="flex flex-1 items-center gap-2.5 rounded-full border border-cream/15 bg-card px-5 py-2.5 focus-within:border-gold/60">
          <Search className="h-4 w-4 shrink-0 text-sand/90" />
          <span className="sr-only">Search dishes</span>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search dishes…"
            type="search"
            className="w-full bg-transparent text-sm outline-none placeholder:text-sand/65"
            maxLength={60}
          />
        </label>
        <div className="flex gap-2">
          {(
            [
              ["all", `All (${items.length})`],
              ["live", `Live (${liveCount})`],
              ["hidden", `Hidden (${hiddenCount})`],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              onClick={() => setFilter(k)}
              aria-pressed={filter === k}
              className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                filter === k
                  ? "bg-gold text-[#221809]"
                  : "border border-cream/15 bg-card text-sand/90 hover:text-cream"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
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

      {/* ── Editor ── */}
      {formOpen && (
        <form
          onSubmit={submit}
          className="mt-5 rounded-2xl border border-gold/30 bg-card p-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold">
              {editingId ? "Edit dish" : "New dish"}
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
            <label className="text-xs font-bold uppercase tracking-wider text-sand/85">
              Dish name
              <input
                value={f.name}
                maxLength={80}
                required
                onChange={(e) => setF({ ...f, name: e.target.value })}
                placeholder="e.g. Egg Chicken Bowl"
                className={`${inputCls} mt-1.5`}
              />
            </label>
            <label className="text-xs font-bold uppercase tracking-wider text-sand/85">
              Price (₹)
              <input
                value={f.price}
                required
                inputMode="numeric"
                onChange={(e) =>
                  setF({
                    ...f,
                    price: e.target.value.replace(/\D/g, "").slice(0, 4),
                  })
                }
                placeholder="149"
                className={`${inputCls} mt-1.5`}
              />
            </label>
            <label className="text-xs font-bold uppercase tracking-wider text-sand/85 sm:col-span-2">
              Description
              <textarea
                value={f.description}
                maxLength={500}
                rows={2}
                onChange={(e) => setF({ ...f, description: e.target.value })}
                placeholder="What makes it special?"
                className={`${inputCls} mt-1.5 resize-y`}
              />
            </label>
            <label className="text-xs font-bold uppercase tracking-wider text-sand/85">
              Category
              <select
                value={f.category_id}
                required
                onChange={(e) => setF({ ...f, category_id: e.target.value })}
                className={`${inputCls} mt-1.5`}
              >
                <option value="">— pick one —</option>
                {cats.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs font-bold uppercase tracking-wider text-sand/85">
              Custom tags (comma separated)
              <input
                value={f.tags}
                maxLength={160}
                onChange={(e) => setF({ ...f, tags: e.target.value })}
                placeholder="spicy, chef special"
                className={`${inputCls} mt-1.5`}
              />
            </label>
            <div className="text-xs font-bold uppercase tracking-wider text-sand/85 sm:col-span-2">
              Add-ons — guests tick these as extras when they add the dish
              <span className="mt-1.5 block space-y-2">
                {addOnRows.map((row, i) => (
                  <span key={i} className="flex items-center gap-2">
                    <input
                      value={row.name}
                      maxLength={40}
                      onChange={(e) =>
                        setAddOnRows((rows) =>
                          rows.map((r, j) =>
                            j === i ? { ...r, name: e.target.value } : r
                          )
                        )
                      }
                      placeholder="e.g. Extra Chicken"
                      className={`${addOnInputCls} min-w-0 flex-1 font-normal normal-case tracking-normal`}
                    />
                    <input
                      value={row.price}
                      inputMode="numeric"
                      maxLength={4}
                      onChange={(e) =>
                        setAddOnRows((rows) =>
                          rows.map((r, j) =>
                            j === i
                              ? { ...r, price: e.target.value.replace(/\D/g, "") }
                              : r
                          )
                        )
                      }
                      placeholder="₹20"
                      className={`${addOnInputCls} w-24 shrink-0 text-center font-normal normal-case tracking-normal`}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setAddOnRows((rows) => rows.filter((_, j) => j !== i))
                      }
                      className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-sand/90 transition hover:bg-chili/20 hover:text-chili"
                      aria-label={`Remove add-on ${row.name || i + 1}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </span>
                ))}
              </span>
              <button
                type="button"
                onClick={() =>
                  setAddOnRows((rows) =>
                    rows.length >= 6 ? rows : [...rows, { name: "", price: "" }]
                  )
                }
                disabled={addOnRows.length >= 6}
                className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-gold/50 px-4 py-2 text-[11px] font-bold normal-case tracking-normal text-gold transition hover:bg-gold/10 disabled:opacity-40"
              >
                <Plus className="h-3.5 w-3.5" />
                {addOnRows.length >= 6 ? "Max 6 add-ons" : "Add extra"}
              </button>
              <span className="mt-1.5 block text-[11px] font-medium normal-case text-sand/85">
                Up to 6 extras per dish, ₹0–₹500 each. They&apos;re charged on
                top of the dish price at checkout — leave empty for none.
              </span>
            </div>
            <label className="text-xs font-bold uppercase tracking-wider text-sand/85 sm:col-span-2">
              Modifier groups — customers pick from these when ordering.
            </label>
            <div className="mt-1.5 flex flex-wrap gap-2 sm:col-span-2">
              {modifierGroups.map((g) => {
                const selected = selectedModifierIds.includes(g.id);
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() =>
                      setSelectedModifierIds((prev) =>
                        prev.includes(g.id)
                          ? prev.filter((id) => id !== g.id)
                          : [...prev, g.id]
                      )
                    }
                    aria-pressed={selected}
                    className={`rounded-full border px-4 py-2 text-xs font-bold transition ${selected
                      ? "border-gold bg-gold/15 text-gold"
                      : "border-cream/15 text-sand/85"}`}
                  >
                    {selected ? "✓ " : ""}
                    {g.name}
                  </button>
                );
              })}
            </div>
            <div className="flex flex-wrap gap-2 sm:col-span-2">
              {(
                [
                  ["is_veg", "Veg", f.is_veg],
                  ["is_bestseller", "Bestseller", f.is_bestseller],
                  ["is_available", "Available", f.is_available],
                ] as const
              ).map(([k, label, v]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setF({ ...f, [k]: !v })}
                  aria-pressed={v}
                  className={`rounded-full border px-4 py-2 text-xs font-bold transition ${v ? "border-gold bg-gold/15 text-gold" : "border-cream/15 text-sand/85"}`}
                >
                  {v ? "✓ " : ""}
                  {label}
                </button>
              ))}
            </div>
            <div className="text-xs font-bold uppercase tracking-wider text-sand/85 sm:col-span-2">
              Photo (JPG/PNG/WebP)
              {editingId ? " — leave empty to keep current" : ""}
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => {
                  const fl = e.target.files?.[0];
                  if (fl) void acceptFile(fl);
                }}
                className="mt-1.5 block w-full text-sm text-sand/90 file:mr-3 file:rounded-full file:border-0 file:bg-gold file:px-4 file:py-2 file:text-xs file:font-bold file:text-[#221809]"
              />
            </div>
            <div
              ref={pasteRef}
              tabIndex={0}
              role="button"
              aria-label="Paste an image from the clipboard"
              onClick={pasteFromClipboard}
              onPaste={(e) => void onPasteBox(e)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={onDropFile}
              className="cursor-pointer rounded-xl border border-dashed border-gold/40 bg-gold/[0.04] px-4 py-3 text-xs font-medium text-sand/90 transition hover:border-gold/70 focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/40 sm:col-span-2"
            >
              <span className="flex flex-wrap items-center gap-2 normal-case tracking-normal">
                <ClipboardPaste className="h-4 w-4 shrink-0 text-gold" />
                <span>
                  Click here & press <kbd className="rounded border border-cream/20 bg-night px-1.5 py-0.5 font-mono text-[10px]">Ctrl</kbd>+<kbd className="rounded border border-cream/20 bg-night px-1.5 py-0.5 font-mono text-[10px]">V</kbd>{" "}
                  to paste an image — or drag &amp; drop one here
                </span>
              </span>
              <span className="mt-1 block pl-6 text-[11px] font-normal normal-case tracking-normal text-sand/85">
                Copied from anywhere — WhatsApp, ChatGPT, screenshots. Big images
                auto-shrink before upload.
              </span>
            </div>
            {photoPreview && (
              <div className="relative h-28 w-40 overflow-hidden rounded-xl border border-cream/15 sm:col-span-2">
                <Image
                  src={photoPreview}
                  alt="Dish preview"
                  fill
                  className="object-cover"
                  unoptimized={photoPreview.startsWith("blob:")}
                />
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={pending}
            className="mt-4 flex items-center gap-2 rounded-full bg-gold px-7 py-3 text-sm font-bold text-[#221809] transition hover:brightness-110 disabled:opacity-60"
          >
            {pending && <Loader2 className="h-4 w-4 animate-spin" />}
            {editingId ? "Save changes" : "Add to menu"}
          </button>
        </form>
      )}

      {/* ── List ── */}
      <ul className="mt-5 space-y-2.5">
        {visible.map((it) => (
          <li
            key={it.id}
            className={`flex items-center gap-3 rounded-2xl border p-3 transition ${
              it.is_available
                ? "border-cream/10 bg-card"
                : "border-cream/5 bg-card/50"
            }`}
          >
            <span className="relative grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-xl bg-coal">
              {it.image_url ? (
                <Image
                  src={it.image_url}
                  alt={it.name}
                  fill
                  sizes="48px"
                  className="object-cover"
                />
              ) : (
                <span className="font-display text-xl font-black text-gold/70">
                  {it.name.charAt(0)}
                </span>
              )}
              {!it.is_available && (
                <span className="absolute inset-0 grid place-items-center bg-night/70 text-[10px] font-black uppercase tracking-wider text-sand">
                  Hidden
                </span>
              )}
            </span>

            <div className="min-w-0 flex-1">
              <p
                className={`truncate text-sm font-bold ${it.is_available ? "" : "text-sand/85"}`}
              >
                {it.name}
              </p>
              <p className="text-xs text-sand/90">
                {formatINR(it.price_inr)}
                {(it.tags ?? []).length > 0 && ` · ${(it.tags ?? []).join(", ")}`}
                {(it.add_ons ?? []).length > 0 &&
                  ` · + ${(it.add_ons ?? []).map((a) => a.name).join(", ")}`}
              </p>
            </div>

            {/* availability switch */}
            <button
              type="button"
              role="switch"
              aria-checked={it.is_available}
              aria-label={`${it.name} — currently ${it.is_available ? "live" : "hidden"}`}
              title={it.is_available ? "Live — tap to hide" : "Hidden — tap to show"}
              onClick={() => flip(it.id, !it.is_available, it.name)}
              disabled={pending}
              className={`relative h-6 w-11 shrink-0 rounded-full transition disabled:opacity-60 ${
                it.is_available ? "bg-leaf" : "bg-cream/25"
              }`}
            >
              <span
                className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${
                  it.is_available ? "left-[22px]" : "left-0.5"
                }`}
              />
            </button>

            <button
              onClick={() => openEdit(it)}
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-cream/5 transition hover:bg-cream/10"
              aria-label={`Edit ${it.name}`}
            >
              <Pencil className="h-4 w-4" />
            </button>
            <button
              onClick={() => remove(it.id, it.name)}
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-sand/90 transition hover:bg-chili/20 hover:text-chili"
              aria-label={`Delete ${it.name}`}
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </li>
        ))}
        {visible.length === 0 && (
          <li className="rounded-2xl border border-dashed border-cream/15 p-10 text-center text-sm text-sand/85">
            {items.length === 0
              ? "No dishes yet — add your first one above."
              : "No dishes match that filter."}
          </li>
        )}
      </ul>
    </div>
  );
}
