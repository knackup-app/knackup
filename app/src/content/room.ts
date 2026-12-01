/**
 * The Linux "engine room": a picture of one Linux server, used by the Linux Isle stories.
 * The cargo hold is the disk, crates are files, engines are services (systemd),
 * crew members are processes, lockers are files with permissions, the desk is where config is edited.
 */

export type RoomSpot = "door" | "hold" | "engines" | "lockers" | "crew" | "desk";
export type RoomCam = "wide" | "hold" | "engines" | "lockers" | "crew" | "desk";

export type Crate = {
  id: string;
  label: string;
  /** 0..1, how much of the hold it fills */
  size: number;
  s?: "ok" | "empty" | "rotated";
};
export type Engine = {
  id: string;
  name: string;
  s: "running" | "failed" | "stopped";
  port?: number;
};
export type Worker = {
  id: string;
  name: string;
  cpu: number;
  mem?: number;
  s?: "ok" | "hog" | "leak" | "stopped";
};
export type Locker = {
  id: string;
  name: string;
  perm: string;
  owner: string;
  open: boolean;
};

export type RoomScene = {
  kind: "room";
  cam: RoomCam;
  cap: RoomSpot;
  pose?: "idle" | "point" | "wave";
  disk: number; // % used
  cpu: number; // % busy
  mem: number; // % used
  crates?: Crate[];
  engines?: Engine[];
  crew?: Worker[];
  lockers?: Locker[];
  note?: string;
};
