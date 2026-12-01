/**
 * The Docker "container yard": a picture of one Docker host, used by the Docker Yard stories.
 * Image racks are images (stacks of layers), shipping containers are running containers,
 * gates are host ports, storage sheds are volumes, platforms are networks.
 */

export type YardSpot = "gate" | "images" | "containers" | "sheds" | "tower";
export type YardCam = "wide" | "images" | "containers" | "sheds" | "tower";

export type YardImage = {
  id: string;
  name: string;
  /** Layer heights, bottom first (bigger = more MB). */
  layers: { label: string; mb: number; cached?: boolean }[];
};
export type YardContainer = {
  id: string;
  name: string;
  image: string;
  s: "up" | "exited" | "restarting" | "gone";
  /** host:container, shown on the container's door */
  port?: string;
  /** which network platform it stands on */
  net?: string;
  /** volume or bind mount it is plugged into */
  vol?: string;
};
export type YardVolume = {
  id: string;
  name: string;
  /** "volume" (named, managed by Docker) or "bind" (a host folder) */
  type: "volume" | "bind";
  files: number;
};
export type YardNetwork = { id: string; name: string; dns: boolean };

export type YardScene = {
  kind: "yard";
  cam: YardCam;
  cap: YardSpot;
  pose?: "idle" | "point" | "wave";
  images?: YardImage[];
  containers?: YardContainer[];
  volumes?: YardVolume[];
  networks?: YardNetwork[];
  note?: string;
};
