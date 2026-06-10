import { useState, useEffect } from 'react';

// Zoho SDK types
declare global {
  interface Window {
    ZOHO?: {
      embeddedApp: {
        init: () => Promise<void>;
        on: (event: string, callback: (data: unknown) => void) => void;
      };
      CRM: {
        CONFIG: {
          getCurrentUser: () => Promise<{
            users: Array<{
              id: string;
              full_name: string;
              email: string;
              profile: { name: string };
            }>;
          }>;
        };
        API: {
          insertRecord: (config: {
            Entity: string;
            APIData: Record<string, unknown>;
            Trigger?: string[];
          }) => Promise<{ data: Array<{ code: string; details: { id: string }; message: string; status: string }> }>;
          updateRecord: (config: {
            Entity: string;
            RecordID: string;
            APIData: Record<string, unknown>;
            Trigger?: string[];
          }) => Promise<{ data: Array<{ code: string; details: { id: string }; message: string; status: string }> }>;
          deleteRecord: (config: {
            Entity: string;
            RecordID: string;
          }) => Promise<{ data: Array<{ code: string; message: string; status: string }> }>;
          getRecord: (config: {
            Entity: string;
            RecordID: string;
          }) => Promise<{ data: Array<Record<string, unknown>> }>;
          getAllRecords: (config: {
            Entity: string;
            sort_order?: string;
            per_page?: number;
            page?: number;
          }) => Promise<{ data: Array<Record<string, unknown>> | null; info?: { more_records: boolean; page: number } }>;
          searchRecords: (config: {
            Entity: string;
            Type: string;
            Query: string;
          }) => Promise<{ data: Array<{ id: string; Name: string; Email?: string }> }>;
          getAllUsers: (config: {
            Type: string;
          }) => Promise<{ users: Array<{ id: string; full_name?: string; name?: string; email?: string; status?: string }> }>;
          getRelatedRecords: (config: {
            Entity: string;
            RecordID: string;
            RelatedList: string;
            page?: number;
            per_page?: number;
          }) => Promise<{ data: Array<Record<string, unknown>> | null; info?: { more_records: boolean } }>;
        };
        FUNCTIONS?: {
          execute: (name: string, args: Record<string, unknown>) => Promise<unknown>;
        };
      };
    };
  }
}

export interface ZohoUser {
  id: string;
  name: string;
  email?: string;
  memberId?: string; // ID from Members module if found
}

interface UseZohoUserReturn {
  user: ZohoUser | null;
  loading: boolean;
  error: string | null;
  isZohoEnv: boolean;
}

export function useZohoUser(): UseZohoUserReturn {
  const [user, setUser] = useState<ZohoUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isZohoEnv, setIsZohoEnv] = useState(false);

  useEffect(() => {
    async function initZoho() {
      try {
        // Check if ZOHO SDK is available and we're in Zoho environment
        if (!window.ZOHO?.embeddedApp) {
          // Not in Zoho environment - use fallback for local development
          console.log('Zoho SDK not available - using local fallback');
          setUser({
            id: 'local-dev',
            name: 'Local Dev User',
            email: 'dev@local.test'
          });
          setIsZohoEnv(false);
          setLoading(false);
          return;
        }

        // Add timeout for init - if it takes too long, we're probably not in Zoho
        const initPromise = window.ZOHO.embeddedApp.init();
        const timeoutPromise = new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Zoho init timeout')), 2000)
        );

        try {
          await Promise.race([initPromise, timeoutPromise]);
          setIsZohoEnv(true);
          console.log('Zoho SDK initialized');
        } catch (initError) {
          // Init timed out - we're not in Zoho environment
          console.log('Not in Zoho environment - using local fallback');
          setUser({
            id: 'local-dev',
            name: 'Local Dev User',
            email: 'dev@local.test'
          });
          setIsZohoEnv(false);
          setLoading(false);
          return;
        }

        // Get current user
        const response = await window.ZOHO.CRM.CONFIG.getCurrentUser();
        
        if (response?.users?.[0]) {
          const zohoUser = response.users[0];
          const userData: ZohoUser = {
            id: zohoUser.id,
            name: zohoUser.full_name,
            email: zohoUser.email
          };

          // Try to find user in Members module (CustomModule49)
          try {
            const memberSearch = await window.ZOHO.CRM.API.searchRecords({
              Entity: 'CustomModule49', // Members module
              Type: 'criteria',
              Query: `(Email:equals:${zohoUser.email})`
            });

            if (memberSearch?.data?.[0]) {
              userData.memberId = memberSearch.data[0].id;
              // Use name from Members module if available
              userData.name = memberSearch.data[0].Name || zohoUser.full_name;
            }
          } catch (memberError) {
            console.log('Could not search Members module:', memberError);
            // Continue with CRM user data
          }

          setUser(userData);
        }
      } catch (err) {
        console.error('Error initializing Zoho:', err);
        setError(err instanceof Error ? err.message : 'Failed to initialize Zoho SDK');
        // Fallback for error case
        setUser({
          id: 'error-fallback',
          name: 'Unknown User'
        });
      } finally {
        setLoading(false);
      }
    }

    initZoho();
  }, []);

  return { user, loading, error, isZohoEnv };
}
