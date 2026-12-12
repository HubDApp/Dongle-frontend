/**
 * /verification route
 *
 * This route was scaffolded with a loading.tsx but no page.tsx, causing a 404.
 * The canonical verification UI lives at /verify; redirect there so any
 * existing bookmarks or links to /verification still work.
 */

import { redirect } from "next/navigation";

export default function VerificationPage() {
  redirect("/verify");
}

export const metadata = {
  title: "Verification | Dongle",
  description: "Submit your project for verification or check the status of an existing request.",
};
