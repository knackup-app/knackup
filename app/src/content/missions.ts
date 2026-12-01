/**
 * The 4 missions of v1, taken from video L01 (learn/L01-kubernetes-4-disasters).
 * Text is data: change the words here, the screens update.
 */

export type K8sMissionId = "crash" | "bad-update" | "rush" | "server-down";
export type LinuxMissionId = "disk-full" | "service-down" | "permission-denied" | "server-slow";
export type DockerMissionId = "container-exits" | "data-lost" | "image-huge" | "cant-talk";
export type MissionId = K8sMissionId | LinuxMissionId | DockerMissionId;

export type QuizQuestion = {
  question: string;
  /** The job on the incident ticket this question closes. */
  task: string;
  /** The line written to the incident log once it is fixed. */
  fixed: string;
  options: string[];
  answer: number;
  why: string;
};

export type Mission = {
  id: MissionId;
  number: number;
  district: string;
  title: string;
  hook: string;
  story: string;
  problem: string;
  fix: string[];
  playTitle: string;
  concept: string;
  oneLine: string;
  commands: string[];
  quiz: QuizQuestion[];
};

export const MISSION_XP = 100;
export const ANSWER_XP = 20;
export const REPLAY_XP = 10;

export const missions: Mission[] = [
  {
    id: "crash",
    number: 1,
    district: "Pod Docks",
    title: "The app crashes",
    hook: "One copy of the app keeps dying. Nobody is awake to restart it.",
    story:
      "Boeing 787 planes had a counter that filled up after 248 days switched on, and that could cut the power. For years the fix was a person remembering to restart the plane before day 248.",
    problem: "Software crashes. If a person must notice and restart it, users wait, maybe at 2 AM.",
    fix: [
      "You tell Kubernetes once: run 3 copies.",
      "One copy dies, so only 2 are left.",
      "Kubernetes sees that 2 is not 3 and starts a new copy by itself.",
    ],
    playTitle: "Break it. Watch it heal.",
    concept: "Self-healing",
    oneLine: "If a copy dies, Kubernetes brings it back by itself.",
    commands: [
      "kubectl get pods",
      "kubectl delete pod <one-knackup-pod-name>",
      "kubectl get pods -w",
    ],
    quiz: [
      {
        question: "You asked for 3 copies and one crashes. What does Kubernetes do?",
        task: "Confirm the cluster heals itself",
        fixed: "Self-healing confirmed: a new copy replaced the crashed one.",
        options: [
          "Waits for you to restart it",
          "Starts a new copy by itself",
          "Stops the other 2 copies too",
        ],
        answer: 1,
        why: "Kubernetes keeps checking. 2 is not 3, so it starts one more copy straight away.",
      },
      {
        question: "In Kubernetes, one running copy of your app is called a...",
        task: "Name the thing that crashed",
        fixed: "Crashed Pod identified in the report.",
        options: ["Pod", "Node", "Service"],
        answer: 0,
        why: "A Pod is one running copy. A Node is a server, and a Service is the fixed address.",
      },
      {
        question: "Which object keeps the number of copies true?",
        task: "Find what keeps 3 copies alive",
        fixed: "Deployment set as the owner of the 3 copies. Incident closed.",
        options: ["Service", "Deployment", "Namespace"],
        answer: 1,
        why: "The Deployment holds your wish (3 copies) and keeps fixing reality to match it.",
      },
    ],
  },
  {
    id: "bad-update",
    number: 2,
    district: "Rollout Row",
    title: "The bad update",
    hook: "Version 2 is broken. Stop it before every copy goes down.",
    story:
      "In July 2024 one security update went to about 8.5 million Windows computers at the same time. They all crashed, and airports in India wrote boarding passes by hand.",
    problem: "Updating every copy at once means one mistake breaks everything at once.",
    fix: [
      "A rolling update changes one copy at a time.",
      "A new copy must be healthy before an old one is removed.",
      "If the new copy never gets healthy, the update stops and the old copies keep serving users.",
      "rollout undo takes you back to the working version.",
    ],
    playTitle: "Ship it. Catch it. Undo it.",
    concept: "Rolling update and rollback",
    oneLine: "Update one copy at a time. If something goes wrong, rollout undo takes you back.",
    commands: [
      "kubectl set image deployment/knackup app=registry.k8s.io/hpa-example:v2-typo",
      "kubectl rollout status deployment/knackup --timeout=20s",
      "kubectl rollout undo deployment/knackup",
    ],
    quiz: [
      {
        question: "How does a rolling update change your copies?",
        task: "Explain how v2 was shipped",
        fixed: "Rollout method logged: one copy at a time.",
        options: ["All at the same time", "One at a time", "Only at midnight"],
        answer: 1,
        why: "One at a time, and only after the new copy is healthy. One mistake cannot break everything.",
      },
      {
        question: "The new version never gets healthy. What happens to users?",
        task: "Check the impact on users",
        fixed: "User impact checked: old v1 copies kept serving.",
        options: [
          "They see an error page",
          "The old copies keep serving them",
          "The app shuts down",
        ],
        answer: 1,
        why: "The update stops at the broken copy. The old, working copies stay up.",
      },
      {
        question: "Which command takes you back to the working version?",
        task: "Roll back to the working version",
        fixed: "Rolled back to v1. Incident closed.",
        options: ["kubectl delete deployment", "kubectl rollout undo", "kubectl get pods"],
        answer: 1,
        why: "kubectl rollout undo goes back to the previous version of the Deployment.",
      },
    ],
  },
  {
    id: "rush",
    number: 3,
    district: "Rush Market",
    title: "The traffic rush",
    hook: "Everyone clicks at 10 AM. Open more counters before the queue explodes.",
    story:
      "In the 2019 World Cup, India vs New Zealand, about 25.3 million people watched live on Hotstar at the same time. Tatkal booking at 10 AM feels the same: fine at 9:59, then everyone clicks.",
    problem:
      "Each copy can handle only so many users. With a fixed number of copies, extra users wait or fail.",
    fix: [
      "Think of supermarket billing counters: a long queue opens more counters.",
      "The autoscaler (HPA) watches CPU. Over 50 percent means add copies.",
      "When the crowd leaves, copies come back down, so you do not pay for idle ones.",
    ],
    playTitle: "Bring the crowd.",
    concept: "Autoscaling",
    oneLine: "When the crowd grows, copies grow by themselves. When it leaves, they come down.",
    commands: [
      "kubectl autoscale deployment knackup --cpu-percent=50 --min=2 --max=10",
      "kubectl get hpa -w",
    ],
    quiz: [
      {
        question: "What did our autoscaler watch to decide when to add copies?",
        task: "Find the signal that triggers scaling",
        fixed: "Scaling signal logged: CPU use.",
        options: ["Disk space", "Average CPU", "Time of day"],
        answer: 1,
        why: "Our rule: when average CPU goes over 50 percent, add copies.",
      },
      {
        question: "The crowd leaves. What happens to the extra copies?",
        task: "Plan for after the rush",
        fixed: "Scale-down confirmed: extra copies removed after the rush.",
        options: ["They stay forever", "They come back down to the minimum", "The app restarts"],
        answer: 1,
        why: "After the load drops, the autoscaler scales back down (to 2 in our lab).",
      },
      {
        question: "HPA stands for...",
        task: "Name the tool that saved the sale",
        fixed: "Horizontal Pod Autoscaler noted in the report. Incident closed.",
        options: ["High Power App", "Horizontal Pod Autoscaler", "Host Port Adapter"],
        answer: 1,
        why: "Horizontal means more copies side by side, not a bigger single copy.",
      },
    ],
  },
  {
    id: "server-down",
    number: 4,
    district: "Node Yard",
    title: "The server dies",
    hook: "A whole server just lost power. Get its work running somewhere else.",
    story:
      "On 28 February 2017 at AWS, one value typed wrong removed far more servers than planned. Many websites went down for hours.",
    problem: "Servers will fail one day. The work on them must move somewhere else by itself.",
    fix: [
      "Kubernetes marks the dead server NotReady.",
      "It waits a little, in case it is a short network blip. 5 minutes by default, 30 seconds in our lab.",
      "The scheduler then starts the lost copies on healthy servers, like a delivery app picking a rider.",
    ],
    playTitle: "Pull the plug.",
    concept: "Moving work to healthy servers",
    oneLine: "When a server dies, Kubernetes moves its copies to healthy servers.",
    commands: [
      "kubectl get pods -o wide",
      "docker stop l01-worker2",
      "kubectl get nodes -w",
      "kubectl get pods -o wide -w",
    ],
    quiz: [
      {
        question: "A server stops answering. What does Kubernetes mark it as?",
        task: "Read the dead server's status",
        fixed: "Server status logged: NotReady.",
        options: ["NotReady", "Deleted", "Paused"],
        answer: 0,
        why: "It becomes NotReady first. Kubernetes waits a little before moving the work.",
      },
      {
        question: "Who decides which server runs each copy?",
        task: "Find who moved the copies",
        fixed: "Scheduler credited for placing the new copies.",
        options: ["The scheduler", "The user", "The Service"],
        answer: 0,
        why: "The scheduler picks a healthy server for each copy, like a delivery app picking a rider.",
      },
      {
        question: "Why does Kubernetes wait before moving the copies?",
        task: "Explain the 5 minute wait",
        fixed: "Wait explained: avoid moving copies on a short blip. Incident closed.",
        options: ["To save power", "It might be a short network blip", "It needs your permission"],
        answer: 1,
        why: "A short blip should not move everything. By default it waits 5 minutes.",
      },
    ],
  },
];

/** Kubernetes missions only. Use getMission from "./islands" to look up any island's mission. */
export function getK8sMission(id: string) {
  return missions.find((m) => m.id === id);
}
