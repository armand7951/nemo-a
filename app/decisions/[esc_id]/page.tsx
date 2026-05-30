import DecisionClient from "./DecisionClient";

export default async function DecisionPage({
  params,
}: {
  params: Promise<{ esc_id: string }>;
}) {
  const { esc_id } = await params;
  return <DecisionClient escId={esc_id} />;
}
