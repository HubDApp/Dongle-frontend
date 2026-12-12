/**
 * Redirect /project/[id] → /projects/[id]
 *
 * This route is vestigial — the canonical project detail page lives at
 * /projects/[id].  We keep this file to avoid 404s on any stale links.
 */
import { redirect } from "next/navigation";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function LegacyProjectPage({ params }: Props) {
  const { id } = await params;
  redirect(`/projects/${id}`);
}
