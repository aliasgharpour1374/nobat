//src/hooks/useProvider.ts
"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export function useProviderMine() {
  const q = useQuery({
    queryKey: ["provider-mine"],
    queryFn: async () =>
      (await api.get("/providers/mine")).data as {
        id: number;
        userId: number;
        price: number;
        specialtyId: number;
        user?: { id: number; name: string; phone: string; role: string } | null;
        specialty?: { id: number; name: string } | null;
      },
  });
  return q;
}
