import React, { useContext } from "react";
import { useQuery as useReactQuery, useQueryClient } from "@tanstack/react-query";
import { httpsCallable } from "firebase/functions";
import { auth, functions } from "@/lib/firebase.ts";
import { firestoreDb } from "@/lib/firestore-db.ts";
import { useAuth } from "@/hooks/use-auth.tsx";

export function useQuery(queryRef: any, args: any): any {
  if (!queryRef) return undefined;
  
  const queryPath = queryRef.toString();
  const isSkip = args === "skip";
  
  const { data, isLoading } = useReactQuery({
    queryKey: [queryPath, isSkip ? "skip" : args],
    queryFn: async () => {
      if (isSkip) return null;
      
      const pathParts = queryPath.split(".");
      let current: any = firestoreDb;
      for (const part of pathParts) {
        if (!current) return null;
        current = current[part];
      }
      
      if (typeof current === "function") {
        return await current(args);
      }
      return null;
    },
    enabled: !isSkip && (!!auth.currentUser || queryPath === "users.getCurrentUser"),
  });

  return isLoading ? undefined : (data === null ? undefined : data);
}

export function useMutation(mutationRef: any) {
  const queryClient = useQueryClient();
  if (!mutationRef) return () => Promise.resolve();

  const mutationPath = mutationRef.toString();
  const pathParts = mutationPath.split(".");

  return async (args: any) => {
    let current: any = firestoreDb;
    for (const part of pathParts) {
      if (!current) throw new Error(`Mutation ${mutationPath} not found`);
      current = current[part];
    }
    
    if (typeof current === "function") {
      const result = await current(args);
      
      // Invalidate queries in the same collection domain to trigger reactive updates
      const domain = pathParts[0]; // e.g. "contents", "snsPosts", "newsletters", "calendar"
      queryClient.invalidateQueries({
        predicate: (query) => {
          const queryKey = query.queryKey[0] as string;
          return typeof queryKey === "string" && queryKey.startsWith(domain);
        }
      });
      
      return result;
    }
    throw new Error(`Mutation ${mutationPath} is not a function`);
  };
}

export function usePaginatedQuery(queryRef: any, args: any, options: any = {}): any {
  const isSkip = args === "skip";
  const data = useQuery(queryRef, args);
  
  const results = isSkip ? [] : (data || []);
  const status = data === undefined ? "LoadingFirstPage" : "Exhausted";

  return {
    results,
    status,
    loadMore: (numItems: number) => {},
  };
}

export function useAction(actionRef: any): any {
  if (!actionRef) return () => Promise.resolve();

  const actionPath = actionRef.toString();
  // Map "rssCollect.runNow" -> "rssCollect-runNow" to match Firebase Callable function names
  const functionName = actionPath.replace(".", "-");

  return async (args: any) => {
    try {
      const callable = httpsCallable(functions, functionName);
      const result = await callable(args);
      return result.data;
    } catch (err: any) {
      console.error(`Error calling function ${functionName}:`, err);
      throw err;
    }
  };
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
