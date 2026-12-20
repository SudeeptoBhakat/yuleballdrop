import type { WishlistInput, WishlistItem } from '@/types';
import {
  getWishlist,
  mapWishlistStringsToItems,
  saveWishlist,
} from '../api';

function indexFromItemId(itemId: string): number {
  const match = /^wish-(\d+)$/.exec(itemId);
  return match ? Number(match[1]) : -1;
}

/** Private wishlist endpoints — always scoped to the authenticated caller. */
export const wishlistApi = {
  async getFull(exchangeId: string): Promise<{ items: WishlistItem[]; notes: string }> {
    const data = await getWishlist(exchangeId);
    return {
      items: mapWishlistStringsToItems(data.items, data.updatedAt),
      notes: data.notes ?? '',
    };
  },

  async list(exchangeId: string): Promise<WishlistItem[]> {
    const data = await getWishlist(exchangeId);
    return mapWishlistStringsToItems(data.items, data.updatedAt);
  },

  async saveAll(exchangeId: string, items: string[], notes?: string): Promise<{ items: WishlistItem[]; notes: string }> {
    const cleaned = items.map((item) => item.trim()).filter(Boolean);
    const trimmedNotes = notes?.trim() ?? '';
    await saveWishlist(exchangeId, {
      items: cleaned,
      notes: trimmedNotes,
    });
    return {
      items: mapWishlistStringsToItems(cleaned),
      notes: trimmedNotes,
    };
  },

  async create(exchangeId: string, input: WishlistInput): Promise<WishlistItem> {
    const current = await getWishlist(exchangeId);
    const nextItems = [...current.items, input.name.trim()];
    const nextNotes = input.description?.trim() || current.notes || '';
    await saveWishlist(exchangeId, { items: nextItems, notes: nextNotes });
    const mapped = mapWishlistStringsToItems(nextItems);
    return mapped[mapped.length - 1];
  },

  async update(exchangeId: string, itemId: string, input: Partial<WishlistInput>): Promise<WishlistItem> {
    const current = await getWishlist(exchangeId);
    const idx = indexFromItemId(itemId);
    const nextItems = current.items.map((item, i) =>
      i === idx && input.name ? input.name.trim() : item,
    );
    const nextNotes = input.description !== undefined ? input.description.trim() : (current.notes ?? '');
    await saveWishlist(exchangeId, { items: nextItems, notes: nextNotes });
    const mapped = mapWishlistStringsToItems(nextItems);
    return mapped[idx >= 0 && idx < mapped.length ? idx : 0];
  },

  async remove(exchangeId: string, itemId: string): Promise<void> {
    const current = await getWishlist(exchangeId);
    const idx = indexFromItemId(itemId);
    const nextItems = idx >= 0 ? current.items.filter((_, i) => i !== idx) : current.items;
    await saveWishlist(exchangeId, { items: nextItems, notes: current.notes ?? '' });
  },
};
