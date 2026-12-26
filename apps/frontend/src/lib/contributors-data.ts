import type { Video } from "@/types/video";

export interface PublicContributor {
  id: string;
  name: string;
  logoUrl?: string;
  films: Video[];
}

export const SAMPLE_PUBLIC_CONTRIBUTORS: PublicContributor[] = [
  {
    id: "aksara-sinema",
    name: "Aksara Sinema",
    logoUrl: "/production-house-placeholder.png",
    films: [
      {
        id: "1",
        title: "Layar di Ujung Senja",
        thumbnail: "/production-house-placeholder.png",
        genre: "Drama",
        year: 2026,
        productionHouse: "Aksara Sinema",
      },
      {
        id: "2",
        title: "Senandung Kota Tua",
        thumbnail: "/production-house-placeholder.png",
        genre: "Drama",
        year: 2025,
        productionHouse: "Aksara Sinema",
      },
    ],
  },
  {
    id: "cahaya-nusantara-pictures",
    name: "Cahaya Nusantara Pictures",
    logoUrl: "/production-house-placeholder.png",
    films: [
      {
        id: "3",
        title: "Langkah Kecil di Pelabuhan",
        thumbnail: "/production-house-placeholder.png",
        genre: "Dokumenter",
        year: 2026,
        productionHouse: "Cahaya Nusantara Pictures",
      },
    ],
  },
  {
    id: "langit-timur-studio",
    name: "Langit Timur Studio",
    logoUrl: "/production-house-placeholder.png",
    films: [
      {
        id: "4",
        title: "Kabut Pagi di Lereng Merapi",
        thumbnail: "/production-house-placeholder.png",
        genre: "Eksperimental",
        year: 2025,
        productionHouse: "Langit Timur Studio",
      },
    ],
  },
  {
    id: "sinema-merdeka-collective",
    name: "Sinema Merdeka Collective",
    logoUrl: "/production-house-placeholder.png",
    films: [
      {
        id: "5",
        title: "Jejak di Balik Layar",
        thumbnail: "/production-house-placeholder.png",
        genre: "Fiksi",
        year: 2026,
        productionHouse: "Sinema Merdeka Collective",
      },
    ],
  },
];

export function sortContributorsAlphabetically(
  items: PublicContributor[]
): PublicContributor[] {
  return [...items].sort((a, b) =>
    a.name.localeCompare(b.name, "id", { sensitivity: "base" })
  );
}
