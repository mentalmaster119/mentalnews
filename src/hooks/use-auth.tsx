import React, { useContext } from "react";
import { AuthContext } from "@/components/providers/auth.tsx";

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}

export function useUser() {
  const { user } = useAuth();
  return user;
}

export function Authenticated({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  return !isLoading && isAuthenticated ? <>{children}</> : null;
}

export function Unauthenticated({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  return !isLoading && !isAuthenticated ? <>{children}</> : null;
}

export function AuthLoading({ children }: { children: React.ReactNode }) {
  const { isLoading } = useAuth();
  return isLoading ? <>{children}</> : null;
}
