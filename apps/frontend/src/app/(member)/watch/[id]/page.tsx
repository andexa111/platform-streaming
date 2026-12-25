import type { Metadata } from "next";
import WatchClient from "./WatchClient";
import { buildFilmMetadata } from "@/lib/film-metadata";

interface Props {
  params: { id: string };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return buildFilmMetadata(params.id, "watch");
}

export default function Page({ params }: Props) {
  const movieId = parseInt(params.id);
  return <WatchClient movieId={movieId} />;
}
