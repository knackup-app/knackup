import { notFound } from "next/navigation";
import { Suspense } from "react";
import { allMissions, getMission } from "@/content/islands";
import { MissionFlow } from "@/features/learn/mission-flow";

export function generateStaticParams() {
  return allMissions.map((m) => ({ id: m.id }));
}

export async function generateMetadata({ params }: PageProps<"/mission/[id]">) {
  const { id } = await params;
  const m = getMission(id);
  return { title: m ? `${m.title} - KnackUp` : "Mission - KnackUp" };
}

async function Mission({ params }: { params: PageProps<"/mission/[id]">["params"] }) {
  const { id } = await params;
  const mission = getMission(id);
  if (!mission) notFound();
  return <MissionFlow mission={mission} />;
}

export default function MissionPage({ params }: PageProps<"/mission/[id]">) {
  return (
    <Suspense fallback={<div className="bg-night min-h-dvh" aria-busy="true" />}>
      <Mission params={params} />
    </Suspense>
  );
}
