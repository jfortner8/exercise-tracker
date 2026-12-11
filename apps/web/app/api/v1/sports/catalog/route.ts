import type { SportCatalogResponse } from "@et/core/api-types";
import { SPORT_CATEGORIES, SPORTS } from "@et/core/sports";
import { api } from "@/lib/api";

/**
 * GET /api/v1/sports/catalog → { categories, sports }: the sport list the picker offers. The phone
 * fetches it so a sport added here reaches it with the next website deploy, falling back to the
 * copy it was built with.
 */
export const GET = api(async () => ({ categories: SPORT_CATEGORIES, sports: SPORTS }) satisfies SportCatalogResponse);
