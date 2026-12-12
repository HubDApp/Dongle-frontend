/**
 * Redirect /project/[id] → /projects/[id]
 *
 * This route is vestigial — the canonical project detail page lives at
 * /projects/[id].  We keep this file so any stale links redirect cleanly
 * instead of returning a 404.
 */
import { redirect } from "next/navigation";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function LegacyProjectPage({ params }: Props) {
  const { id } = await params;
  redirect(`/projects/${id}`);
}
