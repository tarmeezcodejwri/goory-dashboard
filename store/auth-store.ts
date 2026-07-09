import { create } from 'zustand';
import { apiRequest } from '@/lib/api-client';

interface AdminUser {
  id: string;
  name: string;
  email: string;
}

interface AuthState {
  admin: AdminUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  
  initialize: () => void;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
  clearAuth: () => void;
}

const isServer = typeof window === 'undefined';

export const useAuthStore = create<AuthState>((set, get) => {
  // Setup global event listener for unauthorized access on initialization
  if (!isServer) {
    window.addEventListener('auth-unauthorized', () => {
      get().clearAuth();
    });
  }

  return {
    admin: null,
    token: null,
    isAuthenticated: false,
    isLoading: false,
    error: null,

    initialize: () => {
      if (isServer) return;

      const token = localStorage.getItem('admin_token');
      const adminStr = localStorage.getItem('admin_user');

      if (token && adminStr) {
        try {
          const admin = JSON.parse(adminStr);
          set({ admin, token, isAuthenticated: true });
        } catch {
          // Clear corrupt data
          localStorage.removeItem('admin_token');
          localStorage.removeItem('admin_user');
        }
      }
    },

    login: async (email, password) => {
      set({ isLoading: true, error: null });
      const useMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true';

      try {
        if (useMock) {
          // Simulate network delay
          await new Promise((resolve) => setTimeout(resolve, 500));
          
          if (email === 'admin@elgoury.com' && password === 'admin123') {
            const admin = { id: '1', name: 'Kosbah', email: 'admin@elgoury.com' };
            const token = 'mock_sanctum_token_12345';

            if (!isServer) {
              localStorage.setItem('admin_token', token);
              localStorage.setItem('admin_user', JSON.stringify(admin));
            }

            set({ admin, token, isAuthenticated: true, isLoading: false });
            return true;
          } else {
            throw new Error('البريد الإلكتروني أو كلمة المرور غير صحيحة.');
          }
        } else {
          const res = await apiRequest<{ token: string; admin: AdminUser }>('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, password }),
          });

          if (res.success && res.data) {
            const { token, admin } = res.data;

            if (!isServer) {
              localStorage.setItem('admin_token', token);
              localStorage.setItem('admin_user', JSON.stringify(admin));
            }

            set({ admin, token, isAuthenticated: true, isLoading: false });
            return true;
          } else {
            throw new Error(res.message || 'فشل تسجيل الدخول.');
          }
        }
      } catch (err: any) {
        set({ error: err.message || 'حدث خطأ غير متوقع.', isLoading: false });
        return false;
      }
    },

    logout: async () => {
      set({ isLoading: true });
      const useMock = process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true';

      try {
        if (!useMock) {
          await apiRequest('/auth/logout', { method: 'POST' });
        }
      } catch {
        // Continue logout locally even if backend logout request fails
      } finally {
        get().clearAuth();
      }
    },

    clearAuth: () => {
      if (!isServer) {
        localStorage.removeItem('admin_token');
        localStorage.removeItem('admin_user');
      }
      set({ admin: null, token: null, isAuthenticated: false, isLoading: false, error: null });
    },
  };
});
