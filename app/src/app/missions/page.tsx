import type { Metadata } from "next";
import { MissionLog } from "@/features/learn/mission-log";

export const metadata: Metadata = { title: "Missions - KnackUp" };

export default function MissionsPage() {
  return <MissionLog />;
}
