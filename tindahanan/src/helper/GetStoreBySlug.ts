import type { Store } from "../types";
import { stores } from "../Client";

export const getStoreBySlug =( slug: string) : Store | undefined => {
    return stores[slug]
}