/**
 * Types for the tables apps may READ directly through Supabase (RLS-protected).
 *
 * Hand-maintained until `supabase gen types typescript --local` can run (needs Docker / a Supabase project).
 * `test/types-drift.test.ts` compares every column here with the migrated database, so this file cannot
 * silently drift. Clients never write business tables (only harmless profile preferences).
 */
export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          phone_e164: string | null;
          full_name: string | null;
          locale: 'en' | 'sw';
          data_saver: boolean;
          sms_updates: boolean;
          status: 'active' | 'restricted' | 'deleted';
          created_at: string;
          updated_at: string;
        };
        Insert: never;
        Update: { full_name?: string | null; locale?: 'en' | 'sw'; data_saver?: boolean; sms_updates?: boolean };
        Relationships: [];
      };
      user_roles: {
        Row: { user_id: string; role: 'customer' | 'shop_member' | 'rider' | 'staff'; granted_at: string };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      consents: {
        Row: {
          id: number;
          user_id: string;
          kind: 'terms' | 'privacy' | 'location' | 'identity_documents' | 'device_signals';
          version: string;
          granted: boolean;
          at: string;
          ip: string | null;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}

/** Columns per client-readable table, used by the drift test. Keep in step with `Database` above. */
export const clientReadableColumns = {
  profiles: ['id', 'phone_e164', 'full_name', 'locale', 'data_saver', 'sms_updates', 'status', 'created_at', 'updated_at'],
  user_roles: ['user_id', 'role', 'granted_at'],
  consents: ['id', 'user_id', 'kind', 'version', 'granted', 'at', 'ip'],
} as const;
