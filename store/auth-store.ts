import { create } from 'zustand';
import { apiRequest } from '@/lib/api-client';
import type { AdminUser } from '@/lib/admin-access';

interface AuthState {
  admin: AdminUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isInitialized: boolean;
  isLoading: boolean;
  error: string | null;
  
  initialize: () => Promise<void>;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
  clearAuth: () => void;
}

const isServer = typeof window === 'undefined';
const useMock = process.env.NODE_ENV === 'development' && process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true';
const mockToken = 'mock_sanctum_token_12345';
const mockAdmin: AdminUser = {
  id: 1, name: 'Kosbah', email: 'admin@elgoury.com', role: 'manager', isActive: true,
  permissions: ['dashboard', 'orders', 'catalog', 'catalog.write', 'clients', 'marketing', 'settings', 'finance', 'staff'],
};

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
    isInitialized: false,
    isLoading: false,
    error: null,

    initialize: async () => {
      if (isServer || get().isInitialized || get().isLoading) return;

      const token = localStorage.getItem('admin_token');
      if (!token) {
        set({ isInitialized: true });
        return;
      }

      set({ isLoading: true });
      try {
        const admin = useMock && token === mockToken
          ? mockAdmin
          : (await apiRequest<AdminUser>('/auth/me')).data;
        if (localStorage.getItem('admin_token') !== token) return;
        if (!admin?.isActive || !Array.isArray(admin.permissions)) {
          get().clearAuth();
          return;
        }
        set({ admin, token, isAuthenticated: true });
      } catch {
        if (localStorage.getItem('admin_token') === token) {
          set({ error: 'تعذّر التحقق من جلسة تسجيل الدخول.' });
        }
      } finally {
        if (!get().isInitialized) set({ isInitialized: true, isLoading: false });
      }
    },

    login: async (email, password) => {
      set({ isLoading: true, error: null });

      try {
        if (useMock) {
          // Simulate network delay
          await new Promise((resolve) => setTimeout(resolve, 500));
          
          if (email === 'admin@elgoury.com' && password === 'admin123') {
            localStorage.setItem('admin_token', mockToken);
            set({ admin: mockAdmin, token: mockToken, isAuthenticated: true, isInitialized: true, isLoading: false });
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
            if (!admin?.isActive || !Array.isArray(admin.permissions)) {
              throw new Error('تعذّر تحميل صلاحيات الحساب من الخادم.');
            }

            if (!isServer) {
              localStorage.setItem('admin_token', token);
            }

            set({ admin, token, isAuthenticated: true, isInitialized: true, isLoading: false });
            return true;
          } else {
            throw new Error(res.message || 'فشل تسجيل الدخول.');
          }
        }
      } catch (err) {
        set({ error: err instanceof Error ? err.message : 'حدث خطأ غير متوقع.', isLoading: false });
        return false;
      }
    },

    logout: async () => {
      set({ isLoading: true });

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
      set({ admin: null, token: null, isAuthenticated: false, isInitialized: true, isLoading: false, error: null });
    },
  };
});
