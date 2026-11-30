import React, { createContext, useState, useContext, useEffect } from 'react';
import * as SecureStore from 'expo-secure-store';

interface AuthContextData {
  user: any | null;
  token: string | null;
  isLoading: boolean;
  signIn: (data: any) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextData>({} as AuthContextData);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<any | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadStorageData() {
      try {
        const storedToken = await SecureStore.getItemAsync('hrm_token');
        const storedUser = await SecureStore.getItemAsync('hrm_user');

        if (storedToken && storedUser) {
          setToken(storedToken);
          setUser(JSON.parse(storedUser));
        }
      } catch (error) {
        console.error("Failed to load auth data", error);
      } finally {
        setIsLoading(false);
      }
    }
    loadStorageData();
  }, []);

  const signIn = async (data: any) => {
    const { token, username, email, roles, permissions, employeeId, firstName, lastName, fullName, branchLatitude, branchLongitude, geofenceRadius } = data;
    
    const userData = { 
      username, email, roles, permissions, employeeId,
      firstName, lastName, fullName,
      branchLatitude, branchLongitude, geofenceRadius // 🆕 මේවා එකතු කළා
    };
    
    setToken(token);
    setUser(userData);

    try {
      await SecureStore.setItemAsync('hrm_token', token);
      await SecureStore.setItemAsync('hrm_user', JSON.stringify(userData));
    } catch (error) {
      console.warn("Storage Save Warning:", error);
    }
  };

  const signOut = async () => {
    setToken(null);
    setUser(null);
    try {
      await SecureStore.deleteItemAsync('hrm_token');
      await SecureStore.deleteItemAsync('hrm_user');
    } catch (e) {
      console.warn("Storage Clear Warning:", e);
    }
  };

  return (
    <AuthContext.Provider value={{ user, token, isLoading, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);