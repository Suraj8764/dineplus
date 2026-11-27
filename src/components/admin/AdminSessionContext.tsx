"use client";

import { createContext, useContext } from "react";
import type { UserRole } from "@/data/schema";

export interface AdminSessionContextValue {
  userId: string;
  restaurantId: string;
  role: UserRole;
  name: string;
  restaurantName: string;
}

const AdminSessionContext = createContext<AdminSessionContextValue | null>(null);

export function AdminSessionProvider({
  value,
  children,
}: {
  value: AdminSessionContextValue;
  children: React.ReactNode;
}) {
  return (
    <AdminSessionContext.Provider value={value}>
      {children}
    </AdminSessionContext.Provider>
  );
}

export function useAdminSession(): AdminSessionContextValue | null {
  return useContext(AdminSessionContext);
}
