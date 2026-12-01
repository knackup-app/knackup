/**
 * The "backend view" story for each mission, told by the captain in a 3D harbor.
 * Ships are servers (Nodes), containers are copies of the app (Pods),
 * and the harbor master's book is the Deployment (what we want).
 * Each step is a full picture of the harbor; the scene animates from one step to the next.
 * Text is data: change the words here, the story updates.
 */
import type { K8sMissionId } from "./missions";
import type { RoomScene } from "./room";
import type { YardScene } from "./yard";
import type { TermLevel } from "./terminal";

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
  cordon?: number[]; // ships closed to new copies (maintenance)
  note?: string; // an extra line on the board, e.g. the memory limit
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
  /** The harbor (Kubernetes), the engine room (Linux) or the container yard (Docker). */
  scene: Scene | RoomScene | YardScene;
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

export const STORIES: Record<K8sMissionId, StoryStep[]> = {
  crash,
  "bad-update": badUpdate,
  rush,
  "server-down": serverDown,
};

/* ---------------- Second situations: same idea, a different real cause ---------------- */

const oom: StoryStep[] = [
  {
    who: "Crew",
    say: "Captain, the same copy keeps restarting! It comes up, works for a minute, then dies again.",
    scene: {
      ships: 1,
      pods: three(),
      wanted: 3,
      book: "Deployment",
      cam: "wide",
      cap: "dock",
      note: "Memory limit: 512 MB per copy",
    },
  },
  {
    who: "Captain",
    say: "Every copy has a memory limit written in the book: 512 MB. Watch container B. Tonight's big report job is eating memory.",
    scene: {
      ships: 1,
      pods: three({ b: { s: "hot" } }),
      wanted: 3,
      book: "Deployment",
      cam: "ship",
      cap: "dock",
      pose: "point",
      note: "Memory limit: 512 MB per copy",
    },
    cmd: {
      input: "kubectl top pods",
      output: [
        "NAME            MEMORY",
        "knackup-7d9-a   180Mi",
        "knackup-7d9-b   498Mi",
        "knackup-7d9-c   175Mi",
      ],
    },
  },
  {
    who: "Captain",
    say: "It crossed 512 MB, so Linux killed it. Kubernetes calls that OOMKilled, out of memory, and restarts it in the same place.",
    scene: {
      ships: 1,
      pods: three({ b: { s: "broken" } }),
      wanted: 3,
      book: "Deployment",
      cam: "ship",
      cap: "dock",
      pose: "point",
      note: "Memory limit: 512 MB per copy",
    },
    cmd: {
      input: "kubectl get pods",
      output: [
        "NAME            READY   STATUS      RESTARTS",
        "knackup-7d9-a   1/1     Running     0",
        "knackup-7d9-b   0/1     OOMKilled   3",
        "knackup-7d9-c   1/1     Running     0",
      ],
    },
    predict: {
      question: "It restarts, then dies again. Why does a restart not fix it?",
      options: [
        "Kubernetes is broken",
        "The job needs more memory than the limit allows",
        "The ship is too small",
      ],
      answer: 1,
      why: "A restart gives a fresh copy, but the same job needs more than 512 MB again. Same input, same crash. This loop is called CrashLoopBackOff.",
    },
  },
  {
    who: "Captain",
    say: "Self-healing restarts copies. Fixing the cause is our job. Tap the board to raise the memory limit to 1 GB.",
    scene: {
      ships: 1,
      pods: three({ b: { s: "broken" } }),
      wanted: 3,
      book: "Deployment",
      cam: "board",
      cap: "board",
      pose: "point",
      note: "Memory limit: 512 MB per copy",
    },
    action: { label: "Tap the board", target: "board" },
  },
  {
    who: "Captain",
    say: "The book changed, so Kubernetes rolls out new copies with the 1 GB limit, one at a time.",
    scene: {
      ships: 1,
      pods: [
        pod("a", 0, 0, { s: "gone" }),
        pod("b", 0, 1, { s: "gone" }),
        pod("c", 0, 2, { s: "gone" }),
        ...["d", "e", "f"].map((id, i) => pod(id, 0, i + 3, { spawn: true })),
      ],
      wanted: 3,
      book: "Deployment",
      cam: "crane",
      cap: "crane",
      pose: "point",
      note: "Memory limit: 1 GB per copy",
    },
    cmd: {
      input: "kubectl set resources deployment/knackup --limits=memory=1Gi",
      output: ["deployment.apps/knackup resource requirements updated"],
    },
  },
  {
    who: "Captain",
    say: "The report now peaks at 700 MB, safely under 1 GB. No more restarts. Remember: find out why a copy dies, don't just let it restart.",
    scene: {
      ships: 1,
      pods: ["d", "e", "f"].map((id, i) => pod(id, 0, i + 3)),
      wanted: 3,
      book: "Deployment",
      cam: "board",
      cap: "board",
      pose: "wave",
      note: "Memory limit: 1 GB per copy",
    },
    cmd: {
      input: "kubectl get pods",
      output: [
        "NAME            READY   STATUS    RESTARTS",
        "knackup-8f2-d   1/1     Running   0",
        "knackup-8f2-e   1/1     Running   0",
        "knackup-8f2-f   1/1     Running   0",
      ],
    },
  },
  {
    who: "Captain",
    say: "Pod Docks is stable. All aboard, sailor, the ticket is waiting for you!",
    scene: {
      ships: 1,
      pods: ["d", "e", "f"].map((id, i) => pod(id, 0, i + 3)),
      wanted: 3,
      book: "Deployment",
      cam: "sea",
      cap: "deck",
      pose: "wave",
      sail: true,
    },
  },
];

const typo: StoryStep[] = [
  {
    who: "Crew",
    say: "Captain, the v2 rollout has been stuck for 3 minutes. Nothing moves!",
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
    say: "Read the book. It asks for the image knackup:v2.0-fnal. Kubernetes must download that image from the image store, the registry.",
    scene: {
      ships: 1,
      pods: [v1("a", 0), v1("b", 1), v1("c", 2)],
      wanted: 3,
      book: "Deployment",
      cam: "board",
      cap: "board",
      pose: "point",
      note: "Image: knackup:v2.0-fnal",
    },
    cmd: {
      input: "kubectl set image deployment/knackup app=knackup:v2.0-fnal",
      output: ["deployment.apps/knackup image updated"],
    },
  },
  {
    who: "Captain",
    say: "The crane brings a new copy, but its image can't be found. Someone typed fnal instead of final. The copy stays empty and grey.",
    scene: {
      ships: 1,
      pods: [v1("a", 0), v1("b", 1), v1("c", 2), pod("n", 0, 4, { v: 2, s: "off", spawn: true })],
      wanted: 3,
      book: "Deployment",
      cam: "crane",
      cap: "crane",
      pose: "point",
      note: "Image: knackup:v2.0-fnal",
    },
    cmd: {
      input: "kubectl get pods",
      output: [
        "NAME             READY   STATUS             RESTARTS",
        "knackup-v1-a     1/1     Running            0",
        "knackup-v1-b     1/1     Running            0",
        "knackup-v1-c     1/1     Running            0",
        "knackup-v2-n     0/1     ImagePullBackOff   0",
      ],
    },
    predict: {
      question: "Are users hurt right now?",
      options: [
        "Yes, the app is down",
        "No, the 3 old v1 copies still serve them",
        "Only half of the users",
      ],
      answer: 1,
      why: "The rollout waits for the new copy to be healthy before removing an old one. It never got healthy, so v1 keeps serving everyone.",
    },
  },
  {
    who: "Captain",
    say: "Easy fix. Tap the board and correct the image name to knackup:v2.0-final.",
    scene: {
      ships: 1,
      pods: [v1("a", 0), v1("b", 1), v1("c", 2), pod("n", 0, 4, { v: 2, s: "off" })],
      wanted: 3,
      book: "Deployment",
      cam: "board",
      cap: "board",
      pose: "point",
      note: "Image: knackup:v2.0-fnal",
    },
    action: { label: "Tap the board", target: "board" },
  },
  {
    who: "Captain",
    say: "Now the image downloads. New v2 copies arrive, and each old v1 copy leaves only after a new one is healthy.",
    scene: {
      ships: 1,
      pods: [
        v1("a", 0, { s: "gone" }),
        v1("b", 1, { s: "gone" }),
        v1("c", 2, { s: "gone" }),
        pod("n", 0, 4, { v: 2, s: "gone" }),
        ...["d", "e", "f"].map((id, i) => pod(id, 0, i, { v: 2, spawn: true })),
      ],
      wanted: 3,
      book: "Deployment",
      cam: "crane",
      cap: "crane",
      pose: "point",
      note: "Image: knackup:v2.0-final",
    },
    cmd: {
      input: "kubectl rollout status deployment/knackup",
      output: ['deployment "knackup" successfully rolled out'],
    },
  },
  {
    who: "Captain",
    say: "All 3 copies run v2. A broken image never reached users. The rollout simply waited. Now go close that ticket!",
    scene: {
      ships: 1,
      pods: ["d", "e", "f"].map((id, i) => pod(id, 0, i, { v: 2 })),
      wanted: 3,
      book: "Deployment",
      cam: "sea",
      cap: "deck",
      pose: "wave",
      sail: true,
    },
  },
];

const blind: StoryStep[] = [
  {
    who: "Crew",
    say: "Captain! The flash sale is on, every page is slow, and the autoscaler is not adding copies!",
    scene: {
      ships: 1,
      pods: hot(["a", "b", "c"]),
      wanted: 3,
      book: "Autoscaler",
      cam: "wide",
      cap: "dock",
      crowd: 1,
      cpu: 95,
    },
  },
  {
    who: "Captain",
    say: "Look at the autoscaler's target. It says unknown. It cannot measure the CPU at all.",
    scene: {
      ships: 1,
      pods: hot(["a", "b", "c"]),
      wanted: 3,
      book: "Autoscaler",
      cam: "board",
      cap: "board",
      pose: "point",
      crowd: 1,
      cpu: 95,
      note: "Target: <unknown>/50%",
    },
    cmd: {
      input: "kubectl get hpa knackup",
      output: [
        "NAME      TARGETS         MINPODS   MAXPODS   REPLICAS",
        "knackup   <unknown>/50%   3         10        3",
      ],
    },
    predict: {
      question: "Why can't the autoscaler measure CPU percent?",
      options: [
        "The servers are too old",
        "The copies never said how much CPU they need",
        "The sale is too big",
      ],
      answer: 1,
      why: "CPU percent is measured against each copy's CPU request. With no request in the book, 50% of what? It has nothing to compare with.",
    },
  },
  {
    who: "Captain",
    say: "Tap the board and add a CPU request: each copy asks for 500m, half a CPU core.",
    scene: {
      ships: 1,
      pods: hot(["a", "b", "c"]),
      wanted: 3,
      book: "Autoscaler",
      cam: "board",
      cap: "board",
      pose: "point",
      crowd: 1,
      cpu: 95,
      note: "Target: <unknown>/50%",
    },
    action: { label: "Tap the board", target: "board" },
  },
  {
    who: "Captain",
    say: "The copies restart with their request. Now it reads 95% and asks for 3 x 95 / 50 = 5.7, rounded up to 6 copies.",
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
      cpu: 95,
      note: "Target: 95%/50%",
    },
    cmd: {
      input: "kubectl set resources deployment/knackup --requests=cpu=500m",
      output: ["deployment.apps/knackup resource requirements updated"],
    },
  },
  {
    who: "Captain",
    say: "6 copies share the load at about 48 percent each, and the queue clears. Always give copies a CPU request.",
    scene: {
      ships: 1,
      pods: six(),
      wanted: 6,
      book: "Autoscaler",
      cam: "wide",
      cap: "dock",
      pose: "point",
      crowd: 0.2,
      cpu: 48,
      note: "Target: 48%/50%",
    },
    cmd: {
      input: "kubectl get hpa knackup",
      output: [
        "NAME      TARGETS   MINPODS   MAXPODS   REPLICAS",
        "knackup   48%/50%   3         10        6",
      ],
    },
  },
  {
    who: "Captain",
    say: "The sale is saved. All aboard, your ticket is waiting!",
    scene: {
      ships: 1,
      pods: six(),
      wanted: 6,
      book: "Autoscaler",
      cam: "sea",
      cap: "deck",
      pose: "wave",
      sail: true,
      crowd: 0,
    },
  },
];

const drain: StoryStep[] = [
  {
    who: "Crew",
    say: "Captain, ship B needs a security patch this morning. Can we take it offline without users noticing?",
    scene: { ships: 2, pods: spread(), wanted: 3, book: "Deployment", cam: "wide", cap: "dock" },
  },
  {
    who: "Captain",
    say: "Step one: cordon ship B. That puts up a sign: no new copies may board it.",
    scene: {
      ships: 2,
      cordon: [1],
      pods: spread(),
      wanted: 3,
      book: "Deployment",
      cam: "wide",
      cap: "dock",
      pose: "point",
    },
    cmd: { input: "kubectl cordon ship-b", output: ["node/ship-b cordoned"] },
    predict: {
      question: "Ship B is cordoned. What happens to the 2 copies already on it?",
      options: [
        "They stop at once",
        "They keep running until we drain the ship",
        "They jump to ship A by themselves",
      ],
      answer: 1,
      why: "Cordon only blocks new copies. Copies already on board keep running until you drain the ship.",
    },
  },
  {
    who: "Captain",
    say: "Step two: drain it. Tap ship B to move its copies off gently.",
    scene: {
      ships: 2,
      cordon: [1],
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
    say: "Drain asks each copy on ship B to stop politely, and Kubernetes starts its replacement on ship A right away.",
    scene: {
      ships: 2,
      cordon: [1],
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
      input: "kubectl drain ship-b --ignore-daemonsets",
      output: [
        "evicting pod default/knackup-7d9-b",
        "evicting pod default/knackup-7d9-c",
        "node/ship-b drained",
      ],
    },
  },
  {
    who: "Captain",
    say: "Ship B is empty, so the engineers switch it off and patch it. Users never noticed.",
    scene: {
      ships: 2,
      cordon: [1],
      dead: [1],
      pods: [pod("a", 0, 0), pod("d", 0, 1), pod("e", 0, 2)],
      wanted: 3,
      book: "Deployment",
      cam: "wide",
      cap: "dock",
      pose: "point",
    },
  },
  {
    who: "Captain",
    say: "Patched and back on. Uncordon it, and new copies may board ship B again.",
    scene: {
      ships: 2,
      pods: [pod("a", 0, 0), pod("d", 0, 1), pod("e", 0, 2)],
      wanted: 3,
      book: "Deployment",
      cam: "board",
      cap: "board",
      pose: "wave",
    },
    cmd: { input: "kubectl uncordon ship-b", output: ["node/ship-b uncordoned"] },
  },
  {
    who: "Captain",
    say: "That's planned maintenance done right. All aboard ship A, sailor!",
    scene: {
      ships: 2,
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

export type Beat = { time: string; who: "Pager" | "Crew" | "Users" | "Log"; text: string };
export type Situation = {
  name: string;
  /** The incident, told as a short story before any work starts. */
  incident: Beat[];
  /** For situation 2 (situation 1 uses the mission's true story). */
  real?: string;
  steps: StoryStep[];
  /** The "your turn" terminal game (Linux and Docker islands). */
  terminal?: TermLevel;
};

export const SITUATIONS: Record<K8sMissionId, Situation[]> = {
  crash: [
    {
      name: "A bug crashes a copy",
      incident: [
        {
          time: "02:10",
          who: "Log",
          text: "Pod Docks runs 3 copies of the app. Everyone is asleep.",
        },
        { time: "02:14", who: "Log", text: "A rare bug hits one copy. It crashes." },
        { time: "02:14", who: "Pager", text: "knackup-7d9-b crashed" },
        {
          time: "02:15",
          who: "Crew",
          text: "Captain! The app keeps dying and nobody is awake to restart it.",
        },
      ],
      steps: crash,
    },
    {
      name: "Out of memory",
      incident: [
        {
          time: "19:40",
          who: "Log",
          text: "A customer starts a big report. One copy picks up the job.",
        },
        { time: "19:52", who: "Log", text: "Its memory climbs: 200 MB, 400 MB, 500 MB..." },
        { time: "19:53", who: "Pager", text: "knackup-7d9-b restarted 3 times in 5 minutes" },
        { time: "19:54", who: "Users", text: "My report never finishes. The page just reloads!" },
      ],
      real: "Running out of memory is one of the most common reasons a copy dies in Kubernetes. The status says OOMKilled: Linux stopped the program because it used more memory than its limit.",
      steps: oom,
    },
  ],
  "bad-update": [
    {
      name: "A buggy new version",
      incident: [
        { time: "15:00", who: "Log", text: "The team finishes version 2 of the app." },
        { time: "15:02", who: "Log", text: "The deploy starts. The first v2 copy boots." },
        { time: "15:03", who: "Pager", text: "knackup-v2 in CrashLoopBackOff" },
        { time: "15:04", who: "Crew", text: "Captain, the new version keeps crashing!" },
      ],
      steps: badUpdate,
    },
    {
      name: "A typo in the image name",
      incident: [
        {
          time: "16:05",
          who: "Log",
          text: "A developer types the new image tag by hand: v2.0-fnal.",
        },
        {
          time: "16:06",
          who: "Log",
          text: "The deploy starts. The first v2 copy waits for its image.",
        },
        { time: "16:09", who: "Pager", text: "Rollout of knackup stuck for 3 minutes" },
        { time: "16:09", who: "Crew", text: "Captain, the rollout is frozen. Nothing moves!" },
      ],
      real: "ImagePullBackOff is one of the most common deploy problems. A single wrong letter in an image name or tag means Kubernetes cannot download it, so the new copy never starts.",
      steps: typo,
    },
  ],
  rush: [
    {
      name: "The big sale",
      incident: [
        { time: "10:59", who: "Log", text: "A big sale is announced on social media." },
        { time: "11:00", who: "Users", text: "Thousands of people open the app at once." },
        { time: "11:02", who: "Pager", text: "CPU at 90% on all knackup copies" },
        {
          time: "11:03",
          who: "Crew",
          text: "Captain, look at the sea! Boats full of users are lining up.",
        },
      ],
      steps: rush,
    },
    {
      name: "The autoscaler is blind",
      incident: [
        { time: "11:00", who: "Log", text: "A flash sale starts. Traffic triples in 2 minutes." },
        { time: "11:03", who: "Pager", text: "CPU at 95%. Pages take 8 seconds." },
        {
          time: "11:05",
          who: "Log",
          text: "The autoscaler is on, but it has not added a single copy.",
        },
        { time: "11:05", who: "Crew", text: "Captain, why is the autoscaler doing nothing?" },
      ],
      real: "An autoscaler that shows <unknown> is a very common beginner problem. The CPU percent is worked out against each copy's CPU request, so without a request it has nothing to measure against.",
      steps: blind,
    },
  ],
  "server-down": [
    {
      name: "A server dies in a storm",
      incident: [
        { time: "21:30", who: "Log", text: "A storm reaches Node Yard." },
        { time: "21:42", who: "Log", text: "Ship B loses power without warning." },
        { time: "21:42", who: "Pager", text: "node ship-b NotReady" },
        { time: "21:43", who: "Crew", text: "Captain, two of our copies just vanished!" },
      ],
      steps: serverDown,
    },
    {
      name: "Planned maintenance",
      incident: [
        {
          time: "Sun 05:30",
          who: "Log",
          text: "A security patch is out for the servers' operating system.",
        },
        { time: "Sun 05:45", who: "Log", text: "Ship B must be switched off to install it." },
        {
          time: "Sun 06:00",
          who: "Crew",
          text: "Captain, can we patch ship B without users noticing?",
        },
      ],
      real: "Servers need patches and upgrades all the time. Teams use cordon and drain to move the work off a server gently first, so users see nothing.",
      steps: drain,
    },
  ],
};
