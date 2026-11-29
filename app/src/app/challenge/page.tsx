import type { Metadata } from "next";
import { ChallengeScreen } from "@/features/challenge/challenge-screen";

export const metadata: Metadata = { title: "Daily challenge - KnackUp" };

export default function ChallengePage() {
  return <ChallengeScreen />;
}
