import type { Metadata } from "next";
import MovieDetailClient from "./MovieDetailClient";
import { buildFilmMetadata } from "@/lib/film-metadata";

interface Props {
  params: { id: string };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return buildFilmMetadata(params.id, "movies");
}

export default function MovieDetailPageWrapper() {
  return <MovieDetailClient />;
}

