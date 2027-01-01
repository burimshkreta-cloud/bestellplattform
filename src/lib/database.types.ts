export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      audit_log: {
        Row: {
          action: string
          actor: string | null
          created_at: string
          data: NonNullable<Json>
          entity: string | null
          entity_id: string | null
          id: number
          restaurant_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor?: string | null
          created_at?: string
          data?: NonNullable<Json>
          entity?: string | null
          entity_id?: string | null
          id?: never
          restaurant_id?: string | null
        }
        Update: {
          action?: string
          actor?: string | null
          created_at?: string
          data?: NonNullable<Json>
          entity?: string | null
          entity_id?: string | null
          id?: never
          restaurant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_log_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      closures: {
        Row: {
          date: string
          id: string
          open_override: boolean
          reason: string | null
          restaurant_id: string
        }
        ComputedFields: never
        Insert: {
          date: string
          id?: string
          open_override?: boolean
          reason?: string | null
          restaurant_id: string
        }
        Update: {
          date?: string
          id?: string
          open_override?: boolean
          reason?: string | null
          restaurant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "closures_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      customers: {
        Row: {
          created_at: string
          email: string | null
          id: string
          last_city: string | null
          last_order_at: string | null
          last_street: string | null
          last_zip: string | null
          last_zone_id: string | null
          name: string | null
          notes: string | null
          order_count: number
          phone: string
          restaurant_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          id?: string
          last_city?: string | null
          last_order_at?: string | null
          last_street?: string | null
          last_zip?: string | null
          last_zone_id?: string | null
          name?: string | null
          notes?: string | null
          order_count?: number
          phone: string
          restaurant_id: string
        }
        Update: {
          created_at?: string
          email?: string | null
          id?: string
          last_city?: string | null
          last_order_at?: string | null
          last_street?: string | null
          last_zip?: string | null
          last_zone_id?: string | null
          name?: string | null
          notes?: string | null
          order_count?: number
          phone?: string
          restaurant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "customers_last_zone_id_fkey"
            columns: ["last_zone_id"]
            isOneToOne: false
            referencedRelation: "delivery_zones"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customers_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      delivery_zones: {
        Row: {
          active: boolean
          extra_minutes: number
          fee_cents: number
          id: string
          min_order_cents: number
          name: string
          restaurant_id: string
          sort: number
          zip_codes: string[]
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          extra_minutes?: number
          fee_cents?: number
          id?: string
          min_order_cents?: number
          name: string
          restaurant_id: string
          sort?: number
          zip_codes?: string[]
        }
        Update: {
          active?: boolean
          extra_minutes?: number
          fee_cents?: number
          id?: string
          min_order_cents?: number
          name?: string
          restaurant_id?: string
          sort?: number
          zip_codes?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "delivery_zones_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      driver_positions: {
        Row: {
          accuracy: number | null
          heading: number | null
          lat: number
          lng: number
          restaurant_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          accuracy?: number | null
          heading?: number | null
          lat: number
          lng: number
          restaurant_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          accuracy?: number | null
          heading?: number | null
          lat?: number
          lng?: number
          restaurant_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "driver_positions_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      item_modifier_groups: {
        Row: {
          group_id: string
          item_id: string
          restaurant_id: string
          sort: number
        }
        ComputedFields: never
        Insert: {
          group_id: string
          item_id: string
          restaurant_id: string
          sort?: number
        }
        Update: {
          group_id?: string
          item_id?: string
          restaurant_id?: string
          sort?: number
        }
        Relationships: [
          {
            foreignKeyName: "item_modifier_groups_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "modifier_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "item_modifier_groups_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "menu_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "item_modifier_groups_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      memberships: {
        Row: {
          created_at: string
          display_name: string | null
          id: string
          restaurant_id: string
          role: Database["public"]["Enums"]["member_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string | null
          id?: string
          restaurant_id: string
          role: Database["public"]["Enums"]["member_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          display_name?: string | null
          id?: string
          restaurant_id?: string
          role?: Database["public"]["Enums"]["member_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "memberships_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      menu_categories: {
        Row: {
          active: boolean
          counts_toward_minimum: boolean
          description: string | null
          id: string
          name: string
          restaurant_id: string
          sort: number
          station: Database["public"]["Enums"]["station"]
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          counts_toward_minimum?: boolean
          description?: string | null
          id?: string
          name: string
          restaurant_id: string
          sort?: number
          station?: Database["public"]["Enums"]["station"]
        }
        Update: {
          active?: boolean
          counts_toward_minimum?: boolean
          description?: string | null
          id?: string
          name?: string
          restaurant_id?: string
          sort?: number
          station?: Database["public"]["Enums"]["station"]
        }
        Relationships: [
          {
            foreignKeyName: "menu_categories_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      menu_items: {
        Row: {
          active: boolean
          additives: string[]
          allergens: string[]
          available_for: Database["public"]["Enums"]["fulfillment"][]
          category_id: string
          content_amount: number | null
          content_unit: string | null
          deposit_cents: number
          deposit_type: string | null
          description: string | null
          id: string
          image_url: string | null
          is_available: boolean
          is_popular: boolean
          name: string
          number: string
          price_cents: number
          restaurant_id: string
          sort: number
          station: Database["public"]["Enums"]["station"] | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          additives?: string[]
          allergens?: string[]
          available_for?: Database["public"]["Enums"]["fulfillment"][]
          category_id: string
          content_amount?: number | null
          content_unit?: string | null
          deposit_cents?: number
          deposit_type?: string | null
          description?: string | null
          id?: string
          image_url?: string | null
          is_available?: boolean
          is_popular?: boolean
          name: string
          number: string
          price_cents: number
          restaurant_id: string
          sort?: number
          station?: Database["public"]["Enums"]["station"] | null
          updated_at?: string
        }
        Update: {
          active?: boolean
          additives?: string[]
          allergens?: string[]
          available_for?: Database["public"]["Enums"]["fulfillment"][]
          category_id?: string
          content_amount?: number | null
          content_unit?: string | null
          deposit_cents?: number
          deposit_type?: string | null
          description?: string | null
          id?: string
          image_url?: string | null
          is_available?: boolean
          is_popular?: boolean
          name?: string
          number?: string
          price_cents?: number
          restaurant_id?: string
          sort?: number
          station?: Database["public"]["Enums"]["station"] | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "menu_items_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "menu_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "menu_items_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      modifier_groups: {
        Row: {
          free_selections: number
          id: string
          internal_name: string | null
          kind: Database["public"]["Enums"]["modifier_kind"]
          max_select: number | null
          min_select: number
          name: string
          restaurant_id: string
          sort: number
        }
        ComputedFields: never
        Insert: {
          free_selections?: number
          id?: string
          internal_name?: string | null
          kind?: Database["public"]["Enums"]["modifier_kind"]
          max_select?: number | null
          min_select?: number
          name: string
          restaurant_id: string
          sort?: number
        }
        Update: {
          free_selections?: number
          id?: string
          internal_name?: string | null
          kind?: Database["public"]["Enums"]["modifier_kind"]
          max_select?: number | null
          min_select?: number
          name?: string
          restaurant_id?: string
          sort?: number
        }
        Relationships: [
          {
            foreignKeyName: "modifier_groups_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      modifier_options: {
        Row: {
          group_id: string
          id: string
          is_available: boolean
          is_default: boolean
          name: string
          price_cents: number
          restaurant_id: string
          sort: number
        }
        ComputedFields: never
        Insert: {
          group_id: string
          id?: string
          is_available?: boolean
          is_default?: boolean
          name: string
          price_cents?: number
          restaurant_id: string
          sort?: number
        }
        Update: {
          group_id?: string
          id?: string
          is_available?: boolean
          is_default?: boolean
          name?: string
          price_cents?: number
          restaurant_id?: string
          sort?: number
        }
        Relationships: [
          {
            foreignKeyName: "modifier_options_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "modifier_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "modifier_options_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      opening_hours: {
        Row: {
          closes: string
          id: string
          kind: string
          opens: string
          restaurant_id: string
          weekday: number
        }
        ComputedFields: never
        Insert: {
          closes: string
          id?: string
          kind: string
          opens: string
          restaurant_id: string
          weekday: number
        }
        Update: {
          closes?: string
          id?: string
          kind?: string
          opens?: string
          restaurant_id?: string
          weekday?: number
        }
        Relationships: [
          {
            foreignKeyName: "opening_hours_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      order_counters: {
        Row: {
          day: string
          last: number
          restaurant_id: string
        }
        ComputedFields: never
        Insert: {
          day: string
          last?: number
          restaurant_id: string
        }
        Update: {
          day?: string
          last?: number
          restaurant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_counters_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      order_events: {
        Row: {
          actor: string | null
          created_at: string
          from_status: Database["public"]["Enums"]["order_status"] | null
          id: number
          meta: NonNullable<Json>
          order_id: string
          restaurant_id: string
          to_status: Database["public"]["Enums"]["order_status"]
        }
        ComputedFields: never
        Insert: {
          actor?: string | null
          created_at?: string
          from_status?: Database["public"]["Enums"]["order_status"] | null
          id?: never
          meta?: NonNullable<Json>
          order_id: string
          restaurant_id: string
          to_status: Database["public"]["Enums"]["order_status"]
        }
        Update: {
          actor?: string | null
          created_at?: string
          from_status?: Database["public"]["Enums"]["order_status"] | null
          id?: never
          meta?: NonNullable<Json>
          order_id?: string
          restaurant_id?: string
          to_status?: Database["public"]["Enums"]["order_status"]
        }
        Relationships: [
          {
            foreignKeyName: "order_events_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_events_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          category_name: string | null
          counts_toward_minimum: boolean
          deposit_cents: number
          done_at: string | null
          id: string
          menu_item_id: string | null
          modifiers: NonNullable<Json>
          name: string
          note: string | null
          number: string
          order_id: string
          quantity: number
          restaurant_id: string
          sort: number
          station: Database["public"]["Enums"]["station"]
          unit_price_cents: number
        }
        ComputedFields: never
        Insert: {
          category_name?: string | null
          counts_toward_minimum?: boolean
          deposit_cents?: number
          done_at?: string | null
          id?: string
          menu_item_id?: string | null
          modifiers?: NonNullable<Json>
          name: string
          note?: string | null
          number: string
          order_id: string
          quantity: number
          restaurant_id: string
          sort?: number
          station: Database["public"]["Enums"]["station"]
          unit_price_cents: number
        }
        Update: {
          category_name?: string | null
          counts_toward_minimum?: boolean
          deposit_cents?: number
          done_at?: string | null
          id?: string
          menu_item_id?: string | null
          modifiers?: NonNullable<Json>
          name?: string
          note?: string | null
          number?: string
          order_id?: string
          quantity?: number
          restaurant_id?: string
          sort?: number
          station?: Database["public"]["Enums"]["station"]
          unit_price_cents?: number
        }
        Relationships: [
          {
            foreignKeyName: "order_items_menu_item_id_fkey"
            columns: ["menu_item_id"]
            isOneToOne: false
            referencedRelation: "menu_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          accepted_at: string | null
          business_day: string
          cancel_reason: string | null
          cancelled_at: string | null
          completed_at: string | null
          created_at: string
          created_by: string | null
          customer_email: string | null
          customer_id: string | null
          customer_name: string | null
          customer_phone: string | null
          delivery_city: string | null
          delivery_fee_cents: number
          delivery_street: string | null
          delivery_zip: string | null
          deposit_cents: number
          driver_id: string | null
          fulfillment: Database["public"]["Enums"]["fulfillment"]
          id: string
          idempotency_key: string | null
          note: string | null
          number: number
          out_for_delivery_at: string | null
          payment_method: Database["public"]["Enums"]["payment_method"]
          payment_status: Database["public"]["Enums"]["payment_status"]
          promised_at: string | null
          ready_at: string | null
          received_at: string | null
          restaurant_id: string
          scheduled_for: string | null
          source: Database["public"]["Enums"]["order_source"]
          status: Database["public"]["Enums"]["order_status"]
          stripe_checkout_session_id: string | null
          stripe_payment_intent_id: string | null
          subtotal_cents: number
          total_cents: number
          tracking_token: string
          updated_at: string
          zone_id: string | null
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          business_day: string
          cancel_reason?: string | null
          cancelled_at?: string | null
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          customer_email?: string | null
          customer_id?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          delivery_city?: string | null
          delivery_fee_cents?: number
          delivery_street?: string | null
          delivery_zip?: string | null
          deposit_cents?: number
          driver_id?: string | null
          fulfillment: Database["public"]["Enums"]["fulfillment"]
          id?: string
          idempotency_key?: string | null
          note?: string | null
          number: number
          out_for_delivery_at?: string | null
          payment_method: Database["public"]["Enums"]["payment_method"]
          payment_status?: Database["public"]["Enums"]["payment_status"]
          promised_at?: string | null
          ready_at?: string | null
          received_at?: string | null
          restaurant_id: string
          scheduled_for?: string | null
          source: Database["public"]["Enums"]["order_source"]
          status: Database["public"]["Enums"]["order_status"]
          stripe_checkout_session_id?: string | null
          stripe_payment_intent_id?: string | null
          subtotal_cents: number
          total_cents: number
          tracking_token?: string
          updated_at?: string
          zone_id?: string | null
        }
        Update: {
          accepted_at?: string | null
          business_day?: string
          cancel_reason?: string | null
          cancelled_at?: string | null
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          customer_email?: string | null
          customer_id?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          delivery_city?: string | null
          delivery_fee_cents?: number
          delivery_street?: string | null
          delivery_zip?: string | null
          deposit_cents?: number
          driver_id?: string | null
          fulfillment?: Database["public"]["Enums"]["fulfillment"]
          id?: string
          idempotency_key?: string | null
          note?: string | null
          number?: number
          out_for_delivery_at?: string | null
          payment_method?: Database["public"]["Enums"]["payment_method"]
          payment_status?: Database["public"]["Enums"]["payment_status"]
          promised_at?: string | null
          ready_at?: string | null
          received_at?: string | null
          restaurant_id?: string
          scheduled_for?: string | null
          source?: Database["public"]["Enums"]["order_source"]
          status?: Database["public"]["Enums"]["order_status"]
          stripe_checkout_session_id?: string | null
          stripe_payment_intent_id?: string | null
          subtotal_cents?: number
          total_cents?: number
          tracking_token?: string
          updated_at?: string
          zone_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "orders_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: false
            referencedRelation: "memberships"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_zone_id_fkey"
            columns: ["zone_id"]
            isOneToOne: false
            referencedRelation: "delivery_zones"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_admins: {
        Row: {
          user_id: string
        }
        ComputedFields: never
        Insert: {
          user_id: string
        }
        Update: {
          user_id?: string
        }
        Relationships: []
      }
      rate_hits: {
        Row: {
          at: string
          key: string
        }
        ComputedFields: never
        Insert: {
          at?: string
          key: string
        }
        Update: {
          at?: string
          key?: string
        }
        Relationships: []
      }
      restaurants: {
        Row: {
          accepting_orders: boolean
          auto_reject_minutes: number
          brand_color: string
          city: string | null
          created_at: string
          custom_domain: string | null
          delivery_enabled: boolean
          delivery_minutes: number[]
          dine_in_enabled: boolean
          display_token: string
          email: string | null
          facebook_url: string | null
          google_maps_url: string | null
          house_hours: NonNullable<Json>
          id: string
          impressum: string | null
          instagram_url: string | null
          kitchen_lead_minutes: number
          last_order_buffer_minutes: number
          legal_name: string | null
          logo_url: string | null
          name: string
          pause_reason: string | null
          pause_until: string | null
          pay_card_on_site: boolean
          pay_cash: boolean
          pay_online: boolean
          phone: string | null
          pickup_enabled: boolean
          pickup_minutes: number[]
          privacy: string | null
          setup_complete: boolean
          slug: string
          status: string
          street: string | null
          stripe_account_id: string | null
          stripe_charges_enabled: boolean
          tagline: string | null
          tiktok_url: string | null
          timezone: string
          trial_ends_at: string
          updated_at: string
          website_url: string | null
          zip: string | null
        }
        ComputedFields: never
        Insert: {
          accepting_orders?: boolean
          auto_reject_minutes?: number
          brand_color?: string
          city?: string | null
          created_at?: string
          custom_domain?: string | null
          delivery_enabled?: boolean
          delivery_minutes?: number[]
          dine_in_enabled?: boolean
          display_token?: string
          email?: string | null
          facebook_url?: string | null
          google_maps_url?: string | null
          house_hours?: NonNullable<Json>
          id?: string
          impressum?: string | null
          instagram_url?: string | null
          kitchen_lead_minutes?: number
          last_order_buffer_minutes?: number
          legal_name?: string | null
          logo_url?: string | null
          name: string
          pause_reason?: string | null
          pause_until?: string | null
          pay_card_on_site?: boolean
          pay_cash?: boolean
          pay_online?: boolean
          phone?: string | null
          pickup_enabled?: boolean
          pickup_minutes?: number[]
          privacy?: string | null
          setup_complete?: boolean
          slug: string
          status?: string
          street?: string | null
          stripe_account_id?: string | null
          stripe_charges_enabled?: boolean
          tagline?: string | null
          tiktok_url?: string | null
          timezone?: string
          trial_ends_at?: string
          updated_at?: string
          website_url?: string | null
          zip?: string | null
        }
        Update: {
          accepting_orders?: boolean
          auto_reject_minutes?: number
          brand_color?: string
          city?: string | null
          created_at?: string
          custom_domain?: string | null
          delivery_enabled?: boolean
          delivery_minutes?: number[]
          dine_in_enabled?: boolean
          display_token?: string
          email?: string | null
          facebook_url?: string | null
          google_maps_url?: string | null
          house_hours?: NonNullable<Json>
          id?: string
          impressum?: string | null
          instagram_url?: string | null
          kitchen_lead_minutes?: number
          last_order_buffer_minutes?: number
          legal_name?: string | null
          logo_url?: string | null
          name?: string
          pause_reason?: string | null
          pause_until?: string | null
          pay_card_on_site?: boolean
          pay_cash?: boolean
          pay_online?: boolean
          phone?: string | null
          pickup_enabled?: boolean
          pickup_minutes?: number[]
          privacy?: string | null
          setup_complete?: boolean
          slug?: string
          status?: string
          street?: string | null
          stripe_account_id?: string | null
          stripe_charges_enabled?: boolean
          tagline?: string | null
          tiktok_url?: string | null
          timezone?: string
          trial_ends_at?: string
          updated_at?: string
          website_url?: string | null
          zip?: string | null
        }
        Relationships: []
      }
      stripe_events: {
        Row: {
          created_at: string
          id: string
          type: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id: string
          type?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          type?: string | null
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          cancel_at_period_end: boolean
          current_period_end: string | null
          price_id: string | null
          restaurant_id: string
          status: string | null
          stripe_customer_id: string | null
          stripe_subscription_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cancel_at_period_end?: boolean
          current_period_end?: string | null
          price_id?: string | null
          restaurant_id: string
          status?: string | null
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string
        }
        Update: {
          cancel_at_period_end?: boolean
          current_period_end?: string | null
          price_id?: string | null
          restaurant_id?: string
          status?: string | null
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: true
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      assign_driver: {
        Args: { p_driver: string; p_order: string }
        Returns: undefined
      }
      create_order: {
        Args: { p: Json }
        Returns: {
          accepted_at: string | null
          business_day: string
          cancel_reason: string | null
          cancelled_at: string | null
          completed_at: string | null
          created_at: string
          created_by: string | null
          customer_email: string | null
          customer_id: string | null
          customer_name: string | null
          customer_phone: string | null
          delivery_city: string | null
          delivery_fee_cents: number
          delivery_street: string | null
          delivery_zip: string | null
          deposit_cents: number
          driver_id: string | null
          fulfillment: Database["public"]["Enums"]["fulfillment"]
          id: string
          idempotency_key: string | null
          note: string | null
          number: number
          out_for_delivery_at: string | null
          payment_method: Database["public"]["Enums"]["payment_method"]
          payment_status: Database["public"]["Enums"]["payment_status"]
          promised_at: string | null
          ready_at: string | null
          received_at: string | null
          restaurant_id: string
          scheduled_for: string | null
          source: Database["public"]["Enums"]["order_source"]
          status: Database["public"]["Enums"]["order_status"]
          stripe_checkout_session_id: string | null
          stripe_payment_intent_id: string | null
          subtotal_cents: number
          total_cents: number
          tracking_token: string
          updated_at: string
          zone_id: string | null
        }
        SetofOptions: {
          from: "*"
          to: "orders"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      has_role: {
        Args: {
          rid: string
          roles?: Database["public"]["Enums"]["member_role"][]
        }
        Returns: boolean
      }
      housekeeping: { Args: Record<PropertyKey, never>; Returns: undefined }
      is_platform_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      mark_paid: {
        Args: { p_order: string; p_paid: boolean }
        Returns: undefined
      }
      my_membership_id: { Args: { rid: string }; Returns: string }
      set_accepting_orders: {
        Args: {
          p_accepting: boolean
          p_minutes?: number
          p_reason?: string
          p_restaurant: string
        }
        Returns: undefined
      }
      set_item_available: {
        Args: { p_available: boolean; p_item: string }
        Returns: undefined
      }
      set_item_done: {
        Args: { p_done: boolean; p_item: string }
        Returns: undefined
      }
      set_station_done: {
        Args: {
          p_order: string
          p_station: Database["public"]["Enums"]["station"]
        }
        Returns: undefined
      }
      transition_order: {
        Args: {
          p_meta?: Json
          p_order: string
          p_to: Database["public"]["Enums"]["order_status"]
        }
        Returns: {
          accepted_at: string | null
          business_day: string
          cancel_reason: string | null
          cancelled_at: string | null
          completed_at: string | null
          created_at: string
          created_by: string | null
          customer_email: string | null
          customer_id: string | null
          customer_name: string | null
          customer_phone: string | null
          delivery_city: string | null
          delivery_fee_cents: number
          delivery_street: string | null
          delivery_zip: string | null
          deposit_cents: number
          driver_id: string | null
          fulfillment: Database["public"]["Enums"]["fulfillment"]
          id: string
          idempotency_key: string | null
          note: string | null
          number: number
          out_for_delivery_at: string | null
          payment_method: Database["public"]["Enums"]["payment_method"]
          payment_status: Database["public"]["Enums"]["payment_status"]
          promised_at: string | null
          ready_at: string | null
          received_at: string | null
          restaurant_id: string
          scheduled_for: string | null
          source: Database["public"]["Enums"]["order_source"]
          status: Database["public"]["Enums"]["order_status"]
          stripe_checkout_session_id: string | null
          stripe_payment_intent_id: string | null
          subtotal_cents: number
          total_cents: number
          tracking_token: string
          updated_at: string
          zone_id: string | null
        }
        SetofOptions: {
          from: "*"
          to: "orders"
          isOneToOne: true
          isSetofReturn: false
        }
      }
    }
    Enums: {
      fulfillment: "pickup" | "delivery" | "dine_in"
      member_role: "owner" | "manager" | "staff" | "kitchen" | "driver"
      modifier_kind: "single" | "multi" | "remove"
      order_source: "online" | "counter" | "phone"
      order_status:
        | "awaiting_payment"
        | "received"
        | "accepted"
        | "ready"
        | "out_for_delivery"
        | "completed"
        | "rejected"
        | "cancelled"
      payment_method: "cash" | "card_on_site" | "online"
      payment_status: "open" | "pending" | "paid" | "refund_due" | "refunded"
      station: "grill" | "pizza" | "kitchen" | "counter"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      fulfillment: ["pickup", "delivery", "dine_in"],
      member_role: ["owner", "manager", "staff", "kitchen", "driver"],
      modifier_kind: ["single", "multi", "remove"],
      order_source: ["online", "counter", "phone"],
      order_status: [
        "awaiting_payment",
        "received",
        "accepted",
        "ready",
        "out_for_delivery",
        "completed",
        "rejected",
        "cancelled",
      ],
      payment_method: ["cash", "card_on_site", "online"],
      payment_status: ["open", "pending", "paid", "refund_due", "refunded"],
      station: ["grill", "pizza", "kitchen", "counter"],
    },
  },
} as const

