/**
 * The "backend view" story for each mission, told by the captain in a 3D harbor.
 * Ships are servers (Nodes), containers are copies of the app (Pods),
 * and the harbor master's book is the Deployment (what we want).
 * Each step is a full picture of the harbor; the scene animates from one step to the next.
 * Text is data: change the words here, the story updates.
 */
import type { MissionId } from "./missions";

export type PodState = "ok" | "hot" | "broken" | "gone" | "off";
export type Pod = {
  id: string;
  ship: number; // which ship (0 = A, 1 = B)
  slot: number; // 0-2 lower row, 3-5 upper row
  v?: 1 | 2; // app version: 1 blue, 2 orange
  s?: PodState;
  spawn?: boolean; // lifted in by the crane when it first appears
};
export type Spot = "dock" | "board" | "lever" | "crane" | "deck";
export type Cam = "wide" | "ship" | "board" | "lever" | "crane" | "sea";

export type Scene = {
  ships: 1 | 2;
  dead?: number[]; // ships that lost power
  pods: Pod[];
  wanted: number;
  book: string; // what the harbor master's book is called in this story
  cam: Cam;
  cap: Spot;
  pose?: "idle" | "point" | "wave";
  crowd?: number; // 0..1, boats waiting at the harbor
  cpu?: number; // shown on the board when set
  lever?: boolean; // the rollback lever is pulled
  sail?: boolean; // the captain's ship sails away (ending)
};

export type StoryStep = {
  who: "Captain" | "Crew";
  say: string;
  scene: Scene;
  cmd?: { input: string; output: string[] };
  /** The learner must tap this thing in the harbor to go on. */
  action?: { label: string; target: string };
  /** The captain asks what happens next before showing it. */
  predict?: { question: string; options: string[]; answer: number; why: string };
};

const pod = (id: string, ship: number, slot: number, extra: Partial<Pod> = {}): Pod => ({
  id,
  ship,
  slot,
  v: 1,
  s: "ok",
  ...extra,
});
const three = (extra: Record<string, Partial<Pod>> = {}) =>
  ["a", "b", "c"].map((id, i) => pod(id, 0, i, extra[id]));

const crash: StoryStep[] = [
  {
    who: "Crew",
    say: "Captain! Users say the app keeps dying at Pod Docks. What is going on down there?",
    scene: { ships: 1, pods: three(), wanted: 3, book: "Deployment", cam: "wide", cap: "dock" },
  },
  {
    who: "Captain",
    say: "Let me show you the backend. This ship is a server. Kubernetes calls a server a Node.",
    scene: {
      ships: 1,
      pods: three(),
      wanted: 3,
      book: "Deployment",
      cam: "ship",
      cap: "dock",
      pose: "point",
    },
    cmd: {
      input: "kubectl get nodes",
      output: ["NAME     STATUS   ROLES    AGE", "ship-a   Ready    <none>   12d"],
    },
  },
  {
    who: "Captain",
    say: "Each container on deck is one running copy of our app. Kubernetes calls a copy a Pod. We run 3.",
    scene: {
      ships: 1,
      pods: three(),
      wanted: 3,
      book: "Deployment",
      cam: "ship",
      cap: "dock",
      pose: "point",
    },
    cmd: {
      input: "kubectl get pods",
      output: [
        "NAME            READY   STATUS    RESTARTS",
        "knackup-7d9-a   1/1     Running   0",
        "knackup-7d9-b   1/1     Running   0",
        "knackup-7d9-c   1/1     Running   0",
      ],
    },
  },
  {
    who: "Captain",
    say: "This board is the harbor master's book, the Deployment. It holds our wish: always 3 copies.",
    scene: {
      ships: 1,
      pods: three(),
      wanted: 3,
      book: "Deployment",
      cam: "board",
      cap: "board",
      pose: "point",
    },
    cmd: {
      input: "kubectl get deployment knackup",
      output: ["NAME      READY   UP-TO-DATE   AVAILABLE", "knackup   3/3     3            3"],
    },
  },
  {
    who: "Captain",
    say: "Now let's crash one, just like the bug did. Tap the middle container.",
    scene: {
      ships: 1,
      pods: three(),
      wanted: 3,
      book: "Deployment",
      cam: "ship",
      cap: "dock",
      pose: "point",
    },
    action: { label: "Tap the middle container", target: "b" },
  },
  {
    who: "Captain",
    say: "Boom. That copy crashed and is gone. Only 2 are running, but the book still says 3.",
    scene: {
      ships: 1,
      pods: three({ b: { s: "broken" } }),
      wanted: 3,
      book: "Deployment",
      cam: "ship",
      cap: "dock",
      pose: "point",
    },
    cmd: {
      input: "kubectl get pods",
      output: [
        "NAME            READY   STATUS    RESTARTS",
        "knackup-7d9-a   1/1     Running   0",
        "knackup-7d9-b   0/1     Error     0",
        "knackup-7d9-c   1/1     Running   0",
      ],
    },
    predict: {
      question: "Nobody is awake. What will Kubernetes do now?",
      options: ["Wait for an engineer", "Start a new copy by itself", "Stop the other 2 copies"],
      answer: 1,
      why: "Kubernetes keeps comparing the book (3) with the harbor (2). They differ, so it acts.",
    },
  },
  {
    who: "Captain",
    say: "Watch the crane. Kubernetes saw 2 is not 3 and started a fresh copy. No human needed.",
    scene: {
      ships: 1,
      pods: [
        pod("a", 0, 0),
        pod("b", 0, 1, { s: "gone" }),
        pod("c", 0, 2),
        pod("d", 0, 4, { spawn: true }),
      ],
      wanted: 3,
      book: "Deployment",
      cam: "crane",
      cap: "crane",
      pose: "point",
    },
    cmd: {
      input: "kubectl get pods -w",
      output: [
        "knackup-7d9-d   0/1     ContainerCreating   0",
        "knackup-7d9-d   1/1     Running             0",
      ],
    },
  },
  {
    who: "Captain",
    say: "Back to 3. This loop, wanted versus running, is called self-healing. It runs all day and night.",
    scene: {
      ships: 1,
      pods: [pod("a", 0, 0), pod("c", 0, 2), pod("d", 0, 4)],
      wanted: 3,
      book: "Deployment",
      cam: "board",
      cap: "board",
      pose: "wave",
    },
    cmd: {
      input: "kubectl get deployment knackup",
      output: ["NAME      READY   UP-TO-DATE   AVAILABLE", "knackup   3/3     3            3"],
    },
  },
  {
    who: "Captain",
    say: "Pod Docks is safe again. All aboard! Let's see what you learned, sailor.",
    scene: {
      ships: 1,
      pods: [pod("a", 0, 0), pod("c", 0, 2), pod("d", 0, 4)],
      wanted: 3,
      book: "Deployment",
      cam: "sea",
      cap: "deck",
      pose: "wave",
      sail: true,
    },
  },
];

const v1 = (id: string, slot: number, extra: Partial<Pod> = {}) =>
  pod(id, 0, slot, { v: 1, ...extra });
const badUpdate: StoryStep[] = [
  {
    who: "Crew",
    say: "Captain, the new version 2 of the app is ready. Can we ship it today?",
    scene: {
      ships: 1,
      pods: [v1("a", 0), v1("b", 1), v1("c", 2)],
      wanted: 3,
      book: "Deployment",
      cam: "wide",
      cap: "dock",
    },
  },
  {
    who: "Captain",
    say: "Our 3 copies run version 1, the blue containers. We change one line in the book: the image goes from v1 to v2.",
    scene: {
      ships: 1,
      pods: [v1("a", 0), v1("b", 1), v1("c", 2)],
      wanted: 3,
      book: "Deployment",
      cam: "board",
      cap: "board",
      pose: "point",
    },
    cmd: {
      input: "kubectl set image deployment/knackup app=knackup:v2",
      output: ["deployment.apps/knackup image updated"],
    },
  },
  {
    who: "Captain",
    say: "This is a rolling update. Kubernetes adds one new orange v2 copy first. Old ones leave only when the new one is healthy.",
    scene: {
      ships: 1,
      pods: [v1("a", 0), v1("b", 1), v1("c", 2), pod("n", 0, 4, { v: 2, spawn: true })],
      wanted: 3,
      book: "Deployment",
      cam: "crane",
      cap: "crane",
      pose: "point",
    },
    cmd: {
      input: "kubectl rollout status deployment/knackup",
      output: ["Waiting for rollout to finish: 1 out of 3 new replicas have been updated..."],
    },
  },
  {
    who: "Crew",
    say: "Captain! The new v2 copy keeps crashing. It starts, dies, starts, dies.",
    scene: {
      ships: 1,
      pods: [v1("a", 0), v1("b", 1), v1("c", 2), pod("n", 0, 4, { v: 2, s: "broken" })],
      wanted: 3,
      book: "Deployment",
      cam: "ship",
      cap: "dock",
      pose: "point",
    },
    cmd: {
      input: "kubectl get pods",
      output: [
        "NAME            READY   STATUS             RESTARTS",
        "knackup-v1-a    1/1     Running            0",
        "knackup-v1-b    1/1     Running            0",
        "knackup-v1-c    1/1     Running            0",
        "knackup-v2-n    0/1     CrashLoopBackOff   4",
      ],
    },
    predict: {
      question: "v2 is broken, but users are still served. Why?",
      options: [
        "Users are not served at all",
        "The 3 old v1 copies were kept running",
        "v2 works for half of the users",
      ],
      answer: 1,
      why: "A rolling update never removes an old copy until a new one is healthy. v2 never got healthy, so all v1 copies stayed.",
    },
  },
  {
    who: "Captain",
    say: "Good thing Kubernetes keeps the history of every version. Pull the rollback lever on the dock.",
    scene: {
      ships: 1,
      pods: [v1("a", 0), v1("b", 1), v1("c", 2), pod("n", 0, 4, { v: 2, s: "broken" })],
      wanted: 3,
      book: "Deployment",
      cam: "lever",
      cap: "lever",
      pose: "point",
    },
    action: { label: "Pull the rollback lever", target: "lever" },
  },
  {
    who: "Captain",
    say: "Rolled back. The book says v1 again, so the broken v2 copy is removed. One command, a few seconds.",
    scene: {
      ships: 1,
      pods: [v1("a", 0), v1("b", 1), v1("c", 2), pod("n", 0, 4, { v: 2, s: "gone" })],
      wanted: 3,
      book: "Deployment",
      cam: "ship",
      cap: "lever",
      pose: "point",
      lever: true,
    },
    cmd: {
      input: "kubectl rollout undo deployment/knackup",
      output: ["deployment.apps/knackup rolled back"],
    },
  },
  {
    who: "Captain",
    say: "Rollout Row is calm. Fix the bug, then try v2 again another day. Now, all aboard for your questions!",
    scene: {
      ships: 1,
      pods: [v1("a", 0), v1("b", 1), v1("c", 2)],
      wanted: 3,
      book: "Deployment",
      cam: "sea",
      cap: "deck",
      pose: "wave",
      sail: true,
      lever: true,
    },
  },
];

const hot = (ids: string[]) => ids.map((id, i) => pod(id, 0, i, { s: "hot" }));
const six = (state: PodState = "ok") => [
  ...["a", "b", "c"].map((id, i) => pod(id, 0, i, { s: state })),
  ...["d", "e", "f"].map((id, i) => pod(id, 0, i + 3, { s: state })),
];
const rush: StoryStep[] = [
  {
    who: "Crew",
    say: "Captain, look at the sea! The big sale started and boats full of users are lining up.",
    scene: {
      ships: 1,
      pods: three(),
      wanted: 3,
      book: "Autoscaler",
      cam: "wide",
      cap: "dock",
      crowd: 0.5,
      cpu: 60,
    },
  },
  {
    who: "Captain",
    say: "Our 3 copies are working too hard. Their CPU is at 90 percent, so pages get slow.",
    scene: {
      ships: 1,
      pods: hot(["a", "b", "c"]),
      wanted: 3,
      book: "Autoscaler",
      cam: "ship",
      cap: "dock",
      pose: "point",
      crowd: 1,
      cpu: 90,
    },
    cmd: {
      input: "kubectl top pods",
      output: [
        "NAME            CPU(cores)",
        "knackup-7d9-a   450m",
        "knackup-7d9-b   460m",
        "knackup-7d9-c   440m",
      ],
    },
  },
  {
    who: "Captain",
    say: "Earlier we set an autoscaler, called an HPA. It aims for 50 percent CPU, with 3 to 10 copies.",
    scene: {
      ships: 1,
      pods: hot(["a", "b", "c"]),
      wanted: 3,
      book: "Autoscaler",
      cam: "board",
      cap: "board",
      pose: "point",
      crowd: 1,
      cpu: 90,
    },
    cmd: {
      input: "kubectl get hpa knackup",
      output: [
        "NAME      TARGETS   MINPODS   MAXPODS   REPLICAS",
        "knackup   90%/50%   3         10        3",
      ],
    },
    predict: {
      question: "CPU is 90% but the goal is 50%. What will the autoscaler do?",
      options: ["Add more copies", "Remove copies", "Restart the server"],
      answer: 0,
      why: "It works out 3 copies x 90 / 50 = 5.4, rounds up to 6, and asks for 6 copies.",
    },
  },
  {
    who: "Captain",
    say: "There it goes. Wanted jumps from 3 to 6, and the crane brings 3 new copies.",
    scene: {
      ships: 1,
      pods: [
        ...hot(["a", "b", "c"]),
        ...["d", "e", "f"].map((id, i) => pod(id, 0, i + 3, { spawn: true })),
      ],
      wanted: 6,
      book: "Autoscaler",
      cam: "crane",
      cap: "crane",
      pose: "point",
      crowd: 1,
      cpu: 90,
    },
    cmd: {
      input: "kubectl get hpa knackup -w",
      output: ["knackup   90%/50%   3   10   3", "knackup   45%/50%   3   10   6"],
    },
  },
  {
    who: "Captain",
    say: "Now 6 copies share the load. CPU falls to about 45 percent and the boats move fast.",
    scene: {
      ships: 1,
      pods: six(),
      wanted: 6,
      book: "Autoscaler",
      cam: "wide",
      cap: "dock",
      pose: "point",
      crowd: 0.3,
      cpu: 45,
    },
  },
  {
    who: "Captain",
    say: "When the rush ends, it waits a few minutes, then scales back down to 3. We stop paying for idle copies.",
    scene: {
      ships: 1,
      pods: [...three(), ...["d", "e", "f"].map((id, i) => pod(id, 0, i + 3, { s: "gone" }))],
      wanted: 3,
      book: "Autoscaler",
      cam: "board",
      cap: "board",
      pose: "point",
      crowd: 0,
      cpu: 20,
    },
    cmd: {
      input: "kubectl get hpa knackup",
      output: [
        "NAME      TARGETS   MINPODS   MAXPODS   REPLICAS",
        "knackup   20%/50%   3         10        3",
      ],
    },
  },
  {
    who: "Captain",
    say: "Rush Market survived the sale. All aboard, sailor, time for your questions!",
    scene: {
      ships: 1,
      pods: three(),
      wanted: 3,
      book: "Autoscaler",
      cam: "sea",
      cap: "deck",
      pose: "wave",
      sail: true,
      crowd: 0,
    },
  },
];

const spread = (deadB = false) => [
  pod("a", 0, 0),
  pod("b", 1, 0, deadB ? { s: "off" } : {}),
  pod("c", 1, 1, deadB ? { s: "off" } : {}),
];
const serverDown: StoryStep[] = [
  {
    who: "Crew",
    say: "Captain, a storm is coming to Node Yard. What if a server dies tonight?",
    scene: { ships: 2, pods: spread(), wanted: 3, book: "Deployment", cam: "wide", cap: "dock" },
  },
  {
    who: "Captain",
    say: "We have two ships, two Nodes. One copy sails on ship A and two on ship B.",
    scene: {
      ships: 2,
      pods: spread(),
      wanted: 3,
      book: "Deployment",
      cam: "wide",
      cap: "dock",
      pose: "point",
    },
    cmd: {
      input: "kubectl get pods -o wide",
      output: [
        "NAME            STATUS    NODE",
        "knackup-7d9-a   Running   ship-a",
        "knackup-7d9-b   Running   ship-b",
        "knackup-7d9-c   Running   ship-b",
      ],
    },
  },
  {
    who: "Captain",
    say: "Let's see the storm hit. Tap ship B to cut its power, like a server dying in the data centre.",
    scene: {
      ships: 2,
      pods: spread(),
      wanted: 3,
      book: "Deployment",
      cam: "wide",
      cap: "dock",
      pose: "point",
    },
    action: { label: "Tap ship B", target: "ship-1" },
  },
  {
    who: "Captain",
    say: "Ship B went dark. Its 2 copies can't be reached, and Kubernetes marks the Node NotReady.",
    scene: {
      ships: 2,
      dead: [1],
      pods: spread(true),
      wanted: 3,
      book: "Deployment",
      cam: "wide",
      cap: "dock",
      pose: "point",
    },
    cmd: {
      input: "kubectl get nodes",
      output: ["NAME     STATUS     AGE", "ship-a   Ready      12d", "ship-b   NotReady   12d"],
    },
    predict: {
      question: "What happens to the 2 copies that were on ship B?",
      options: ["They are lost forever", "New copies start on ship A", "Everyone waits for ship B"],
      answer: 1,
      why: "The book still wants 3. After a short wait (about 5 minutes by default) Kubernetes starts them on a healthy Node.",
    },
  },
  {
    who: "Captain",
    say: "Here they come. The crane puts 2 replacement copies on ship A. Wanted 3, running 3 again.",
    scene: {
      ships: 2,
      dead: [1],
      pods: [
        pod("a", 0, 0),
        pod("b", 1, 0, { s: "gone" }),
        pod("c", 1, 1, { s: "gone" }),
        pod("d", 0, 1, { spawn: true }),
        pod("e", 0, 2, { spawn: true }),
      ],
      wanted: 3,
      book: "Deployment",
      cam: "crane",
      cap: "crane",
      pose: "point",
    },
    cmd: {
      input: "kubectl get pods -o wide",
      output: [
        "NAME            STATUS    NODE",
        "knackup-7d9-a   Running   ship-a",
        "knackup-7d9-d   Running   ship-a",
        "knackup-7d9-e   Running   ship-a",
      ],
    },
  },
  {
    who: "Captain",
    say: "Users never noticed. That's why we spread copies over many Nodes: one dead server can't sink us.",
    scene: {
      ships: 2,
      dead: [1],
      pods: [pod("a", 0, 0), pod("d", 0, 1), pod("e", 0, 2)],
      wanted: 3,
      book: "Deployment",
      cam: "board",
      cap: "board",
      pose: "wave",
    },
  },
  {
    who: "Captain",
    say: "Node Yard held through the storm. All aboard ship A for your final questions!",
    scene: {
      ships: 2,
      dead: [1],
      pods: [pod("a", 0, 0), pod("d", 0, 1), pod("e", 0, 2)],
      wanted: 3,
      book: "Deployment",
      cam: "sea",
      cap: "deck",
      pose: "wave",
      sail: true,
    },
  },
];

export const STORIES: Record<MissionId, StoryStep[]> = {
  crash,
  "bad-update": badUpdate,
  rush,
  "server-down": serverDown,
};
