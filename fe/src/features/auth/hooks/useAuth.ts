import { useContext } from 'react';
import { AuthContext, type AuthContextValue } from '@/features/auth/AuthProvider/AuthContext';

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}
