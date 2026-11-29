import type { Metadata } from "next";
import { ProfileScreen } from "@/features/progress/profile-screen";

export const metadata: Metadata = { title: "Profile - KnackUp" };

export default function ProfilePage() {
  return <ProfileScreen />;
}
