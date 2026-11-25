import ActivateAccountView from "@/components/auth/ActivateAccountView";

export default async function ActivatePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return <ActivateAccountView token={token} />;
}
