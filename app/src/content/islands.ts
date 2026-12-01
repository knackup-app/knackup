/**
 * The world: islands in the recommended learning order.
 * Linux Isle (the server) -> Docker Yard (packing apps) -> Kubernetes Harbor (running many).
 * Players may visit any island; the order is a recommendation.
 */
import { dockerMissions, DOCKER_SITUATIONS } from "./docker";
import { linuxMissions, LINUX_SITUATIONS } from "./linux";
import { missions as k8sMissions, type Mission, type MissionId } from "./missions";
import { SITUATIONS, type Situation } from "./stories";

export type IslandId = "linux" | "docker" | "k8s";

export type Island = {
  id: IslandId;
  name: string;
  /** One line under the name. */
  tagline: string;
  /** What the 3D world calls this season. */
  season: string;
  missions: Mission[];
  /** false while the island is still being built. */
  ready: boolean;
};

export const ISLANDS: Island[] = [
  {
    id: "linux",
    name: "Linux Isle",
    tagline: "The server itself: disks, services, permissions, processes.",
    season: "Island 1",
    missions: linuxMissions,
    ready: true,
  },
  {
    id: "docker",
    name: "Docker Yard",
    tagline: "Pack apps into containers: images, ports, volumes, networks.",
    season: "Island 2",
    missions: dockerMissions,
    ready: true,
  },
  {
    id: "k8s",
    name: "Kubernetes Harbor",
    tagline: "Run many containers that heal themselves.",
    season: "Island 3",
    missions: k8sMissions,
    ready: true,
  },
];

export const allMissions: Mission[] = ISLANDS.flatMap((i) => i.missions);

export function getMission(id: string) {
  return allMissions.find((m) => m.id === id);
}

export function islandOf(id: MissionId): Island {
  return ISLANDS.find((i) => i.missions.some((m) => m.id === id)) ?? ISLANDS[2];
}

export function situationsFor(id: MissionId): Situation[] {
  return (
    (SITUATIONS as Record<string, Situation[]>)[id] ??
    LINUX_SITUATIONS[id] ??
    DOCKER_SITUATIONS[id] ??
    []
  );
}
