import type { Database, Tables } from '@/lib/database.types';
export type Enums = Database['public']['Enums'];
export type Restaurant = Tables<'restaurants'>;
export type MenuItem = Tables<'menu_items'>;
export type MenuCategory = Tables<'menu_categories'>;
export type ModifierGroup = Tables<'modifier_groups'>;
export type ModifierOption = Tables<'modifier_options'>;
export type DeliveryZone = Tables<'delivery_zones'>;
export type OpeningHour = Tables<'opening_hours'>;
export type Closure = Tables<'closures'>;
export type Order = Tables<'orders'>;
export type OrderItem = Tables<'order_items'>;
export type Membership = Tables<'memberships'>;
export type Role = Enums['member_role'];
export type Station = Enums['station'];
export type Fulfillment = Enums['fulfillment'];
export type OrderStatus = Enums['order_status'];
export type PaymentMethod = Enums['payment_method'];

/** Modifier snapshot stored on order_items.modifiers */
export type ModifierSnapshot = { group: string; option: string; kind: Enums['modifier_kind']; price_cents: number };
