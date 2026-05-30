import { auth } from "@/lib/auth";
import DecisionsList from "./DecisionsList";

export const dynamic = "force-dynamic";

export default async function DecisionsIndexPage() {
  const session = await auth();
  if (!session) return null;
  return <DecisionsList />;
}
