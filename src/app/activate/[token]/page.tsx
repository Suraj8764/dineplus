import { redirect } from "next/navigation";

/** Legacy URL; invitations now live under /accept-invite. */
export default async function ActivatePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  redirect(`/accept-invite/${encodeURIComponent(token)}`);
}
