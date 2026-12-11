import { useQuery } from "@tanstack/react-query";
import type { BenchmarksResponse, DayWorkoutsResponse, MeResponse, SportCatalogResponse } from "@et/core/api-types";
import { SPORT_CATEGORIES, SPORTS } from "@et/core/sports";
import { api } from "./client";

/** Who's signed in, their settings, which optional tabs to show, and today where the phone is. */
export const useMe = (enabled = true) => useQuery({ queryKey: ["me"], queryFn: () => api<MeResponse>("/me"), enabled });

export const useDayWorkouts = (date: string | undefined) =>
  useQuery({
    queryKey: ["day", date, "workouts"],
    queryFn: () => api<DayWorkoutsResponse>(`/days/${date}/workouts`),
    enabled: !!date,
  });

/**
 * The sport list, from the server so a sport added there shows up without an app update. Starts from
 * the list this build has, which stays in use offline or if the fetch fails.
 */
export const useSportCatalog = () =>
  useQuery({
    queryKey: ["sport-catalog"],
    queryFn: () => api<SportCatalogResponse>("/sports/catalog"),
    initialData: { categories: SPORT_CATEGORIES, sports: SPORTS },
    initialDataUpdatedAt: 0, // so the server's list is fetched once on first use
    staleTime: 24 * 60 * 60 * 1000,
  });

/** Everything tracked and every result (PBs are worked out from them). */
export const useBenchmarks = () => useQuery({ queryKey: ["benchmarks"], queryFn: () => api<BenchmarksResponse>("/benchmarks") });
