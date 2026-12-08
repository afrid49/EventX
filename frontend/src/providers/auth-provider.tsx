
'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import type { AuthResponse, User } from '@/types/auth';
import type { Organization } from '@/types/organization';

import api, { refreshAccessToken } from '@/lib/api';

import {
  getAccessToken,
  getActiveOrganization,
  getActiveOrganizationId,
  getOrganizations,
  getUser,
  hasStoredOrganizations,
  isAuthenticated as hasValidAccessToken,
  logout as clearSession,
  saveAuth,
  saveOrganizations,
  setActiveOrganization,
  clearActiveOrganization,
  subscribeToAuthChanges,
} from '@/lib/auth';

import { getMyOrganizations } from '@/lib/services/organizations';

interface AuthContextValue {
  user: User | null;
  organizations: Organization[];
  organizationsLoaded: boolean;
  activeOrganization: Organization | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  loading: boolean;
  refreshAuth: () => Promise<void>;
  refreshOrganizations: () => Promise<void>;
  signOut: () => Promise<void>;
  switchOrganization: (organizationId: number) => void;
  returnToParticipantWorkspace: () => void;
  setSession: (response: AuthResponse) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(
  undefined,
);

interface AuthProviderProps {
  children: ReactNode;
}

function isInvalidRefreshError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'response' in error &&
    typeof error.response === 'object' &&
    error.response !== null &&
    'status' in error.response &&
    (error.response.status === 401 ||
      error.response.status === 403)
  );
}

export function AuthProvider({
  children,
}: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [organizationsLoaded, setOrganizationsLoaded] = useState(false);

  const [activeOrganization, setActiveOrganizationState] =
    useState<Organization | null>(null);

  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);

  const mountedRef = useRef(false);
  const initializationRef = useRef(false);

  const organizationRefreshPromiseRef =
    useRef<Promise<void> | null>(null);

  const syncFromStorage = useCallback(() => {
    if (typeof window === 'undefined') return;

    const storedToken = getAccessToken();
    const storedUser = getUser();
    const storedOrganizations = getOrganizations();

    const storedOrganizationsLoaded = hasStoredOrganizations();
    const storedActiveOrganization = getActiveOrganization();

    const validToken = hasValidAccessToken();

    setAccessToken(storedToken);
    setUser(storedUser);
    setOrganizations(storedOrganizations);
    setOrganizationsLoaded(storedOrganizationsLoaded);
    setActiveOrganizationState(storedActiveOrganization);
    setIsAuthenticated(Boolean(validToken && storedUser));
  }, []);

  const refreshOrganizations = useCallback(async (): Promise<void> => {
    if (organizationRefreshPromiseRef.current) {
      return organizationRefreshPromiseRef.current;
    }

    const request = (async () => {
      const latestOrganizations = await getMyOrganizations();

      if (!Array.isArray(latestOrganizations)) {
        throw new Error('Invalid organizations response');
      }

      saveOrganizations(latestOrganizations);

      const normalizedOrganizations = getOrganizations();

      // Keep an existing selection only if the user is still a member.
      // Never automatically activate the first organization.
      const activeId = getActiveOrganizationId();

      const selectedOrganization =
        activeId === null
          ? null
          : normalizedOrganizations.find(
              (organization) => organization.id === activeId,
            ) ?? null;

      setOrganizations(normalizedOrganizations);
      setOrganizationsLoaded(true);
      setActiveOrganizationState(selectedOrganization);
    })();

    organizationRefreshPromiseRef.current = request;

    try {
      await request;
    } finally {
      if (organizationRefreshPromiseRef.current === request) {
        organizationRefreshPromiseRef.current = null;
      }
    }
  }, []);

  const refreshAuth = useCallback(async () => {
    try {
      let token = getAccessToken();

      if (!token || !hasValidAccessToken()) {
        token = await refreshAccessToken(token);
      }

      if (!token) {
        throw new Error('Authentication token is unavailable');
      }

      syncFromStorage();
    } catch (error) {
      if (isInvalidRefreshError(error)) {
        clearSession();
      }

      syncFromStorage();
      throw error;
    }
  }, [syncFromStorage]);

  const setSession = useCallback(
    (response: AuthResponse) => {
      saveAuth(response);
      syncFromStorage();
    },
    [syncFromStorage],
  );

  const switchOrganization = useCallback(
    (organizationId: number) => {
      const membership = organizations.find(
        (organization) => organization.id === organizationId,
      );

      if (!membership) {
        throw new Error(
          'You are not a member of this organization',
        );
      }

      setActiveOrganization(organizationId);
      setActiveOrganizationState(membership);
    },
    [organizations],
  );

  const returnToParticipantWorkspace = useCallback(() => {
    clearActiveOrganization();
    setActiveOrganizationState(null);
  }, []);

  const signOut = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      organizationRefreshPromiseRef.current = null;

      clearSession();

      setUser(null);
      setOrganizations([]);
      setOrganizationsLoaded(false);
      setActiveOrganizationState(null);
      setAccessToken(null);
      setIsAuthenticated(false);
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;

    const initialize = async () => {
      if (initializationRef.current) return;

      initializationRef.current = true;

      try {
        const token = getAccessToken();
        const storedUser = getUser();

        if (token && hasValidAccessToken()) {
          syncFromStorage();
        } else if (token || storedUser) {
          await refreshAuth();
        } else {
          syncFromStorage();
        }

        if (
          getAccessToken() &&
          hasValidAccessToken() &&
          getUser()
        ) {
          try {
            await refreshOrganizations();
          } catch (error) {
            console.error(
              'Unable to refresh organizations during initialization:',
              error,
            );
          }
        }
      } catch (error) {
        console.error(
          'Authentication initialization failed:',
          error,
        );

        syncFromStorage();
      } finally {
        if (mountedRef.current) {
          setLoading(false);
        }
      }
    };

    void initialize();

    const unsubscribe = subscribeToAuthChanges(() => {
      syncFromStorage();
    });

    return () => {
      mountedRef.current = false;
      unsubscribe();
    };
  }, [refreshAuth, refreshOrganizations, syncFromStorage]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      organizations,
      organizationsLoaded,
      activeOrganization,
      accessToken,
      isAuthenticated,
      loading,
      refreshAuth,
      refreshOrganizations,
      signOut,
      switchOrganization,
      returnToParticipantWorkspace,
      setSession,
    }),
    [
      user,
      organizations,
      organizationsLoaded,
      activeOrganization,
      accessToken,
      isAuthenticated,
      loading,
      refreshAuth,
      refreshOrganizations,
      signOut,
      switchOrganization,
      returnToParticipantWorkspace,
      setSession,
    ],
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      'useAuth must be used within an AuthProvider',
    );
  }

  return context;
}
