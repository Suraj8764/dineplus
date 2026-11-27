import ActivateAccountView from "@/components/auth/ActivateAccountView";

export const metadata = {
  title: "Activate your workspace | DinePlus",
};

export default async function AcceptInvitePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return <ActivateAccountView token={token} />;
}
