import type { Video } from "@/types/video";

export interface PublicContributor {
  id: string;
  name: string;
  logoUrl?: string;
  films: Video[];
}

export function sortContributorsAlphabetically(
  items: PublicContributor[]
): PublicContributor[] {
  return [...items].sort((a, b) =>
    a.name.localeCompare(b.name, "id", { sensitivity: "base" })
  );
}
