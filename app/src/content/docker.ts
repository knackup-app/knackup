/**
 * Docker Yard: packing apps into containers. 4 stops, each with 2 situations.
 * Messages follow real Docker CLI and BuildKit output (long columns shortened where noted).
 * Text is data: change the words here, the screens update.
 */
import type { Mission } from "./missions";
import type { Situation } from "./stories";
import type { YardContainer, YardImage, YardScene, YardVolume } from "./yard";

export const dockerMissions: Mission[] = [
  {
    id: "container-exits",
    number: 1,
    district: "Launch Pad",
    title: "The container won't start",
    hook: "You start the app's container and it dies a second later.",
    story:
      "A container that exits at once is the most common Docker problem. The answer is almost always in docker logs.",
    problem: "If the container stops, the app inside it is gone, and users get nothing.",
    fix: [
      "docker ps -a also shows stopped containers and their exit code.",
      "docker logs shows what the app printed before it died.",
      "Fix the setting or the port, then start a new container.",
    ],
    playTitle: "Launch it properly.",
    concept: "Reading container status and logs",
    oneLine: "docker ps -a shows stopped containers; docker logs shows why they stopped.",
    commands: ["docker ps -a", "docker logs shop", "docker run -d --name shop -p 8080:80 shop:1.0"],
    quiz: [
      {
        question:
          "docker ps shows nothing, but you just started a container. Which command also shows stopped ones?",
        task: "Find the stopped container",
        fixed: "Found it: shop, Exited (1).",
        options: ["docker images", "docker ps -a", "docker start"],
        answer: 1,
        why: "docker ps lists running containers only. -a (all) adds stopped ones, with their exit code.",
      },
      {
        question: "Where do you read why the container stopped?",
        task: "Read why it stopped",
        fixed: "Reason found in docker logs.",
        options: ["docker logs shop", "docker inspect --help", "docker version"],
        answer: 0,
        why: "docker logs prints what the app wrote to its output before it stopped, even after it exited.",
      },
      {
        question: "What does -p 8080:80 mean?",
        task: "Open the right door",
        fixed: "Port 8080 on the host now leads to port 80 inside. Incident closed.",
        options: [
          "Port 80 on the host goes to 8080 in the container",
          "Port 8080 on the host goes to port 80 in the container",
          "The container gets 8080 MB of memory",
        ],
        answer: 1,
        why: "It is always host:container. Visitors use 8080 on the server; Docker forwards them to 80 inside.",
      },
    ],
  },
  {
    id: "data-lost",
    number: 2,
    district: "Storage Sheds",
    title: "The data vanished",
    hook: "After an update, every uploaded photo is gone.",
    story:
      "Files written inside a container are deleted with the container. Volumes keep data safe outside it.",
    problem:
      "Containers are thrown away and replaced all the time. Any data inside goes with them.",
    fix: [
      "docker rm deletes the container and everything written inside it.",
      "A named volume keeps data outside the container.",
      "Mount it with -v name:/path, and it survives every update.",
    ],
    playTitle: "Keep the cargo safe.",
    concept: "Volumes and bind mounts",
    oneLine: "Data written inside a container dies with it; mount a volume to keep it.",
    commands: [
      "docker volume create uploads",
      "docker run -d --name shop -v uploads:/app/uploads shop:1.1",
      "docker volume ls",
    ],
    quiz: [
      {
        question: "You remove a container with docker rm. What happens to files written inside it?",
        task: "Explain where the photos went",
        fixed: "Cause logged: photos were inside the old container.",
        options: [
          "They move to the new container",
          "They are deleted with it",
          "They go to the image",
        ],
        answer: 1,
        why: "Each container has its own writable layer. docker rm deletes it, and every file in it.",
      },
      {
        question: "Which flag mounts the named volume uploads at /app/uploads?",
        task: "Plug in a volume",
        fixed: "Volume uploads mounted at /app/uploads.",
        options: ["-p uploads:/app/uploads", "-e uploads=/app/uploads", "-v uploads:/app/uploads"],
        answer: 2,
        why: "-v name:/path mounts a volume. -p is for ports and -e is for settings (environment variables).",
      },
      {
        question:
          "With -v /srv/shop/uplods:/app/uploads, the folder /srv/shop/uplods does not exist. What does Docker do?",
        task: "Check the mount path",
        fixed: "Mount path fixed. Incident closed.",
        options: [
          "Refuses to start",
          "Creates an empty folder there",
          "Uses /srv/shop/uploads instead",
        ],
        answer: 1,
        why: "With -v, Docker creates a missing host folder, empty. So a typo starts fine and shows no files. --mount would refuse instead.",
      },
    ],
  },
  {
    id: "image-huge",
    number: 3,
    district: "Build Crane",
    title: "Builds are huge and slow",
    hook: "Every deploy downloads a 1 GB image and every build takes minutes.",
    story:
      "Image size and build speed come down to two things: the base image you start from, and the order of steps in the Dockerfile.",
    problem: "Big images are slow to download and start. Slow builds slow down every fix.",
    fix: [
      "docker images shows each image's size.",
      "A slim base image like node:20-alpine is far smaller than node:20.",
      "Copy package files and install before copying the code, so the install step stays cached.",
    ],
    playTitle: "Trim the cargo.",
    concept: "Image layers and the build cache",
    oneLine:
      "Each Dockerfile step is a layer; small bases and smart order keep images small and builds fast.",
    commands: ["docker images", "docker history shop:1.0", "docker build -t shop:1.1 ."],
    quiz: [
      {
        question: "Which command lists your images and their sizes?",
        task: "Measure the image",
        fixed: "Measured: shop:1.0 is about 1.1 GB.",
        options: ["docker ps", "docker images", "docker logs"],
        answer: 1,
        why: "docker images (or docker image ls) shows every image with its size.",
      },
      {
        question: "Why does FROM node:20-alpine make a smaller image than FROM node:20?",
        task: "Pick a slimmer base",
        fixed: "Base switched to node:20-alpine.",
        options: [
          "Alpine is a tiny Linux base with far fewer files",
          "Alpine compresses your code",
          "Alpine removes your node_modules",
        ],
        answer: 0,
        why: "The base image is the bottom layer of everything. Alpine Linux is a few MB; the full Debian-based node:20 has far more inside.",
      },
      {
        question: "Why copy package.json and run npm ci before COPY . . ?",
        task: "Keep the install step cached",
        fixed: "Dockerfile reordered. Builds use the cache. Incident closed.",
        options: [
          "So the install layer is reused when only code changes",
          "Because npm needs to run first",
          "To make the image bigger",
        ],
        answer: 0,
        why: "Docker reuses a layer while nothing before it changed. If code is copied first, every code change reruns the install.",
      },
    ],
  },
  {
    id: "cant-talk",
    number: 4,
    district: "Signal Tower",
    title: "Containers can't talk",
    hook: "The app can't reach its database, and the website can't be reached either.",
    story:
      "Docker networking trips up almost everyone once: names only resolve on your own networks, and apps must listen on all addresses.",
    problem:
      "Each container has its own network. Wrong settings leave the app cut off from the database or the world.",
    fix: [
      "On the default bridge network, containers can't find each other by name.",
      "On a network you create, Docker's DNS lets containers use names like db.",
      "Inside a container, the app must listen on 0.0.0.0, not 127.0.0.1.",
    ],
    playTitle: "Connect the yard.",
    concept: "Docker networks and ports",
    oneLine: "Put containers on your own network to use names; listen on 0.0.0.0 to be reachable.",
    commands: [
      "docker network create shopnet",
      "docker network connect shopnet db",
      "docker logs shop",
    ],
    quiz: [
      {
        question:
          "On Docker's default bridge network, can the app reach the database by the name db?",
        task: "Explain the lookup error",
        fixed: "Cause logged: default bridge has no name lookup.",
        options: ["Yes, always", "No, names only work on networks you create", "Only on Tuesdays"],
        answer: 1,
        why: "Docker's built-in DNS works on user-defined networks. The default bridge network only knows IP addresses.",
      },
      {
        question: "Which command makes a new network?",
        task: "Build a shared network",
        fixed: "Network shopnet created and both containers joined.",
        options: [
          "docker network create shopnet",
          "docker run shopnet",
          "docker volume create shopnet",
        ],
        answer: 0,
        why: "docker network create makes a user-defined bridge network. docker network connect adds containers to it.",
      },
      {
        question:
          "Inside a container the app listens on 127.0.0.1:3000. Why can't -p 8080:3000 reach it?",
        task: "Open the app to the port",
        fixed: "App now listens on 0.0.0.0. Incident closed.",
        options: [
          "127.0.0.1 inside the container only accepts calls from inside that container",
          "Port 3000 is too high",
          "Docker blocks all ports",
        ],
        answer: 0,
        why: "Docker forwards traffic to the container's own network address. An app listening only on 127.0.0.1 never hears it. Use 0.0.0.0.",
      },
    ],
  },
];

/* ---------------- Story helpers ---------------- */

const yard = (y: Omit<YardScene, "kind">): YardScene => ({ kind: "yard", ...y });
const shop = (o: Partial<YardContainer> = {}): YardContainer => ({
  id: "shop",
  name: "shop",
  image: "shop:1.0",
  s: "up",
  ...o,
});
const PS_HEAD = "CONTAINER ID   IMAGE      STATUS                     PORTS                  NAMES";
// Note: docker ps also prints COMMAND and CREATED columns; we leave them out so lines fit a phone.

/* ---------------- Container won't start ---------------- */

const exitEnv: Situation = {
  name: "A missing setting",
  incident: [
    {
      time: "09:00",
      who: "Log",
      text: "A new version of the shop app is packed into the image shop:1.0.",
    },
    {
      time: "09:02",
      who: "Log",
      text: "The team starts it with docker run. The terminal says nothing is wrong.",
    },
    { time: "09:03", who: "Pager", text: "shop.example: connection refused" },
    {
      time: "09:03",
      who: "Crew",
      text: "Captain, I started the shop container, but the site is dead!",
    },
  ],
  real: "A container that exits at once is the most common Docker problem. docker run -d returns as soon as the container starts, so you only see the crash in docker ps -a and docker logs.",
  steps: [
    {
      who: "Crew",
      say: "Captain, I ran the shop container a minute ago. Now docker ps shows nothing at all!",
      scene: yard({
        cam: "wide",
        cap: "gate",
        containers: [shop({ s: "exited", port: "8080:80" })],
      }),
      cmd: { input: "docker ps", output: [PS_HEAD] },
    },
    {
      who: "Captain",
      say: "This is our container yard: one Docker server. docker ps only shows running containers. Add -a to see the stopped ones too.",
      scene: yard({
        cam: "containers",
        cap: "containers",
        pose: "point",
        containers: [shop({ s: "exited", port: "8080:80" })],
      }),
      cmd: {
        input: "docker ps -a",
        output: [
          PS_HEAD,
          "3f2a1b9c0d11   shop:1.0   Exited (1) 40 seconds ago                         shop",
        ],
      },
    },
    {
      who: "Captain",
      say: "Exited with code 1: the app quit with an error. docker logs shows what it said before it died.",
      scene: yard({
        cam: "containers",
        cap: "containers",
        pose: "point",
        containers: [shop({ s: "exited", port: "8080:80" })],
      }),
      cmd: {
        input: "docker logs shop",
        output: ["Starting shop v1.0", "Error: DATABASE_URL is not set"],
      },
      predict: {
        question: "The app needs a setting called DATABASE_URL. How do we give it one?",
        options: [
          "Rebuild the image with a bigger disk",
          "Pass it with -e when we run the container",
          "Restart Docker",
        ],
        answer: 1,
        why: "-e NAME=value sets an environment variable inside the container. Apps read settings like this at start.",
      },
    },
    {
      who: "Captain",
      say: "A stopped container can't get new settings. Tap the shop container to remove it and launch a new one with the setting.",
      scene: yard({
        cam: "containers",
        cap: "containers",
        pose: "point",
        containers: [shop({ s: "exited", port: "8080:80" })],
      }),
      action: { label: "Tap the shop container", target: "shop" },
    },
    {
      who: "Captain",
      say: "Up and running, with port 8080 on the server leading to port 80 inside.",
      scene: yard({
        cam: "containers",
        cap: "containers",
        pose: "wave",
        containers: [shop({ port: "8080:80" })],
      }),
      cmd: {
        input:
          "docker rm shop && docker run -d --name shop -e DATABASE_URL=postgres://db:5432/shop -p 8080:80 shop:1.0",
        output: ["shop", "9b8c7d6e5f40a1b2c3d4e5f60718293a4b5c6d7e8f9012345678901234567890"],
      },
    },
    {
      who: "Captain",
      say: "Rule of the yard: when a container dies, read its logs first. Your turn, sailor!",
      scene: yard({
        cam: "wide",
        cap: "gate",
        pose: "wave",
        containers: [shop({ port: "8080:80" })],
      }),
      cmd: {
        input: "docker ps",
        output: [
          PS_HEAD,
          "9b8c7d6e5f40   shop:1.0   Up 12 seconds              0.0.0.0:8080->80/tcp   shop",
        ],
      },
    },
  ],
  terminal: {
    host: "yard-1",
    user: "captain",
    intro: [
      "Pager: shop.example: connection refused.",
      "Find the dead container, read why, and launch it properly.",
    ],
    steps: [
      {
        goal: "List all containers, stopped ones too",
        accept: ["docker ps -a", "docker ps --all", "docker container ls -a"],
        output: [
          PS_HEAD,
          "3f2a1b9c0d11   shop:1.0   Exited (1) 40 seconds ago                         shop",
        ],
        hint: "docker ps only shows running ones. Add -a.",
        decoys: ["docker images", "docker start"],
      },
      {
        goal: "Read the shop container's logs",
        accept: ["docker logs shop", "docker logs 3f2a1b9c0d11", "docker container logs shop"],
        output: ["Starting shop v1.0", "Error: DATABASE_URL is not set"],
        hint: "docker logs <name>",
        decoys: ["docker inspect --help", "cat shop.log"],
      },
      {
        goal: "Remove the stopped container",
        accept: ["docker rm shop", "docker container rm shop"],
        output: ["shop"],
        hint: "docker rm <name> removes a stopped container.",
        decoys: ["docker rmi shop:1.0", "docker stop docker"],
      },
      {
        goal: "Run it again with DATABASE_URL=postgres://db:5432/shop and port 8080:80",
        accept: [
          "docker run -d --name shop -e DATABASE_URL=postgres://db:5432/shop -p 8080:80 shop:1.0",
          "docker run -d --name shop -p 8080:80 -e DATABASE_URL=postgres://db:5432/shop shop:1.0",
        ],
        output: ["9b8c7d6e5f40a1b2c3d4e5f60718293a4b5c6d7e8f9012345678901234567890"],
        hint: "docker run -d --name shop -e NAME=value -p 8080:80 shop:1.0",
        decoys: ["docker run shop:1.0", "docker start shop"],
      },
      {
        goal: "Check it is up",
        accept: ["docker ps"],
        output: [
          PS_HEAD,
          "9b8c7d6e5f40   shop:1.0   Up 12 seconds              0.0.0.0:8080->80/tcp   shop",
        ],
        hint: "Plain docker ps shows running containers.",
        decoys: ["docker version", "docker info"],
      },
    ],
    extra: {
      whoami: ["captain"],
      "docker images": [
        "REPOSITORY   TAG   IMAGE ID       SIZE",
        "shop         1.0   7d1e2f3a4b5c   180MB",
      ],
    },
    done: "shop is up on port 8080.",
  },
};

const exitPort: Situation = {
  name: "Port is already allocated",
  incident: [
    { time: "13:00", who: "Log", text: "Version 1.1 of the shop is ready to replace 1.0." },
    {
      time: "13:01",
      who: "Log",
      text: "The team runs the new container on port 8080, like always.",
    },
    {
      time: "13:01",
      who: "Log",
      text: "Docker answers with an error and the new container never starts.",
    },
    { time: "13:02", who: "Crew", text: "Captain, Docker says the port is already allocated!" },
  ],
  real: "Only one container can publish a given host port. The old container still holds 8080, so the new one can't take it until the old one is stopped.",
  steps: [
    {
      who: "Crew",
      say: "Captain, look at this error when I start shop v1.1!",
      scene: yard({
        cam: "wide",
        cap: "gate",
        containers: [
          shop({ id: "old", name: "shop-old", port: "8080:80" }),
          shop({ id: "new", name: "shop", image: "shop:1.1", s: "exited", port: "8080:80" }),
        ],
      }),
      cmd: {
        input: "docker run -d --name shop -p 8080:80 shop:1.1",
        output: [
          "docker: Error response from daemon: ... Bind for 0.0.0.0:8080 failed: port is already allocated.",
        ],
      },
    },
    {
      who: "Captain",
      say: "Each gate is a port on the server. Gate 8080 already leads to a container. Let's see which.",
      scene: yard({
        cam: "containers",
        cap: "containers",
        pose: "point",
        containers: [
          shop({ id: "old", name: "shop-old", port: "8080:80" }),
          shop({ id: "new", name: "shop", image: "shop:1.1", s: "exited", port: "8080:80" }),
        ],
      }),
      cmd: {
        input: "docker ps",
        output: [
          PS_HEAD,
          "5a6b7c8d9e01   shop:1.0   Up 3 days                  0.0.0.0:8080->80/tcp   shop-old",
        ],
      },
      predict: {
        question: "shop-old holds port 8080. What is the cleanest fix for the switch to 1.1?",
        options: [
          "Stop and remove shop-old, then start the new one",
          "Restart the Docker service",
          "Run both on port 8080",
        ],
        answer: 0,
        why: "A host port can only be published by one container. Free it, then the new container can take it.",
      },
    },
    {
      who: "Captain",
      say: "Tap shop-old to stop and remove it. The gate opens for the new version.",
      scene: yard({
        cam: "containers",
        cap: "containers",
        pose: "point",
        containers: [
          shop({ id: "old", name: "shop-old", port: "8080:80" }),
          shop({ id: "new", name: "shop", image: "shop:1.1", s: "exited", port: "8080:80" }),
        ],
      }),
      action: { label: "Tap shop-old", target: "old" },
    },
    {
      who: "Captain",
      say: "Gate 8080 is free, and shop 1.1 takes it. A few seconds of downtime. On Kubernetes Harbor you'll see how to do it with none.",
      scene: yard({
        cam: "containers",
        cap: "containers",
        pose: "wave",
        containers: [
          shop({ id: "old", name: "shop-old", s: "gone" }),
          shop({ id: "new", name: "shop", image: "shop:1.1", port: "8080:80" }),
        ],
      }),
      cmd: {
        input:
          "docker stop shop-old && docker rm shop-old && docker rm shop && docker run -d --name shop -p 8080:80 shop:1.1",
        output: ["shop-old", "shop-old", "shop", "c1d2e3f4a5b6..."],
      },
    },
    {
      who: "Captain",
      say: "One port, one container. Your turn!",
      scene: yard({
        cam: "wide",
        cap: "gate",
        pose: "wave",
        containers: [shop({ id: "new", name: "shop", image: "shop:1.1", port: "8080:80" })],
      }),
    },
  ],
  terminal: {
    host: "yard-1",
    user: "captain",
    intro: [
      "Docker: Bind for 0.0.0.0:8080 failed: port is already allocated.",
      "Free port 8080 and start shop:1.1.",
    ],
    steps: [
      {
        goal: "See which container holds port 8080",
        accept: ["docker ps", "docker ps -a"],
        output: [
          PS_HEAD,
          "5a6b7c8d9e01   shop:1.0   Up 3 days                  0.0.0.0:8080->80/tcp   shop-old",
        ],
        hint: "docker ps lists running containers and their ports.",
        decoys: ["docker images", "docker network ls"],
      },
      {
        goal: "Stop shop-old",
        accept: ["docker stop shop-old", "docker container stop shop-old"],
        output: ["shop-old"],
        hint: "docker stop <name>",
        decoys: ["docker pause shop-old", "docker kill docker"],
      },
      {
        goal: "Remove shop-old (and the failed shop container)",
        accept: ["docker rm shop-old shop", "docker rm shop-old", "docker rm shop shop-old"],
        output: ["shop-old", "shop"],
        hint: "docker rm can take several names.",
        decoys: ["docker rmi shop:1.0", "docker system prune --all"],
      },
      {
        goal: "Start shop:1.1 on port 8080",
        accept: ["docker run -d --name shop -p 8080:80 shop:1.1"],
        output: ["c1d2e3f4a5b6c7d8e9f00112233445566778899aabbccddeeff0011223344556"],
        hint: "docker run -d --name shop -p 8080:80 shop:1.1",
        decoys: ["docker run -d -p 80:8080 shop:1.1", "docker start shop-old"],
      },
    ],
    extra: { whoami: ["captain"] },
    done: "shop:1.1 serves on port 8080.",
  },
};

/* ---------------- Data lost ---------------- */

const upl = (files: number): YardVolume => ({
  id: "uploads",
  name: "uploads",
  type: "volume",
  files,
});

const dataNoVol: Situation = {
  name: "No volume",
  incident: [
    {
      time: "Mon",
      who: "Log",
      text: "Customers upload product photos. The shop saves them in /app/uploads.",
    },
    {
      time: "Fri 18:00",
      who: "Log",
      text: "Deploy: the old container is removed and a new one starts from shop:1.1.",
    },
    { time: "Fri 18:05", who: "Users", text: "All my product photos are gone!" },
    { time: "Fri 18:06", who: "Crew", text: "Captain, every upload from this week vanished!" },
  ],
  real: "Each container gets its own writable layer, deleted by docker rm. Anything the app saved there is gone. Volumes are where data must live.",
  steps: [
    {
      who: "Crew",
      say: "Captain, we only updated the app. How can the photos be gone?",
      scene: yard({ cam: "wide", cap: "gate", containers: [shop({ image: "shop:1.1" })] }),
    },
    {
      who: "Captain",
      say: "The photos were saved inside the old container. docker rm threw it away with everything in it. The new one's folder is empty: ls prints nothing.",
      scene: yard({
        cam: "containers",
        cap: "containers",
        pose: "point",
        containers: [shop({ image: "shop:1.1" })],
      }),
      cmd: { input: "docker exec shop ls /app/uploads", output: [] },
      predict: {
        question: "Where should uploads live so they survive updates?",
        options: [
          "In the image",
          "In a volume, outside the container",
          "In the container, but restart it less",
        ],
        answer: 1,
        why: "A volume is storage Docker keeps outside any container. New containers plug into the same volume and see the same files.",
      },
    },
    {
      who: "Captain",
      say: "No volume yet. Tap the storage shed to create one called uploads.",
      scene: yard({
        cam: "sheds",
        cap: "sheds",
        pose: "point",
        containers: [shop({ image: "shop:1.1" })],
      }),
      cmd: { input: "docker volume ls", output: ["DRIVER    VOLUME NAME"] },
      action: { label: "Tap the storage shed", target: "shed" },
    },
    {
      who: "Captain",
      say: "Now run the shop with the volume plugged in at /app/uploads. The pipe is the mount.",
      scene: yard({
        cam: "sheds",
        cap: "sheds",
        pose: "point",
        volumes: [upl(0)],
        containers: [shop({ image: "shop:1.1", vol: "uploads" })],
      }),
      cmd: {
        input:
          "docker volume create uploads && docker rm -f shop && docker run -d --name shop -v uploads:/app/uploads -p 8080:80 shop:1.1",
        output: ["uploads", "shop", "4d5e6f7a8b9c..."],
      },
    },
    {
      who: "Captain",
      say: "Test it: upload a photo, deploy a new container, and the photo is still there.",
      scene: yard({
        cam: "sheds",
        cap: "sheds",
        pose: "wave",
        volumes: [upl(1)],
        containers: [shop({ image: "shop:1.2", vol: "uploads" })],
      }),
      cmd: { input: "docker exec shop ls /app/uploads", output: ["red-shoes.jpg"] },
    },
    {
      who: "Captain",
      say: "The photos from this week are lost for good, but never again. Your turn, sailor!",
      scene: yard({
        cam: "wide",
        cap: "gate",
        pose: "wave",
        volumes: [upl(1)],
        containers: [shop({ image: "shop:1.2", vol: "uploads" })],
      }),
    },
  ],
  terminal: {
    host: "yard-1",
    user: "captain",
    intro: ["Users: all my product photos are gone!", "Give the shop a volume so uploads survive."],
    steps: [
      {
        goal: "List the volumes",
        accept: ["docker volume ls", "docker volume list"],
        output: ["DRIVER    VOLUME NAME"],
        hint: "docker volume ls",
        decoys: ["docker ps", "ls /app/uploads"],
      },
      {
        goal: "Create a volume called uploads",
        accept: ["docker volume create uploads"],
        output: ["uploads"],
        hint: "docker volume create <name>",
        decoys: ["docker create uploads", "mkdir uploads"],
      },
      {
        goal: "Remove the running shop container",
        accept: ["docker rm -f shop", "docker stop shop && docker rm shop"],
        output: ["shop"],
        hint: "docker rm -f removes a running container in one step.",
        decoys: ["docker rmi shop:1.1", "docker volume rm uploads"],
      },
      {
        goal: "Run shop:1.1 with uploads mounted at /app/uploads, on port 8080:80",
        accept: [
          "docker run -d --name shop -v uploads:/app/uploads -p 8080:80 shop:1.1",
          "docker run -d --name shop -p 8080:80 -v uploads:/app/uploads shop:1.1",
        ],
        output: ["4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90"],
        hint: "docker run -d --name shop -v uploads:/app/uploads -p 8080:80 shop:1.1",
        decoys: [
          "docker run -d --name shop -p uploads:/app/uploads shop:1.1",
          "docker run shop:1.1",
        ],
      },
    ],
    extra: { whoami: ["captain"] },
    done: "Uploads now live in the uploads volume.",
  },
};

const dataBind: Situation = {
  name: "A typo in the mount path",
  incident: [
    {
      time: "10:00",
      who: "Log",
      text: "Photos are kept in a folder on the server, /srv/shop/uploads, and mounted into the shop.",
    },
    {
      time: "10:10",
      who: "Log",
      text: "The server is moved; the run command is typed again by hand.",
    },
    { time: "10:12", who: "Users", text: "The shop shows no photos at all!" },
    { time: "10:13", who: "Crew", text: "Captain, the files are still on the server. I checked!" },
  ],
  real: "With -v and a host path that doesn't exist, Docker quietly creates an empty folder. A one-letter typo starts fine and shows nothing. --mount would refuse instead.",
  steps: [
    {
      who: "Crew",
      say: "Captain, the photos are right there in /srv/shop/uploads, but the shop shows none!",
      scene: yard({
        cam: "sheds",
        cap: "sheds",
        pose: "point",
        volumes: [
          { id: "good", name: "/srv/shop/uploads", type: "bind", files: 3 },
          { id: "typo", name: "/srv/shop/uplods", type: "bind", files: 0 },
        ],
        containers: [shop({ vol: "typo", port: "8080:80" })],
      }),
      cmd: {
        input: "ls /srv/shop/uploads",
        output: ["blue-hat.jpg  red-shoes.jpg  green-bag.jpg"],
      },
    },
    {
      who: "Captain",
      say: "docker inspect shows what is really mounted. Read the Source line closely.",
      scene: yard({
        cam: "sheds",
        cap: "sheds",
        pose: "point",
        volumes: [
          { id: "good", name: "/srv/shop/uploads", type: "bind", files: 3 },
          { id: "typo", name: "/srv/shop/uplods", type: "bind", files: 0 },
        ],
        containers: [shop({ vol: "typo", port: "8080:80" })],
      }),
      cmd: {
        input: "docker inspect shop --format '{{json .Mounts}}'",
        output: ['[{"Type":"bind","Source":"/srv/shop/uplods","Destination":"/app/uploads"}]'],
      },
      predict: {
        question: "The source says uplods. Why did the container start without an error?",
        options: [
          "Docker created an empty uplods folder",
          "Docker fixed the typo",
          "The photos were copied over",
        ],
        answer: 0,
        why: "With -v, a missing host path is created as an empty folder. So the app started fine, looking at nothing.",
      },
    },
    {
      who: "Captain",
      say: "Tap the shop container to recreate it with the right path.",
      scene: yard({
        cam: "sheds",
        cap: "sheds",
        pose: "point",
        volumes: [
          { id: "good", name: "/srv/shop/uploads", type: "bind", files: 3 },
          { id: "typo", name: "/srv/shop/uplods", type: "bind", files: 0 },
        ],
        containers: [shop({ vol: "typo", port: "8080:80" })],
      }),
      action: { label: "Tap the shop container", target: "shop" },
    },
    {
      who: "Captain",
      say: "Plugged into the right folder: all 3 photos are back. Tip: --mount refuses a missing folder, so typos fail loudly.",
      scene: yard({
        cam: "sheds",
        cap: "sheds",
        pose: "wave",
        volumes: [
          { id: "good", name: "/srv/shop/uploads", type: "bind", files: 3 },
          { id: "typo", name: "/srv/shop/uplods", type: "bind", files: 0 },
        ],
        containers: [shop({ vol: "good", port: "8080:80" })],
      }),
      cmd: {
        input:
          "docker rm -f shop && docker run -d --name shop -v /srv/shop/uploads:/app/uploads -p 8080:80 shop:1.0",
        output: ["shop", "8e9f0a1b2c3d..."],
      },
    },
    {
      who: "Captain",
      say: "Check the path, not just the error. Your turn!",
      scene: yard({
        cam: "wide",
        cap: "gate",
        pose: "wave",
        volumes: [{ id: "good", name: "/srv/shop/uploads", type: "bind", files: 3 }],
        containers: [shop({ vol: "good", port: "8080:80" })],
      }),
    },
  ],
  terminal: {
    host: "yard-1",
    user: "captain",
    intro: ["Users: the shop shows no photos at all.", "Find what is really mounted and fix it."],
    steps: [
      {
        goal: "Show the shop container's mounts",
        accept: [
          "docker inspect shop --format '{{json .Mounts}}'",
          "docker inspect shop",
          "docker container inspect shop",
        ],
        output: [
          '"Mounts": [{"Type": "bind", "Source": "/srv/shop/uplods", "Destination": "/app/uploads"}]',
        ],
        hint: "docker inspect <name> shows everything about a container, including Mounts.",
        decoys: ["docker logs shop", "docker volume ls"],
      },
      {
        goal: "Remove the container",
        accept: ["docker rm -f shop"],
        output: ["shop"],
        hint: "docker rm -f shop",
        decoys: ["rm -rf /srv/shop/uploads", "docker rmi shop:1.0"],
      },
      {
        goal: "Run it again with /srv/shop/uploads mounted at /app/uploads, port 8080:80",
        accept: [
          "docker run -d --name shop -v /srv/shop/uploads:/app/uploads -p 8080:80 shop:1.0",
          "docker run -d --name shop -p 8080:80 -v /srv/shop/uploads:/app/uploads shop:1.0",
        ],
        output: ["8e9f0a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7"],
        hint: "docker run -d --name shop -v <host folder>:<container folder> -p 8080:80 shop:1.0",
        decoys: [
          "docker run -d --name shop -v /srv/shop/uplods:/app/uploads shop:1.0",
          "docker start shop",
        ],
      },
      {
        goal: "List the photos the shop can see",
        accept: ["docker exec shop ls /app/uploads"],
        output: ["blue-hat.jpg  green-bag.jpg  red-shoes.jpg"],
        hint: "docker exec <name> <command> runs a command inside the container.",
        decoys: ["ls /app/uploads", "docker logs shop"],
      },
    ],
    extra: {
      whoami: ["captain"],
      "ls /srv/shop/uploads": ["blue-hat.jpg  green-bag.jpg  red-shoes.jpg"],
    },
    done: "The shop sees all 3 photos again.",
  },
};

/* ---------------- Huge, slow images ---------------- */

const fat: YardImage = {
  id: "fat",
  name: "shop:1.0",
  layers: [
    { label: "node:20 base", mb: 1050 },
    { label: "npm ci", mb: 60 },
    { label: "your code", mb: 2 },
  ],
};
const slim: YardImage = {
  id: "slim",
  name: "shop:1.1",
  layers: [
    { label: "node:20-alpine base", mb: 135 },
    { label: "npm ci", mb: 60 },
    { label: "your code", mb: 2 },
  ],
};

const imgBase: Situation = {
  name: "A giant base image",
  incident: [
    {
      time: "Mon",
      who: "Log",
      text: "The shop image starts FROM node:20, the full image with a whole Debian system.",
    },
    { time: "Tue", who: "Log", text: "Every deploy to a new server downloads more than 1 GB." },
    { time: "Tue", who: "Pager", text: "deploy to yard-7 took 9 minutes (image pull)" },
    { time: "Tue", who: "Crew", text: "Captain, why is our tiny shop app over a gigabyte?" },
  ],
  real: "Most of an image is usually its base. Full base images carry compilers, tools and libraries the app never uses. Slim and Alpine variants leave those out.",
  steps: [
    {
      who: "Crew",
      say: "Captain, our app is a few MB of code, but the image is over a gigabyte!",
      scene: yard({ cam: "images", cap: "images", images: [fat] }),
      cmd: {
        input: "docker images shop",
        output: [
          "REPOSITORY   TAG   IMAGE ID       SIZE",
          "shop         1.0   7d1e2f3a4b5c   1.11GB",
        ],
      },
    },
    {
      who: "Captain",
      say: "An image is a stack of layers, one per Dockerfile step. docker history shows each one. Look at the bottom layer.",
      scene: yard({ cam: "images", cap: "images", pose: "point", images: [fat] }),
      cmd: {
        input: "docker history shop:1.0",
        output: [
          "CREATED BY                      SIZE",
          "COPY . . # your code             2MB",
          "RUN npm ci                      60MB",
          "FROM node:20 (base layers)      ~1.05GB",
        ],
      },
      predict: {
        question: "The node:20 base is over 1 GB. What is the easy win?",
        options: [
          "Delete your code",
          "Start FROM node:20-alpine, a tiny base",
          "Compress the image with zip",
        ],
        answer: 1,
        why: "Alpine Linux is a few MB. node:20-alpine has Node.js on top of it, without the full Debian system.",
      },
    },
    {
      who: "Captain",
      say: "Tap the image rack to change the first line of the Dockerfile and rebuild.",
      scene: yard({ cam: "images", cap: "images", pose: "point", images: [fat] }),
      action: { label: "Tap the image rack", target: "fat" },
    },
    {
      who: "Captain",
      say: "Same app, same code. The new image is about 200 MB instead of 1.1 GB.",
      scene: yard({ cam: "images", cap: "images", pose: "wave", images: [fat, slim] }),
      cmd: {
        input: "docker build -t shop:1.1 . && docker images shop",
        output: [
          "REPOSITORY   TAG   IMAGE ID       SIZE",
          "shop         1.1   2b3c4d5e6f7a   197MB",
          "shop         1.0   7d1e2f3a4b5c   1.11GB",
        ],
      },
    },
    {
      who: "Captain",
      say: "Smaller images pull faster and carry fewer things that can break. Test that the app still works on Alpine! Your turn.",
      scene: yard({ cam: "wide", cap: "gate", pose: "wave", images: [slim] }),
    },
  ],
  terminal: {
    host: "build-1",
    user: "captain",
    intro: [
      "Pager: deploy to yard-7 took 9 minutes (image pull).",
      "Find what makes the image big and slim it down.",
    ],
    steps: [
      {
        goal: "See the shop image sizes",
        accept: ["docker images shop", "docker images", "docker image ls"],
        output: [
          "REPOSITORY   TAG   IMAGE ID       SIZE",
          "shop         1.0   7d1e2f3a4b5c   1.11GB",
        ],
        hint: "docker images lists images with their size.",
        decoys: ["docker ps", "du -sh ."],
      },
      {
        goal: "See the size of each layer",
        accept: ["docker history shop:1.0", "docker image history shop:1.0"],
        output: [
          "CREATED BY                      SIZE",
          "COPY . . # your code             2MB",
          "RUN npm ci                      60MB",
          "FROM node:20 (base layers)      ~1.05GB",
        ],
        hint: "docker history <image:tag>",
        decoys: ["docker logs shop", "git log"],
      },
      {
        goal: "Change the Dockerfile to start FROM node:20-alpine",
        accept: [
          "sed -i 's/FROM node:20$/FROM node:20-alpine/' Dockerfile",
          "sed -i 's/node:20/node:20-alpine/' Dockerfile",
        ],
        output: [],
        hint: "sed -i 's/old/new/' Dockerfile. Change node:20 to node:20-alpine.",
        decoys: ["rm Dockerfile", "echo alpine"],
      },
      {
        goal: "Build it as shop:1.1",
        accept: ["docker build -t shop:1.1 .", "docker build -t shop:1.1 ./"],
        output: ["[+] Building 31.2s (9/9) FINISHED", " => naming to docker.io/library/shop:1.1"],
        hint: "docker build -t <name:tag> . (the dot is the folder to build).",
        decoys: ["docker build shop:1.1", "docker run -t shop:1.1"],
      },
      {
        goal: "Compare the sizes",
        accept: ["docker images shop", "docker images", "docker image ls"],
        output: [
          "REPOSITORY   TAG   IMAGE ID       SIZE",
          "shop         1.1   2b3c4d5e6f7a   197MB",
          "shop         1.0   7d1e2f3a4b5c   1.11GB",
        ],
        hint: "Same as the first step.",
        decoys: ["docker ps -a", "docker system df --help"],
      },
    ],
    extra: {
      whoami: ["captain"],
      "cat Dockerfile": [
        "FROM node:20",
        "WORKDIR /app",
        "COPY . .",
        "RUN npm ci",
        'CMD ["node", "server.js"]',
      ],
    },
    done: "shop:1.1 is 197 MB instead of 1.11 GB.",
  },
};

const imgCache: Situation = {
  name: "The build cache never hits",
  incident: [
    { time: "11:00", who: "Log", text: "A developer fixes one typo in the shop's code." },
    { time: "11:01", who: "Log", text: "The build reinstalls every npm package from scratch." },
    { time: "11:05", who: "Pager", text: "CI build took 4m10s for a 1-line change" },
    {
      time: "11:05",
      who: "Crew",
      text: "Captain, why does every tiny change take 4 minutes to build?",
    },
  ],
  real: "Docker reuses (caches) a step's layer as long as that step and everything before it are unchanged. Copying all the code before installing packages means any code change reruns the install.",
  steps: [
    {
      who: "Crew",
      say: "Captain, I changed one word and the build reinstalled 900 packages!",
      scene: yard({
        cam: "images",
        cap: "images",
        images: [
          {
            id: "build",
            name: "shop build",
            layers: [
              { label: "node:20-alpine", mb: 135, cached: true },
              { label: "COPY . .", mb: 2 },
              { label: "RUN npm ci", mb: 60 },
            ],
          },
        ],
      }),
      cmd: {
        input: "cat Dockerfile",
        output: [
          "FROM node:20-alpine",
          "WORKDIR /app",
          "COPY . .",
          "RUN npm ci",
          'CMD ["node", "server.js"]',
        ],
      },
    },
    {
      who: "Captain",
      say: "Each step is a layer, and Docker reuses a layer only if nothing before it changed. COPY . . copies your code, and your code just changed.",
      scene: yard({
        cam: "images",
        cap: "images",
        pose: "point",
        images: [
          {
            id: "build",
            name: "shop build",
            layers: [
              { label: "node:20-alpine", mb: 135, cached: true },
              { label: "COPY . .", mb: 2 },
              { label: "RUN npm ci", mb: 60 },
            ],
          },
        ],
      }),
      cmd: {
        input: "docker build -t shop:1.2 .",
        output: [
          " => CACHED [2/4] WORKDIR /app",
          " => [3/4] COPY . .",
          " => [4/4] RUN npm ci          214.3s",
        ],
      },
      predict: {
        question: "How do we keep npm ci cached when only code changes?",
        options: [
          "Copy package.json and run npm ci first, then copy the code",
          "Run npm ci twice",
          "Turn the cache off",
        ],
        answer: 0,
        why: "package.json rarely changes. If only it is copied before npm ci, that layer stays cached until the dependencies change.",
      },
    },
    {
      who: "Captain",
      say: "Tap the image rack to reorder the Dockerfile.",
      scene: yard({
        cam: "images",
        cap: "images",
        pose: "point",
        images: [
          {
            id: "build",
            name: "shop build",
            layers: [
              { label: "node:20-alpine", mb: 135, cached: true },
              { label: "COPY . .", mb: 2 },
              { label: "RUN npm ci", mb: 60 },
            ],
          },
        ],
      }),
      action: { label: "Tap the image rack", target: "build" },
    },
    {
      who: "Captain",
      say: "Now only the last small layer is rebuilt. The install comes from the cache: 6 seconds instead of 4 minutes.",
      scene: yard({
        cam: "images",
        cap: "images",
        pose: "wave",
        images: [
          {
            id: "build",
            name: "shop build",
            layers: [
              { label: "node:20-alpine", mb: 135, cached: true },
              { label: "COPY package*.json", mb: 1, cached: true },
              { label: "RUN npm ci", mb: 60, cached: true },
              { label: "COPY . .", mb: 2 },
            ],
          },
        ],
      }),
      cmd: {
        input: "docker build -t shop:1.3 .",
        output: [
          " => CACHED [3/5] COPY package*.json ./",
          " => CACHED [4/5] RUN npm ci",
          " => [5/5] COPY . .",
          "[+] Building 6.1s (10/10) FINISHED",
        ],
      },
    },
    {
      who: "Captain",
      say: "Things that change rarely go at the top, things that change often at the bottom. Your turn, sailor!",
      scene: yard({ cam: "wide", cap: "gate", pose: "wave", images: [slim] }),
    },
  ],
  terminal: {
    host: "build-1",
    user: "captain",
    intro: [
      "Pager: CI build took 4m10s for a 1-line change.",
      "Reorder the Dockerfile so the install step stays cached.",
    ],
    steps: [
      {
        goal: "Read the Dockerfile",
        accept: ["cat Dockerfile"],
        output: [
          "FROM node:20-alpine",
          "WORKDIR /app",
          "COPY . .",
          "RUN npm ci",
          'CMD ["node", "server.js"]',
        ],
        hint: "cat prints a file.",
        decoys: ["docker ps", "ls /"],
      },
      {
        goal: "Use the ready-made, reordered Dockerfile (Dockerfile.fixed)",
        accept: ["cp Dockerfile.fixed Dockerfile", "mv Dockerfile.fixed Dockerfile"],
        output: [],
        hint: "cp <from> <to>",
        decoys: ["rm Dockerfile", "docker build --no-cache -t shop ."],
      },
      {
        goal: "Check the new order",
        accept: ["cat Dockerfile"],
        output: [
          "FROM node:20-alpine",
          "WORKDIR /app",
          "COPY package*.json ./",
          "RUN npm ci",
          "COPY . .",
          'CMD ["node", "server.js"]',
        ],
        hint: "Same as the first step.",
        decoys: ["docker images", "head"],
      },
      {
        goal: "Build it as shop:1.3",
        accept: ["docker build -t shop:1.3 ."],
        output: [
          " => CACHED [3/5] COPY package*.json ./",
          " => CACHED [4/5] RUN npm ci",
          " => [5/5] COPY . .",
          "[+] Building 6.1s (10/10) FINISHED",
        ],
        hint: "docker build -t shop:1.3 .",
        decoys: ["docker build --no-cache -t shop:1.3 .", "docker run shop:1.3"],
      },
    ],
    extra: {
      whoami: ["captain"],
      ls: ["Dockerfile  Dockerfile.fixed  package.json  package-lock.json  server.js"],
    },
    done: "Builds take 6 seconds for code changes.",
  },
};

/* ---------------- Containers can't talk ---------------- */

const db = (o: Partial<YardContainer> = {}): YardContainer => ({
  id: "db",
  name: "db",
  image: "postgres:16",
  s: "up",
  ...o,
});

const netDns: Situation = {
  name: "Can't find the database by name",
  incident: [
    {
      time: "15:00",
      who: "Log",
      text: "The shop and its database are started as two containers with docker run.",
    },
    { time: "15:00", who: "Log", text: "The shop's setting says: the database is at host db." },
    { time: "15:01", who: "Pager", text: "shop: 500 errors on every page" },
    {
      time: "15:01",
      who: "Crew",
      text: "Captain, both containers are up, but the shop can't find the database!",
    },
  ],
  real: "This trips up almost everyone once. On Docker's default bridge network, containers can't look each other up by name. On a network you create, Docker's built-in DNS can.",
  steps: [
    {
      who: "Crew",
      say: "Captain, docker ps says both are Up. Why can't they talk?",
      scene: yard({
        cam: "wide",
        cap: "gate",
        networks: [{ id: "bridge", name: "bridge (default)", dns: false }],
        containers: [shop({ net: "bridge", port: "8080:80" }), db({ net: "bridge" })],
      }),
    },
    {
      who: "Captain",
      say: "The shop's log says it: the name db can't be found. It is like calling a sailor by name in a yard with no phone book.",
      scene: yard({
        cam: "tower",
        cap: "tower",
        pose: "point",
        networks: [{ id: "bridge", name: "bridge (default)", dns: false }],
        containers: [shop({ net: "bridge", port: "8080:80" }), db({ net: "bridge" })],
      }),
      cmd: { input: "docker logs shop", output: ["Error: getaddrinfo ENOTFOUND db"] },
      predict: {
        question: "They are on the default bridge network. Why can't the name db be found?",
        options: [
          "The database is down",
          "The default bridge network has no name lookup",
          "The name is too short",
        ],
        answer: 1,
        why: "Docker's built-in DNS only works on user-defined networks. The default bridge only knows IP addresses.",
      },
    },
    {
      who: "Captain",
      say: "Tap the signal tower to create our own network, shopnet, and connect both containers to it.",
      scene: yard({
        cam: "tower",
        cap: "tower",
        pose: "point",
        networks: [{ id: "bridge", name: "bridge (default)", dns: false }],
        containers: [shop({ net: "bridge", port: "8080:80" }), db({ net: "bridge" })],
      }),
      action: { label: "Tap the signal tower", target: "tower" },
    },
    {
      who: "Captain",
      say: "Both stand on shopnet now. Docker's DNS answers 'db' with the database's address, and the shop connects.",
      scene: yard({
        cam: "tower",
        cap: "tower",
        pose: "wave",
        networks: [{ id: "shopnet", name: "shopnet", dns: true }],
        containers: [shop({ net: "shopnet", port: "8080:80" }), db({ net: "shopnet" })],
      }),
      cmd: {
        input:
          "docker network create shopnet && docker network connect shopnet db && docker network connect shopnet shop && docker restart shop",
        output: [
          "e7f8a9b0c1d2...",
          "shop",
          "$ docker logs shop --tail 1",
          "Connected to database at db:5432",
        ],
      },
    },
    {
      who: "Captain",
      say: "Always create a network for containers that work together. Your turn, sailor!",
      scene: yard({
        cam: "wide",
        cap: "gate",
        pose: "wave",
        networks: [{ id: "shopnet", name: "shopnet", dns: true }],
        containers: [shop({ net: "shopnet", port: "8080:80" }), db({ net: "shopnet" })],
      }),
    },
  ],
  terminal: {
    host: "yard-1",
    user: "captain",
    intro: [
      "Pager: shop: 500 errors on every page.",
      "Put the shop and db on a network where names work.",
    ],
    steps: [
      {
        goal: "Read the shop's logs",
        accept: ["docker logs shop"],
        output: ["Error: getaddrinfo ENOTFOUND db"],
        hint: "docker logs <name>",
        decoys: ["docker ps", "ping db"],
      },
      {
        goal: "Create a network called shopnet",
        accept: ["docker network create shopnet"],
        output: ["e7f8a9b0c1d2e3f4a5b6c7d8e9f00112233445566778899aabbccddeeff0011"],
        hint: "docker network create <name>",
        decoys: ["docker volume create shopnet", "docker run shopnet"],
      },
      {
        goal: "Connect the db container to shopnet",
        accept: ["docker network connect shopnet db"],
        output: [],
        hint: "docker network connect <network> <container>",
        decoys: ["docker network connect db shopnet", "docker link db"],
      },
      {
        goal: "Connect the shop container to shopnet",
        accept: ["docker network connect shopnet shop"],
        output: [],
        hint: "Same as before, for shop.",
        decoys: ["docker network rm shopnet", "docker restart db"],
      },
      {
        goal: "Restart the shop so it connects again",
        accept: ["docker restart shop"],
        output: ["shop"],
        hint: "docker restart <name>",
        decoys: ["docker start db", "docker rm shop"],
      },
    ],
    extra: {
      whoami: ["captain"],
      "docker network ls": [
        "NETWORK ID     NAME      DRIVER    SCOPE",
        "1a2b3c4d5e6f   bridge    bridge    local",
        "2b3c4d5e6f7a   host      host      local",
        "3c4d5e6f7a8b   none      null      local",
      ],
    },
    done: "The shop talks to db by name.",
  },
};

const netLocal: Situation = {
  name: "The app only listens to itself",
  incident: [
    { time: "17:00", who: "Log", text: "A new Node.js shop container starts with -p 8080:3000." },
    { time: "17:00", who: "Log", text: "Its log says: Listening on http://127.0.0.1:3000." },
    { time: "17:02", who: "Users", text: "The page never loads!" },
    {
      time: "17:02",
      who: "Crew",
      text: "Captain, the container is up and the port is open. What is wrong?",
    },
  ],
  real: "Inside a container, 127.0.0.1 means 'only this container'. Docker forwards outside traffic to the container's own network address, so the app must listen on 0.0.0.0 (all addresses).",
  steps: [
    {
      who: "Crew",
      say: "Captain, docker ps shows the port, but the page won't load!",
      scene: yard({ cam: "wide", cap: "gate", containers: [shop({ port: "8080:3000" })] }),
      cmd: {
        input: "curl localhost:8080",
        output: ["curl: (56) Recv failure: Connection reset by peer"],
      },
    },
    {
      who: "Captain",
      say: "Read the app's own words. It listens on 127.0.0.1: that is the inside of the container only.",
      scene: yard({
        cam: "containers",
        cap: "containers",
        pose: "point",
        containers: [shop({ port: "8080:3000" })],
      }),
      cmd: { input: "docker logs shop", output: ["Listening on http://127.0.0.1:3000"] },
      predict: {
        question: "Where should the app listen so Docker's port can reach it?",
        options: ["127.0.0.1", "0.0.0.0, all addresses", "Port 8080 inside the container"],
        answer: 1,
        why: "Docker forwards host port 8080 to the container's network address. Listening on 0.0.0.0 accepts calls on every address, including that one.",
      },
    },
    {
      who: "Captain",
      say: "This app reads the HOST setting. Tap the container to run it with HOST=0.0.0.0.",
      scene: yard({
        cam: "containers",
        cap: "containers",
        pose: "point",
        containers: [shop({ port: "8080:3000" })],
      }),
      action: { label: "Tap the shop container", target: "shop" },
    },
    {
      who: "Captain",
      say: "Now it listens everywhere, and the page loads.",
      scene: yard({
        cam: "containers",
        cap: "containers",
        pose: "wave",
        containers: [shop({ port: "8080:3000" })],
      }),
      cmd: {
        input:
          "docker rm -f shop && docker run -d --name shop -e HOST=0.0.0.0 -p 8080:3000 shop:2.0 && docker logs shop",
        output: ["shop", "a7b8c9d0...", "Listening on http://0.0.0.0:3000"],
      },
    },
    {
      who: "Captain",
      say: "127.0.0.1 inside a container is a locked room. Your turn, sailor!",
      scene: yard({
        cam: "wide",
        cap: "gate",
        pose: "wave",
        containers: [shop({ port: "8080:3000" })],
      }),
      cmd: { input: "curl -s localhost:8080 | head -1", output: ["<!doctype html>"] },
    },
  ],
  terminal: {
    host: "yard-1",
    user: "captain",
    intro: ["Users: the page never loads.", "Find where the app listens and fix it."],
    steps: [
      {
        goal: "Try the page from the server",
        accept: ["curl localhost:8080", "curl http://localhost:8080", "curl -s localhost:8080"],
        output: ["curl: (56) Recv failure: Connection reset by peer"],
        hint: "curl <address> fetches a page.",
        decoys: ["ping 8080", "docker images"],
      },
      {
        goal: "Read the app's logs",
        accept: ["docker logs shop"],
        output: ["Listening on http://127.0.0.1:3000"],
        hint: "docker logs <name>",
        decoys: ["docker inspect --help", "cat /etc/hosts"],
      },
      {
        goal: "Remove the container",
        accept: ["docker rm -f shop"],
        output: ["shop"],
        hint: "docker rm -f shop",
        decoys: ["docker rmi shop:2.0", "docker stop docker"],
      },
      {
        goal: "Run shop:2.0 with HOST=0.0.0.0 on port 8080:3000",
        accept: [
          "docker run -d --name shop -e HOST=0.0.0.0 -p 8080:3000 shop:2.0",
          "docker run -d --name shop -p 8080:3000 -e HOST=0.0.0.0 shop:2.0",
        ],
        output: ["a7b8c9d0e1f2a3b4c5d6e7f8091a2b3c4d5e6f708192a3b4c5d6e7f8091a2b3c"],
        hint: "docker run -d --name shop -e HOST=0.0.0.0 -p 8080:3000 shop:2.0",
        decoys: [
          "docker run -d --name shop -p 3000:8080 shop:2.0",
          "docker run -e HOST=127.0.0.1 shop:2.0",
        ],
      },
      {
        goal: "Try the page again",
        accept: ["curl localhost:8080", "curl http://localhost:8080", "curl -s localhost:8080"],
        output: ["<!doctype html>", "<title>Shop</title>"],
        hint: "Same as the first step.",
        decoys: ["docker ps", "uptime"],
      },
    ],
    extra: { whoami: ["captain"] },
    done: "The page loads on port 8080.",
  },
};

export const DOCKER_SITUATIONS: Record<string, Situation[]> = {
  "container-exits": [exitEnv, exitPort],
  "data-lost": [dataNoVol, dataBind],
  "image-huge": [imgBase, imgCache],
  "cant-talk": [netDns, netLocal],
};
