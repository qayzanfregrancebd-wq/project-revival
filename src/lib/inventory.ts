import type { SupabaseClient } from "@supabase/supabase-js";

// The generated database types do not list these functions until Lovable regenerates them.
type Rpc = (
  fn: string,
  args?: Record<string, unknown>,
) => PromiseLike<{ data: unknown; error: { message: string } | null }>;
const call = async (db: unknown, fn: string, args?: Record<string, unknown>) => {
  const client = db as SupabaseClient;
  const { data, error } = await (client.rpc.bind(client) as unknown as Rpc)(fn, args);
  if (error) throw new Error(error.message);
  return data;
};

export async function sellableStock(db: unknown): Promise<Map<string, number>> {
  const rows = (await call(db, "sellable_stock")) as { product_id: string; sellable_ml: number }[];
  return new Map(rows.map((r) => [r.product_id, r.sellable_ml]));
}

export interface InventoryRow {
  product_id: string;
  name: string;
  physical_ml: number;
  reserve_ml: number;
  sizes: number[];
  sold_ml: number;
  decanted_ml: number;
  waiting_ml: number;
}
export const adminInventory = async (db: unknown) =>
  (await call(db, "admin_inventory")) as InventoryRow[];
export const restock = (db: unknown, id: string, bottleMl: number, bottles: number, note: string) =>
  call(db, "inventory_restock", {
    _product_id: id,
    _bottle_ml: bottleMl,
    _bottles: bottles,
    _note: note,
  });
export const adjustStock = (db: unknown, id: string, physicalMl: number, note: string) =>
  call(db, "inventory_adjust", { _product_id: id, _physical_ml: physicalMl, _note: note });
export const setReserve = (db: unknown, id: string, reserveMl: number) =>
  call(db, "inventory_set_reserve", { _product_id: id, _reserve_ml: reserveMl });
