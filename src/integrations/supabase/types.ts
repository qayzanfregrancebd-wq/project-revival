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
      media: {
        Row: {
          bucket: string
          content_type: string
          created_at: string
          folder: string
          id: string
          name: string
          path: string
          size_bytes: number
          url: string
        }
        ComputedFields: never
        Insert: {
          bucket?: string
          content_type?: string
          created_at?: string
          folder?: string
          id?: string
          name: string
          path: string
          size_bytes?: number
          url: string
        }
        Update: {
          bucket?: string
          content_type?: string
          created_at?: string
          folder?: string
          id?: string
          name?: string
          path?: string
          size_bytes?: number
          url?: string
        }
        Relationships: []
      }
      newsletter_subscribers: {
        Row: {
          created_at: string
          email: string
          id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
        }
        Relationships: []
      }
      offer_products: {
        Row: {
          offer_id: string
          product_id: string
        }
        ComputedFields: never
        Insert: {
          offer_id: string
          product_id: string
        }
        Update: {
          offer_id?: string
          product_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "offer_products_offer_id_fkey"
            columns: ["offer_id"]
            isOneToOne: false
            referencedRelation: "offers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "offer_products_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      offer_posters: {
        Row: { created_at: string; id: string; image_url: string; is_active: boolean; title: string }
        Insert: { created_at?: string; id?: string; image_url: string; is_active?: boolean; title?: string }
        Update: { created_at?: string; id?: string; image_url?: string; is_active?: boolean; title?: string }
        Relationships: []
      }
      offers: {
        Row: {
          link_url: string | null
          poster_alt: string
          poster_order: number
          poster_url: string | null
          coupon_code: string | null
          created_at: string
          description: string
          discount_type: string
          discount_value: number
          ends_at: string | null
          id: string
          is_active: boolean
          is_sample: boolean
          min_order_amount: number
          offer_type: string
          starts_at: string
          title: string
        }
        ComputedFields: never
        Insert: {
          link_url?: string | null
          poster_alt?: string
          poster_order?: number
          poster_url?: string | null
          coupon_code?: string | null
          created_at?: string
          description?: string
          discount_type?: string
          discount_value?: number
          ends_at?: string | null
          id?: string
          is_active?: boolean
          is_sample?: boolean
          min_order_amount?: number
          offer_type?: string
          starts_at?: string
          title: string
        }
        Update: {
          link_url?: string | null
          poster_alt?: string
          poster_order?: number
          poster_url?: string | null
          coupon_code?: string | null
          created_at?: string
          description?: string
          discount_type?: string
          discount_value?: number
          ends_at?: string | null
          id?: string
          is_active?: boolean
          is_sample?: boolean
          min_order_amount?: number
          offer_type?: string
          starts_at?: string
          title?: string
        }
        Relationships: []
      }
      orders: {
        Row: {
          address: string
          area: string
          coupon_code: string | null
          created_at: string
          customer_name: string
          delivery_charge: number
          discount: number
          id: string
          items: NonNullable<Json>
          note: string
          order_number: string
          phone: string
          status: string
          subtotal: number
          total: number
        }
        ComputedFields: never
        Insert: {
          address: string
          area: string
          coupon_code?: string | null
          created_at?: string
          customer_name: string
          delivery_charge: number
          discount?: number
          id?: string
          items: NonNullable<Json>
          note?: string
          order_number: string
          phone: string
          status?: string
          subtotal: number
          total: number
        }
        Update: {
          address?: string
          area?: string
          coupon_code?: string | null
          created_at?: string
          customer_name?: string
          delivery_charge?: number
          discount?: number
          id?: string
          items?: NonNullable<Json>
          note?: string
          order_number?: string
          phone?: string
          status?: string
          subtotal?: number
          total?: number
        }
        Relationships: []
      }
      product_images: {
        Row: {
          created_at: string
          id: string
          is_primary: boolean
          media_id: string | null
          position: number
          product_id: string
          url: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_primary?: boolean
          media_id?: string | null
          position?: number
          product_id: string
          url: string
        }
        Update: {
          created_at?: string
          id?: string
          is_primary?: boolean
          media_id?: string | null
          position?: number
          product_id?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_images_media_id_fkey"
            columns: ["media_id"]
            isOneToOne: false
            referencedRelation: "media"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_images_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_sizes: {
        Row: {
          id: string
          multiplier: number
          price: number
          product_id: string
          size_ml: number
          stock: number
        }
        ComputedFields: never
        Insert: {
          id?: string
          multiplier?: number
          price?: number
          product_id: string
          size_ml: number
          stock?: number
        }
        Update: {
          id?: string
          multiplier?: number
          price?: number
          product_id?: string
          size_ml?: number
          stock?: number
        }
        Relationships: [
          {
            foreignKeyName: "product_sizes_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          fragrance: Json
          brand: string
          brands: string[]
          category: string
          created_at: string
          description: string
          id: string
          image_key: string
          image_url: string | null
          is_active: boolean
          is_featured: boolean
          name: string
          notes: string
          price: number
          scent_family: string
          slug: string
          stock: number
        }
        ComputedFields: never
        Insert: {
          fragrance?: Json
          brand?: string
          brands?: string[]
          category?: string
          created_at?: string
          description?: string
          id?: string
          image_key?: string
          image_url?: string | null
          is_active?: boolean
          is_featured?: boolean
          name: string
          notes?: string
          price?: number
          scent_family?: string
          slug: string
          stock?: number
        }
        Update: {
          fragrance?: Json
          brand?: string
          brands?: string[]
          category?: string
          created_at?: string
          description?: string
          id?: string
          image_key?: string
          image_url?: string | null
          is_active?: boolean
          is_featured?: boolean
          name?: string
          notes?: string
          price?: number
          scent_family?: string
          slug?: string
          stock?: number
        }
        Relationships: []
      }
      promo_popup: {
        Row: {
          corner_radius: number
          delay_seconds: number
          device: string
          enabled: boolean
          ends_at: string | null
          frequency: string
          id: number
          image_path: string | null
          include_checkout: boolean
          pages: string
          show_desktop: boolean
          show_mobile: boolean
          show_tablet: boolean
          starts_at: string | null
        }
        ComputedFields: never
        Insert: {
          corner_radius?: number
          delay_seconds?: number
          device?: string
          enabled?: boolean
          ends_at?: string | null
          frequency?: string
          id?: number
          image_path?: string | null
          include_checkout?: boolean
          pages?: string
          show_desktop?: boolean
          show_mobile?: boolean
          show_tablet?: boolean
          starts_at?: string | null
        }
        Update: {
          corner_radius?: number
          delay_seconds?: number
          device?: string
          enabled?: boolean
          ends_at?: string | null
          frequency?: string
          id?: number
          image_path?: string | null
          include_checkout?: boolean
          pages?: string
          show_desktop?: boolean
          show_mobile?: boolean
          show_tablet?: boolean
          starts_at?: string | null
        }
        Relationships: []
      }
      store_settings: {
        Row: {
          delivery_inside_dhaka: number
          delivery_outside_dhaka: number
          facebook_url: string
          id: number
          instagram_url: string
          whatsapp_number: string
        }
        ComputedFields: never
        Insert: {
          delivery_inside_dhaka?: number
          delivery_outside_dhaka?: number
          facebook_url?: string
          id?: number
          instagram_url?: string
          whatsapp_number?: string
        }
        Update: {
          delivery_inside_dhaka?: number
          delivery_outside_dhaka?: number
          facebook_url?: string
          id?: number
          instagram_url?: string
          whatsapp_number?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      website_content: {
        Row: {
          draft: NonNullable<Json>
          published: NonNullable<Json>
          published_at: string | null
          section: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          draft?: NonNullable<Json>
          published?: NonNullable<Json>
          published_at?: string | null
          section: string
          updated_at?: string
        }
        Update: {
          draft?: NonNullable<Json>
          published?: NonNullable<Json>
          published_at?: string | null
          section?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_overview: { Args: Record<PropertyKey, never>; Returns: Json }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      media_folders: {
        Args: Record<PropertyKey, never>
        Returns: {
          folder: string
          pictures: number
        }[]
      }
      publish_website_content: {
        Args: { _section: string }
        Returns: undefined
      }
      published_website_content: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      set_product_images: {
        Args: { _images: Json; _product_id: string }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "user"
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
      app_role: ["admin", "user"],
    },
  },
} as const
