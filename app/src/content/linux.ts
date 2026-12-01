/**
 * Linux Isle: the server itself. 4 stops, each with 2 situations.
 * Commands and messages follow real Linux, systemd and nginx output (shortened where noted).
 * Text is data: change the words here, the screens update.
 */
import type { Mission } from "./missions";
import type { Crate, Engine, Locker, RoomScene, Worker } from "./room";
import type { Situation } from "./stories";
import type { TermLevel } from "./terminal";

export const linuxMissions: Mission[] = [
  {
    id: "disk-full",
    number: 1,
    district: "Cargo Hold",
    title: "The disk is full",
    hook: "The app can't save anything. Every write fails with 'No space left on device'.",
    story:
      "A full disk is one of the most common reasons a server breaks. Linux can't create or grow any file, so databases stop and apps crash.",
    problem: "When the disk hits 100%, nothing can be written: no saves, no logs, no uploads.",
    fix: [
      "df shows how full each disk is.",
      "du finds which folder or file is using the space.",
      "Empty or rotate the big files, then stop it from happening again.",
    ],
    playTitle: "Free the disk.",
    concept: "Checking and freeing disk space",
    oneLine: "df shows how full a disk is; du finds what is filling it.",
    commands: [
      "df -h",
      "sudo du -sh /var/log/* | sort -h",
      "sudo truncate -s 0 /var/log/app/app.log",
    ],
    quiz: [
      {
        question: "Which command shows how full each disk is?",
        task: "Check how full the disk is",
        fixed: "Disk checked: / is 100% full.",
        options: ["top", "df -h", "ls -la"],
        answer: 1,
        why: "df means disk free. -h prints sizes people can read, like 20G instead of bytes.",
      },
      {
        question: "Which command adds up the size of each folder, to find the big one?",
        task: "Find what is filling the disk",
        fixed: "Found it: /var/log/app is 18 GB.",
        options: ["du -sh *", "cat *", "pwd"],
        answer: 0,
        why: "du means disk usage. -s gives one total per folder and -h makes it readable.",
      },
      {
        question: "The app still writes to app.log. Why empty it with truncate instead of rm?",
        task: "Free the space safely",
        fixed: "app.log emptied with truncate. 18 GB free. Incident closed.",
        options: [
          "truncate is faster to type",
          "rm needs a reboot to work",
          "After rm, Linux keeps the space until the app closes the file",
        ],
        answer: 2,
        why: "A deleted file that a program still has open keeps using the disk. truncate empties it in place, so the space comes back at once.",
      },
    ],
  },
  {
    id: "service-down",
    number: 2,
    district: "Engine Room",
    title: "The website is down",
    hook: "The web server stopped. Visitors see 'This site can't be reached'.",
    story:
      "A service that fails to start is a daily problem for admins. On most Linux servers, systemd starts, stops and watches every service.",
    problem: "If the web service is not running, every visitor gets an error.",
    fix: [
      "systemctl status shows if a service runs or failed.",
      "journalctl -u shows the service's own log: the reason.",
      "Fix the cause, then restart the service.",
    ],
    playTitle: "Bring the engine back.",
    concept: "Managing services with systemd",
    oneLine: "systemctl starts, stops and checks services; journalctl shows their logs.",
    commands: [
      "systemctl status nginx",
      "journalctl -u nginx -n 20",
      "sudo nginx -t",
      "sudo systemctl restart nginx",
    ],
    quiz: [
      {
        question: "Which command shows if a service is running or failed?",
        task: "Check the web service",
        fixed: "nginx status read: failed.",
        options: ["ps nginx", "nginx --check", "systemctl status nginx"],
        answer: 2,
        why: "systemctl talks to systemd, which starts and watches services. status shows active, failed or inactive.",
      },
      {
        question: "Where do you read why a systemd service failed?",
        task: "Read why it failed",
        fixed: "Reason found in the service log.",
        options: ["journalctl -u nginx", "history", "ls /etc"],
        answer: 0,
        why: "journalctl reads systemd's journal. -u nginx shows only the lines from that one service.",
      },
      {
        question: "Which command makes a service start again after every reboot?",
        task: "Make it survive reboots",
        fixed: "nginx enabled at boot. Incident closed.",
        options: ["systemctl restart nginx", "systemctl enable nginx", "systemctl status nginx"],
        answer: 1,
        why: "restart only starts it now. enable tells systemd to start it at every boot.",
      },
    ],
  },
  {
    id: "permission-denied",
    number: 3,
    district: "Key Lockers",
    title: "Permission denied",
    hook: "The app won't start: it is not allowed to read its own config file.",
    story:
      "'Permission denied' is one of the most common Linux errors. Every file has an owner, a group, and rules for who may read, write or run it.",
    problem: "A service that can't read its files can't start, even if nothing else is wrong.",
    fix: [
      "ls -l shows a file's owner and permissions.",
      "chown changes who owns the file.",
      "chmod changes who may read, write or run it.",
    ],
    playTitle: "Find the right key.",
    concept: "File owners and permissions",
    oneLine: "ls -l shows who may read, write or run a file; chown and chmod change it.",
    commands: [
      "ls -l /etc/app/config.yml",
      "sudo chown app:app /etc/app/config.yml",
      "chmod +x deploy.sh",
    ],
    quiz: [
      {
        question: "A file shows -rw-r-----. What may its owner do?",
        task: "Read the permissions",
        fixed: "Read: owner rw, group r, others nothing.",
        options: ["Only read", "Read and write", "Read, write and run"],
        answer: 1,
        why: "After the first dash come 3 groups: owner rw-, group r--, others ---. r is read, w is write, x is run.",
      },
      {
        question: "The file belongs to root, but the app runs as user app. What is the safe fix?",
        task: "Give the file to the right user",
        fixed: "Owner changed to app.",
        options: ["chmod 777 the file", "Run the app as root", "chown app:app the file"],
        answer: 2,
        why: "777 lets anyone change it and running as root is risky. Giving the file to the app user is the safe fix.",
      },
      {
        question: "What does chmod +x deploy.sh do?",
        task: "Make the script runnable",
        fixed: "deploy.sh can run. Incident closed.",
        options: ["Lets it be run as a program", "Makes it read-only", "Hides it"],
        answer: 0,
        why: "+x adds the execute (x) permission. Without it, Linux refuses to run the file as a program.",
      },
    ],
  },
  {
    id: "server-slow",
    number: 4,
    district: "Crew Deck",
    title: "The server is crawling",
    hook: "Every page takes 10 seconds. Something is eating the CPU or the memory.",
    story:
      "One stuck or leaking process can slow down a whole server. top shows the guilty one in seconds.",
    problem: "When one process takes all the CPU or memory, everything else on the server waits.",
    fix: [
      "top or ps shows which process uses the most CPU or memory.",
      "kill stops a process by its number, its PID.",
      "free and dmesg show memory trouble and the OOM killer.",
    ],
    playTitle: "Calm the crew.",
    concept: "Finding and stopping runaway processes",
    oneLine: "top shows what uses CPU and memory; kill stops a process by its PID.",
    commands: ["top", "ps aux --sort=-%cpu | head -5", "kill 4242", "free -h"],
    quiz: [
      {
        question: "Which command shows live CPU use for each process?",
        task: "Find the busy process",
        fixed: "Found: backup.sh at 98% CPU.",
        options: ["df", "top", "cd"],
        answer: 1,
        why: "top refreshes every few seconds and sorts processes by CPU use by default.",
      },
      {
        question: "What does kill 4242 do by default?",
        task: "Stop it politely",
        fixed: "SIGTERM sent to PID 4242.",
        options: ["Deletes a file called 4242", "Asks process 4242 to stop", "Restarts the server"],
        answer: 1,
        why: "kill sends SIGTERM by default: a polite request to stop. kill -9 forces it, but use that only if it won't listen.",
      },
      {
        question: "Which command shows how much memory is free?",
        task: "Check the memory",
        fixed: "Memory checked. Incident closed.",
        options: ["free -h", "df -h", "du -h"],
        answer: 0,
        why: "free shows memory (RAM). df and du are about disk space.",
      },
    ],
  },
];

/* ---------------- Story helpers ---------------- */

const room = (r: Omit<RoomScene, "kind">): RoomScene => ({ kind: "room", ...r });
const crates = (log: Partial<Crate> = {}): Crate[] => [
  { id: "os", label: "system", size: 0.18 },
  { id: "db", label: "database", size: 0.12 },
  { id: "log", label: "app.log", size: 0.7, ...log },
];
const web = (s: Engine["s"]): Engine[] => [
  { id: "nginx", name: "nginx", s, port: 80 },
  { id: "sshd", name: "sshd", s: "running", port: 22 },
];

/* ---------------- Disk full ---------------- */

const diskBig: Situation = {
  name: "A giant log file",
  incident: [
    { time: "02:00", who: "Log", text: "The app writes one line to app.log for every request." },
    { time: "02:40", who: "Log", text: "A new bug makes it write every request 50 times." },
    { time: "03:12", who: "Pager", text: "disk / is 100% full on web-1" },
    { time: "03:13", who: "Users", text: "I can't save my work. It just says error!" },
  ],
  real: "A full disk is one of the most common reasons a server breaks. Linux can't create or grow any file, so databases stop and apps fail with 'No space left on device'.",
  steps: [
    {
      who: "Crew",
      say: "Captain, every save fails with 'No space left on device'!",
      scene: room({ cam: "wide", cap: "door", disk: 100, cpu: 20, mem: 40, crates: crates() }),
    },
    {
      who: "Captain",
      say: "Welcome to the engine room: this is our Linux server. The cargo hold is the disk, and it is completely full.",
      scene: room({
        cam: "hold",
        cap: "hold",
        pose: "point",
        disk: 100,
        cpu: 20,
        mem: 40,
        crates: crates(),
      }),
      cmd: {
        input: "df -h",
        output: [
          "Filesystem      Size  Used Avail Use% Mounted on",
          "/dev/sda1        20G   20G     0 100% /",
          "tmpfs           2.0G     0  2.0G   0% /dev/shm",
        ],
      },
    },
    {
      who: "Captain",
      say: "What is so big? du adds up every folder. One crate is enormous: app.log, 18 GB of the same lines.",
      scene: room({
        cam: "hold",
        cap: "hold",
        pose: "point",
        disk: 100,
        cpu: 20,
        mem: 40,
        crates: crates(),
      }),
      cmd: {
        input: "sudo du -sh /var/log/* | sort -h",
        output: ["4.0K    /var/log/btmp", "48M     /var/log/journal", "18G     /var/log/app"],
      },
      predict: {
        question: "The app still writes to app.log. How do we free the space safely?",
        options: ["Delete it with rm", "Empty it with truncate", "Reboot the server"],
        answer: 1,
        why: "If you rm a file the app still has open, Linux keeps the space until the app closes it. truncate empties it in place, and the space comes back at once.",
      },
    },
    {
      who: "Captain",
      say: "Tap the giant app.log crate to empty it.",
      scene: room({
        cam: "hold",
        cap: "hold",
        pose: "point",
        disk: 100,
        cpu: 20,
        mem: 40,
        crates: crates(),
      }),
      action: { label: "Tap the app.log crate", target: "log" },
    },
    {
      who: "Captain",
      say: "18 GB freed. The disk is at 11% and saves work again.",
      scene: room({
        cam: "hold",
        cap: "hold",
        pose: "wave",
        disk: 11,
        cpu: 15,
        mem: 40,
        crates: crates({ s: "empty" }),
      }),
      cmd: {
        input: "sudo truncate -s 0 /var/log/app/app.log && df -h /",
        output: [
          "Filesystem      Size  Used Avail Use% Mounted on",
          "/dev/sda1        20G  2.1G   17G  11% /",
        ],
      },
    },
    {
      who: "Captain",
      say: "It will fill up again unless the logs rotate. That is situation 2. Now you try it, sailor!",
      scene: room({
        cam: "wide",
        cap: "door",
        pose: "wave",
        disk: 11,
        cpu: 15,
        mem: 40,
        crates: crates({ s: "empty" }),
      }),
    },
  ],
  terminal: {
    host: "web-1",
    user: "captain",
    intro: ["Pager: disk / is 100% full on web-1.", "Find what fills the disk and free it."],
    steps: [
      {
        goal: "Check how full the disks are",
        accept: ["df -h", "df"],
        output: [
          "Filesystem      Size  Used Avail Use% Mounted on",
          "/dev/sda1        20G   20G     0 100% /",
          "tmpfs           2.0G     0  2.0G   0% /dev/shm",
        ],
        hint: "df means disk free. Add -h for readable sizes.",
        decoys: ["top", "ls -h"],
      },
      {
        goal: "Find the biggest folder in /var/log",
        accept: [
          "sudo du -sh /var/log/* | sort -h",
          "sudo du -sh /var/log/*",
          "du -sh /var/log/*",
          "du -sh /var/log/* | sort -h",
        ],
        output: ["4.0K    /var/log/btmp", "48M     /var/log/journal", "18G     /var/log/app"],
        hint: "du means disk usage. Try: du -sh /var/log/*",
        decoys: ["cat /var/log/*", "cd /var/log"],
      },
      {
        goal: "Empty app.log without deleting it",
        accept: ["sudo truncate -s 0 /var/log/app/app.log", "truncate -s 0 /var/log/app/app.log"],
        output: [],
        hint: "truncate -s 0 sets a file's size to zero. The file is in /var/log/app/.",
        decoys: ["rm -rf /var/log", "sudo reboot"],
        needsSudo: true,
      },
      {
        goal: "Check the disk again",
        accept: ["df -h", "df -h /", "df"],
        output: [
          "Filesystem      Size  Used Avail Use% Mounted on",
          "/dev/sda1        20G  2.1G   17G  11% /",
        ],
        hint: "Same command as the first step.",
        decoys: ["free -h", "uptime"],
      },
    ],
    extra: { pwd: ["/home/captain"], whoami: ["captain"], ls: ["notes.txt"] },
    done: "Disk at 11%. Saves work again.",
  },
};

const diskRotate: Situation = {
  name: "Logs never rotate",
  incident: [
    { time: "1 Nov", who: "Log", text: "The disk was cleaned by hand last month." },
    {
      time: "Daily",
      who: "Log",
      text: "app.log grows by about 600 MB every day. Nothing ever cuts it.",
    },
    { time: "1 Dec", who: "Pager", text: "disk / is 92% full on web-1 and climbing" },
    { time: "1 Dec", who: "Crew", text: "Captain, didn't we clean this last month?" },
  ],
  real: "Cleaning by hand only buys time. On Linux, logrotate cuts logs into pieces, compresses the old ones and deletes the oldest. Packages ship a rule for it; home-made apps often forget one.",
  steps: [
    {
      who: "Crew",
      say: "Captain, the disk is filling up again, just like last month!",
      scene: room({
        cam: "wide",
        cap: "door",
        disk: 92,
        cpu: 15,
        mem: 40,
        crates: crates({ size: 0.62 }),
      }),
    },
    {
      who: "Captain",
      say: "Look at the hold: one log file that only grows. Nobody ever cuts it into pieces.",
      scene: room({
        cam: "hold",
        cap: "hold",
        pose: "point",
        disk: 92,
        cpu: 15,
        mem: 40,
        crates: crates({ size: 0.62 }),
      }),
      cmd: {
        input: "ls -lh /var/log/app",
        output: ["total 16G", "-rw-r--r-- 1 app app 16G Dec  1 04:00 app.log"],
      },
    },
    {
      who: "Captain",
      say: "Linux has a tool for this: logrotate. Its rules live in /etc/logrotate.d. Our app has no rule at all.",
      scene: room({
        cam: "desk",
        cap: "desk",
        pose: "point",
        disk: 92,
        cpu: 15,
        mem: 40,
        crates: crates({ size: 0.62 }),
      }),
      cmd: { input: "ls /etc/logrotate.d", output: ["apt  dpkg  nginx  rsyslog"] },
      predict: {
        question: "What should a rotation rule do with old logs?",
        options: [
          "Keep them all forever",
          "Compress them and delete the oldest",
          "Email them to the team",
        ],
        answer: 1,
        why: "A typical rule cuts the log daily, gzips the old pieces and keeps only the last few days.",
      },
    },
    {
      who: "Captain",
      say: "Tap the control desk to add a daily rotation rule for the app.",
      scene: room({
        cam: "desk",
        cap: "desk",
        pose: "point",
        disk: 92,
        cpu: 15,
        mem: 40,
        crates: crates({ size: 0.62 }),
      }),
      action: { label: "Tap the control desk", target: "desk" },
    },
    {
      who: "Captain",
      say: "Daily, keep 7, compress the rest. copytruncate lets the app keep writing safely while the log is cut.",
      scene: room({
        cam: "desk",
        cap: "desk",
        pose: "point",
        disk: 92,
        cpu: 15,
        mem: 40,
        crates: crates({ size: 0.62 }),
      }),
      cmd: {
        input: "cat /etc/logrotate.d/app",
        output: [
          "/var/log/app/*.log {",
          "    daily",
          "    rotate 7",
          "    compress",
          "    missingok",
          "    notifempty",
          "    copytruncate",
          "}",
        ],
      },
    },
    {
      who: "Captain",
      say: "Force one run to test it. 16 GB of text shrinks to about 1 GB of gzip. The disk is at 18%.",
      scene: room({
        cam: "hold",
        cap: "hold",
        pose: "wave",
        disk: 18,
        cpu: 15,
        mem: 40,
        crates: crates({ s: "rotated" }),
      }),
      cmd: {
        input: "sudo logrotate -f /etc/logrotate.d/app && ls -lh /var/log/app",
        output: [
          "-rw-r--r-- 1 app app    0 Dec  1 04:05 app.log",
          "-rw-r--r-- 1 app app 1.1G Dec  1 04:05 app.log.1.gz",
        ],
      },
    },
    {
      who: "Captain",
      say: "Now it cleans itself every night. Your turn, sailor!",
      scene: room({
        cam: "wide",
        cap: "door",
        pose: "wave",
        disk: 18,
        cpu: 15,
        mem: 40,
        crates: crates({ s: "rotated" }),
      }),
    },
  ],
  terminal: {
    host: "web-1",
    user: "captain",
    intro: [
      "Pager: disk / is 92% full on web-1 and climbing.",
      "Give the app a log rotation rule.",
    ],
    steps: [
      {
        goal: "See how big the app's log is",
        accept: ["ls -lh /var/log/app", "ls -lh /var/log/app/", "du -sh /var/log/app"],
        output: ["total 16G", "-rw-r--r-- 1 app app 16G Dec  1 04:00 app.log"],
        hint: "ls -lh lists files with readable sizes. The log is in /var/log/app",
        decoys: ["cat /var/log/app/app.log", "rm /var/log/app"],
      },
      {
        goal: "List the existing logrotate rules",
        accept: ["ls /etc/logrotate.d", "ls /etc/logrotate.d/"],
        output: ["apt  dpkg  nginx  rsyslog"],
        hint: "The rules are files in /etc/logrotate.d",
        decoys: ["ls /etc/cron.d", "cat /etc/hosts"],
      },
      {
        goal: "Install the app's rule (ready in /opt/app/logrotate.conf)",
        accept: [
          "sudo cp /opt/app/logrotate.conf /etc/logrotate.d/app",
          "cp /opt/app/logrotate.conf /etc/logrotate.d/app",
        ],
        output: [],
        hint: "Copy it with cp: cp <from> /etc/logrotate.d/app (writing there needs sudo).",
        decoys: ["mv /var/log/app /tmp", "sudo rm /etc/logrotate.d/apt"],
        needsSudo: true,
      },
      {
        goal: "Force one rotation to test the rule",
        accept: ["sudo logrotate -f /etc/logrotate.d/app", "logrotate -f /etc/logrotate.d/app"],
        output: [],
        hint: "logrotate -f forces a run. Give it the path of the rule.",
        decoys: ["sudo logrotate --help", "sudo systemctl restart app"],
        needsSudo: true,
      },
      {
        goal: "Check the result",
        accept: ["ls -lh /var/log/app", "ls -lh /var/log/app/"],
        output: [
          "-rw-r--r-- 1 app app    0 Dec  1 04:05 app.log",
          "-rw-r--r-- 1 app app 1.1G Dec  1 04:05 app.log.1.gz",
        ],
        hint: "Same command as the first step.",
        decoys: ["df -i", "uptime"],
      },
    ],
    extra: {
      pwd: ["/home/captain"],
      whoami: ["captain"],
      "df -h": ["/dev/sda1        20G   19G  1.6G  92% /"],
    },
    done: "Logs now rotate every night. Disk at 18%.",
  },
};

/* ---------------- Service down ---------------- */

const svcTypo: Situation = {
  name: "A typo in the config",
  incident: [
    { time: "14:00", who: "Log", text: "An admin edits nginx's config to add a new shop site." },
    { time: "14:01", who: "Log", text: "They restart nginx to load the change." },
    { time: "14:01", who: "Pager", text: "web-1: port 80 not answering" },
    { time: "14:02", who: "Users", text: "The website says 'This site can't be reached'!" },
  ],
  real: "Editing config by hand is a classic way to take a site down. One wrong word and the service refuses to start. That's why nginx has a built-in check: nginx -t.",
  steps: [
    {
      who: "Crew",
      say: "Captain! The website is down. Visitors get 'connection refused'.",
      scene: room({ cam: "wide", cap: "door", disk: 30, cpu: 5, mem: 30, engines: web("failed") }),
    },
    {
      who: "Captain",
      say: "Services are the engines of a server. systemd starts and watches them. nginx, our web engine, has failed.",
      scene: room({
        cam: "engines",
        cap: "engines",
        pose: "point",
        disk: 30,
        cpu: 5,
        mem: 30,
        engines: web("failed"),
      }),
      cmd: {
        input: "systemctl status nginx",
        output: [
          "x nginx.service - A high performance web server",
          "     Loaded: loaded (/lib/systemd/system/nginx.service; enabled)",
          "     Active: failed (Result: exit-code) since Mon 14:01:07",
        ],
      },
    },
    {
      who: "Captain",
      say: "Why? journalctl shows the engine's own logbook. Read the error closely.",
      scene: room({
        cam: "engines",
        cap: "engines",
        pose: "point",
        disk: 30,
        cpu: 5,
        mem: 30,
        engines: web("failed"),
      }),
      cmd: {
        input: "journalctl -u nginx -n 2",
        output: [
          'nginx[2210]: [emerg] unknown directive "servr_name" in /etc/nginx/sites-enabled/shop:3',
          "systemd[1]: nginx.service: Failed with result 'exit-code'.",
        ],
      },
      predict: {
        question: 'The log says unknown directive "servr_name". What is wrong?',
        options: [
          "The server is out of memory",
          "A typo in the config file",
          "nginx is not installed",
        ],
        answer: 1,
        why: "servr_name should be server_name. nginx stops at the first word it doesn't know, at line 3 of the shop file.",
      },
    },
    {
      who: "Captain",
      say: "Tap the nginx engine to fix the typo, then we test the config before starting anything.",
      scene: room({
        cam: "engines",
        cap: "engines",
        pose: "point",
        disk: 30,
        cpu: 5,
        mem: 30,
        engines: web("failed"),
      }),
      action: { label: "Tap the nginx engine", target: "nginx" },
    },
    {
      who: "Captain",
      say: "nginx -t checks the whole config without starting anything. It passes, so it is safe to start.",
      scene: room({
        cam: "engines",
        cap: "engines",
        pose: "point",
        disk: 30,
        cpu: 5,
        mem: 30,
        engines: web("failed"),
      }),
      cmd: {
        input: "sudo nginx -t",
        output: [
          "nginx: the configuration file /etc/nginx/nginx.conf syntax is ok",
          "nginx: configuration file /etc/nginx/nginx.conf test is successful",
        ],
      },
    },
    {
      who: "Captain",
      say: "Engine running. Rule of the sea: always run nginx -t before you restart.",
      scene: room({
        cam: "engines",
        cap: "engines",
        pose: "wave",
        disk: 30,
        cpu: 8,
        mem: 32,
        engines: web("running"),
      }),
      cmd: {
        input: "sudo systemctl restart nginx && systemctl is-active nginx",
        output: ["active"],
      },
    },
    {
      who: "Captain",
      say: "The website is back. Your turn, sailor!",
      scene: room({
        cam: "wide",
        cap: "door",
        pose: "wave",
        disk: 30,
        cpu: 8,
        mem: 32,
        engines: web("running"),
      }),
    },
  ],
  terminal: {
    host: "web-1",
    user: "captain",
    intro: ["Pager: web-1 port 80 not answering.", "Find out why nginx failed and bring it back."],
    steps: [
      {
        goal: "Check the nginx service",
        accept: [
          "systemctl status nginx",
          "sudo systemctl status nginx",
          "systemctl status nginx.service",
        ],
        output: [
          "x nginx.service - A high performance web server",
          "     Active: failed (Result: exit-code) since Mon 14:01:07",
        ],
        hint: "systemctl status <service>",
        decoys: ["ps nginx", "nginx --check"],
      },
      {
        goal: "Read nginx's last log lines",
        accept: [
          "journalctl -u nginx -n 2",
          "journalctl -u nginx",
          "sudo journalctl -u nginx",
          "journalctl -u nginx -n 20",
          "sudo journalctl -u nginx -n 20",
        ],
        output: [
          'nginx[2210]: [emerg] unknown directive "servr_name" in /etc/nginx/sites-enabled/shop:3',
        ],
        hint: "journalctl -u <service> shows one service's log.",
        decoys: ["cat /etc/hosts", "history"],
      },
      {
        goal: "Fix the typo: servr_name should be server_name",
        accept: [
          "sudo sed -i 's/servr_name/server_name/' /etc/nginx/sites-enabled/shop",
          "sed -i 's/servr_name/server_name/' /etc/nginx/sites-enabled/shop",
        ],
        output: [],
        hint: "sed -i 's/old/new/' <file> replaces text in a file. The file is /etc/nginx/sites-enabled/shop",
        decoys: ["sudo rm /etc/nginx/sites-enabled/shop", "sudo apt remove nginx"],
        needsSudo: true,
      },
      {
        goal: "Test the config",
        accept: ["sudo nginx -t", "nginx -t"],
        output: [
          "nginx: the configuration file /etc/nginx/nginx.conf syntax is ok",
          "nginx: configuration file /etc/nginx/nginx.conf test is successful",
        ],
        hint: "nginx -t tests the config without starting.",
        decoys: ["nginx -v", "sudo nginx -s stop"],
        needsSudo: true,
      },
      {
        goal: "Start nginx again",
        accept: ["sudo systemctl restart nginx", "sudo systemctl start nginx"],
        output: [],
        hint: "systemctl restart <service> (needs sudo).",
        decoys: ["sudo reboot", "systemctl status nginx"],
        needsSudo: true,
      },
    ],
    extra: { pwd: ["/home/captain"], whoami: ["captain"] },
    done: "nginx is active. The website is back.",
  },
};

const svcPort: Situation = {
  name: "The port is taken",
  incident: [
    {
      time: "10:00",
      who: "Log",
      text: "Someone installs a second web server, apache2, to test something.",
    },
    { time: "10:05", who: "Log", text: "The server reboots for updates. apache2 starts first." },
    { time: "10:06", who: "Pager", text: "nginx.service failed on web-1" },
    { time: "10:06", who: "Crew", text: "Captain, the website died after the reboot!" },
  ],
  real: "Only one program can listen on a port at a time. If another service grabs port 80 first, nginx fails with 'Address already in use'.",
  steps: [
    {
      who: "Crew",
      say: "Captain, after the reboot the website is gone!",
      scene: room({
        cam: "wide",
        cap: "door",
        disk: 30,
        cpu: 6,
        mem: 35,
        engines: [
          { id: "nginx", name: "nginx", s: "failed", port: 80 },
          { id: "apache2", name: "apache2", s: "running", port: 80 },
        ],
      }),
    },
    {
      who: "Captain",
      say: "nginx failed. Port 80 is the door web visitors knock on, and nginx says someone is already standing in it.",
      scene: room({
        cam: "engines",
        cap: "engines",
        pose: "point",
        disk: 30,
        cpu: 6,
        mem: 35,
        engines: [
          { id: "nginx", name: "nginx", s: "failed", port: 80 },
          { id: "apache2", name: "apache2", s: "running", port: 80 },
        ],
      }),
      cmd: {
        input: "journalctl -u nginx -n 1",
        output: ["nginx[901]: [emerg] bind() to 0.0.0.0:80 failed (98: Address already in use)"],
      },
    },
    {
      who: "Captain",
      say: "ss lists who is listening on each port. There it is: apache2 holds port 80.",
      scene: room({
        cam: "engines",
        cap: "engines",
        pose: "point",
        disk: 30,
        cpu: 6,
        mem: 35,
        engines: [
          { id: "nginx", name: "nginx", s: "failed", port: 80 },
          { id: "apache2", name: "apache2", s: "running", port: 80 },
        ],
      }),
      cmd: {
        input: "sudo ss -tlnp | grep :80",
        output: ['LISTEN 0 511 0.0.0.0:80 0.0.0.0:* users:(("apache2",pid=1432,fd=4))'],
      },
      predict: {
        question: "apache2 holds port 80. What is the clean fix?",
        options: ["Kill nginx", "Stop and disable apache2, then start nginx", "Reboot again"],
        answer: 1,
        why: "Stopping apache2 frees port 80 now. Disabling it stops it from grabbing the port again at the next reboot.",
      },
    },
    {
      who: "Captain",
      say: "Tap the apache2 engine to stop and disable it.",
      scene: room({
        cam: "engines",
        cap: "engines",
        pose: "point",
        disk: 30,
        cpu: 6,
        mem: 35,
        engines: [
          { id: "nginx", name: "nginx", s: "failed", port: 80 },
          { id: "apache2", name: "apache2", s: "running", port: 80 },
        ],
      }),
      action: { label: "Tap the apache2 engine", target: "apache2" },
    },
    {
      who: "Captain",
      say: "apache2 is stopped and won't start at boot. Now nginx can take port 80.",
      scene: room({
        cam: "engines",
        cap: "engines",
        pose: "wave",
        disk: 30,
        cpu: 6,
        mem: 30,
        engines: [
          { id: "nginx", name: "nginx", s: "running", port: 80 },
          { id: "apache2", name: "apache2", s: "stopped" },
        ],
      }),
      cmd: {
        input: "sudo systemctl disable --now apache2 && sudo systemctl start nginx",
        output: ["Removed /etc/systemd/system/multi-user.target.wants/apache2.service."],
      },
    },
    {
      who: "Captain",
      say: "One port, one listener. Remember that. Your turn!",
      scene: room({
        cam: "wide",
        cap: "door",
        pose: "wave",
        disk: 30,
        cpu: 6,
        mem: 30,
        engines: [
          { id: "nginx", name: "nginx", s: "running", port: 80 },
          { id: "apache2", name: "apache2", s: "stopped" },
        ],
      }),
    },
  ],
  terminal: {
    host: "web-1",
    user: "captain",
    intro: [
      "Pager: nginx.service failed on web-1 after a reboot.",
      "Find what took its port and fix it.",
    ],
    steps: [
      {
        goal: "Read why nginx failed",
        accept: [
          "journalctl -u nginx -n 1",
          "journalctl -u nginx",
          "sudo journalctl -u nginx",
          "journalctl -u nginx -n 20",
        ],
        output: ["nginx[901]: [emerg] bind() to 0.0.0.0:80 failed (98: Address already in use)"],
        hint: "journalctl -u nginx",
        decoys: ["cat /etc/nginx/nginx.conf", "nginx -v"],
      },
      {
        goal: "Find who is listening on port 80",
        accept: ["sudo ss -tlnp | grep :80", "sudo ss -tlnp", "ss -tlnp | grep :80", "ss -tlnp"],
        output: ['LISTEN 0 511 0.0.0.0:80 0.0.0.0:* users:(("apache2",pid=1432,fd=4))'],
        hint: "ss -tlnp lists listening TCP ports and their programs (sudo shows the names).",
        decoys: ["ping localhost", "ls /var/www"],
      },
      {
        goal: "Stop apache2 and stop it starting at boot",
        accept: [
          "sudo systemctl disable --now apache2",
          "sudo systemctl stop apache2 && sudo systemctl disable apache2",
        ],
        output: ["Removed /etc/systemd/system/multi-user.target.wants/apache2.service."],
        hint: "systemctl disable --now <service> does both in one go.",
        decoys: ["sudo kill -9 1", "sudo systemctl restart apache2"],
        needsSudo: true,
      },
      {
        goal: "Start nginx",
        accept: ["sudo systemctl start nginx", "sudo systemctl restart nginx"],
        output: [],
        hint: "systemctl start nginx (needs sudo).",
        decoys: ["sudo systemctl stop nginx", "nginx -t"],
        needsSudo: true,
      },
    ],
    extra: { pwd: ["/home/captain"], whoami: ["captain"] },
    done: "nginx owns port 80 again.",
  },
};

/* ---------------- Permission denied ---------------- */

const conf = (o: Partial<Locker> = {}): Locker[] => [
  { id: "config", name: "config.yml", perm: "-rw-------", owner: "root", open: false, ...o },
  { id: "data", name: "data/", perm: "drwxr-x---", owner: "app", open: true },
];

const permOwner: Situation = {
  name: "Config owned by root",
  incident: [
    {
      time: "11:00",
      who: "Log",
      text: "An admin copies a new config.yml to the server while logged in as root.",
    },
    { time: "11:01", who: "Log", text: "The app restarts to load it." },
    { time: "11:01", who: "Pager", text: "app.service failed: permission denied" },
    { time: "11:02", who: "Crew", text: "Captain, the app won't start!" },
  ],
  real: "Services usually run as their own user, not root. A file created by root belongs to root, so the service may not be allowed to read it.",
  steps: [
    {
      who: "Crew",
      say: "Captain, the app won't start. The log says permission denied!",
      scene: room({
        cam: "wide",
        cap: "door",
        disk: 30,
        cpu: 4,
        mem: 25,
        lockers: conf(),
        engines: [{ id: "app", name: "app", s: "failed" }],
      }),
    },
    {
      who: "Captain",
      say: "Each locker is a file. Its tag shows the owner and the permissions. config.yml belongs to root.",
      scene: room({
        cam: "lockers",
        cap: "lockers",
        pose: "point",
        disk: 30,
        cpu: 4,
        mem: 25,
        lockers: conf(),
        engines: [{ id: "app", name: "app", s: "failed" }],
      }),
      cmd: {
        input: "ls -l /etc/app/config.yml",
        output: ["-rw------- 1 root root 1.2K Dec  1 11:00 /etc/app/config.yml"],
      },
    },
    {
      who: "Captain",
      say: "Read it in 3 parts: owner rw-, group ---, others ---. Only root may read it, but our app runs as the user app.",
      scene: room({
        cam: "lockers",
        cap: "lockers",
        pose: "point",
        disk: 30,
        cpu: 4,
        mem: 25,
        lockers: conf(),
        engines: [{ id: "app", name: "app", s: "failed" }],
      }),
      cmd: { input: "grep User= /etc/systemd/system/app.service", output: ["User=app"] },
      predict: {
        question: "What is the safest fix?",
        options: [
          "chmod 777 the file",
          "Give the file to the app user with chown",
          "Run the app as root",
        ],
        answer: 1,
        why: "777 lets anyone read and change it, and running as root is risky. Giving the file to its real user is the safe fix.",
      },
    },
    {
      who: "Captain",
      say: "Tap the config.yml locker to hand it to the app user.",
      scene: room({
        cam: "lockers",
        cap: "lockers",
        pose: "point",
        disk: 30,
        cpu: 4,
        mem: 25,
        lockers: conf(),
        engines: [{ id: "app", name: "app", s: "failed" }],
      }),
      action: { label: "Tap the config.yml locker", target: "config" },
    },
    {
      who: "Captain",
      say: "Now the app user owns it, and still nobody else can read it. Restart the app.",
      scene: room({
        cam: "engines",
        cap: "engines",
        pose: "wave",
        disk: 30,
        cpu: 6,
        mem: 30,
        lockers: conf({ owner: "app", open: true }),
        engines: [{ id: "app", name: "app", s: "running" }],
      }),
      cmd: {
        input: "sudo chown app:app /etc/app/config.yml && sudo systemctl restart app",
        output: [
          "$ ls -l /etc/app/config.yml",
          "-rw------- 1 app app 1.2K Dec  1 11:00 /etc/app/config.yml",
        ],
      },
    },
    {
      who: "Captain",
      say: "Right key, right owner. Your turn, sailor!",
      scene: room({
        cam: "wide",
        cap: "door",
        pose: "wave",
        disk: 30,
        cpu: 6,
        mem: 30,
        lockers: conf({ owner: "app", open: true }),
        engines: [{ id: "app", name: "app", s: "running" }],
      }),
    },
  ],
  terminal: {
    host: "app-1",
    user: "captain",
    intro: [
      "Pager: app.service failed: permission denied.",
      "Find which file it can't read and fix the owner.",
    ],
    steps: [
      {
        goal: "Look at the config file's owner and permissions",
        accept: ["ls -l /etc/app/config.yml", "ls -l /etc/app", "ls -l /etc/app/"],
        output: ["-rw------- 1 root root 1.2K Dec  1 11:00 /etc/app/config.yml"],
        hint: "ls -l shows owner and permissions. The file is /etc/app/config.yml",
        decoys: ["cat /etc/app/config.yml", "cd /etc/app"],
      },
      {
        goal: "Check which user the app runs as",
        accept: [
          "grep User= /etc/systemd/system/app.service",
          "systemctl cat app",
          "cat /etc/systemd/system/app.service",
        ],
        output: ["User=app"],
        hint: "The service file is /etc/systemd/system/app.service. Look for User=",
        decoys: ["whoami", "id root"],
      },
      {
        goal: "Give the file to user and group app",
        accept: ["sudo chown app:app /etc/app/config.yml", "chown app:app /etc/app/config.yml"],
        output: [],
        hint: "chown user:group <file> (needs sudo).",
        decoys: ["sudo chmod 777 /etc/app/config.yml", "sudo rm /etc/app/config.yml"],
        needsSudo: true,
      },
      {
        goal: "Restart the app",
        accept: ["sudo systemctl restart app", "sudo systemctl start app"],
        output: [],
        hint: "systemctl restart app (needs sudo).",
        decoys: ["sudo reboot", "systemctl status sshd"],
        needsSudo: true,
      },
    ],
    extra: { pwd: ["/home/captain"], whoami: ["captain"] },
    done: "The app can read its config and is running.",
  },
};

const permExec: Situation = {
  name: "The script won't run",
  incident: [
    { time: "16:00", who: "Log", text: "A new deploy script, deploy.sh, is copied to the server." },
    { time: "16:02", who: "Log", text: "The deploy job tries to run it." },
    { time: "16:02", who: "Pager", text: "deploy failed: ./deploy.sh: Permission denied" },
    { time: "16:03", who: "Crew", text: "Captain, the deploy script won't even start!" },
  ],
  real: "Files you copy or download often arrive without the execute bit. Linux only runs a file as a program if it has the x permission.",
  steps: [
    {
      who: "Crew",
      say: "Captain, deploy.sh says Permission denied, and I'm the owner!",
      scene: room({
        cam: "wide",
        cap: "door",
        disk: 30,
        cpu: 4,
        mem: 25,
        lockers: [
          { id: "deploy", name: "deploy.sh", perm: "-rw-r--r--", owner: "deploy", open: false },
        ],
      }),
      cmd: { input: "./deploy.sh", output: ["bash: ./deploy.sh: Permission denied"] },
    },
    {
      who: "Captain",
      say: "Look at the tag: rw- r-- r--. Read and write, but no x anywhere. Nobody may run it as a program.",
      scene: room({
        cam: "lockers",
        cap: "lockers",
        pose: "point",
        disk: 30,
        cpu: 4,
        mem: 25,
        lockers: [
          { id: "deploy", name: "deploy.sh", perm: "-rw-r--r--", owner: "deploy", open: false },
        ],
      }),
      cmd: {
        input: "ls -l deploy.sh",
        output: ["-rw-r--r-- 1 deploy deploy 2.3K Dec  1 16:00 deploy.sh"],
      },
      predict: {
        question: "Which command lets it run?",
        options: ["chown root deploy.sh", "rm deploy.sh", "chmod +x deploy.sh"],
        answer: 2,
        why: "chmod +x adds the execute permission. The owner is already right, so chown would not help.",
      },
    },
    {
      who: "Captain",
      say: "Tap the deploy.sh locker to add the x permission.",
      scene: room({
        cam: "lockers",
        cap: "lockers",
        pose: "point",
        disk: 30,
        cpu: 4,
        mem: 25,
        lockers: [
          { id: "deploy", name: "deploy.sh", perm: "-rw-r--r--", owner: "deploy", open: false },
        ],
      }),
      action: { label: "Tap the deploy.sh locker", target: "deploy" },
    },
    {
      who: "Captain",
      say: "Now it reads rwx r-x r-x: everyone may run it, only the owner may change it.",
      scene: room({
        cam: "lockers",
        cap: "lockers",
        pose: "point",
        disk: 30,
        cpu: 4,
        mem: 25,
        lockers: [
          { id: "deploy", name: "deploy.sh", perm: "-rwxr-xr-x", owner: "deploy", open: true },
        ],
      }),
      cmd: {
        input: "chmod +x deploy.sh && ls -l deploy.sh",
        output: ["-rwxr-xr-x 1 deploy deploy 2.3K Dec  1 16:00 deploy.sh"],
      },
    },
    {
      who: "Captain",
      say: "And it runs. Your turn, sailor!",
      scene: room({
        cam: "wide",
        cap: "door",
        pose: "wave",
        disk: 30,
        cpu: 12,
        mem: 28,
        lockers: [
          { id: "deploy", name: "deploy.sh", perm: "-rwxr-xr-x", owner: "deploy", open: true },
        ],
      }),
      cmd: { input: "./deploy.sh", output: ["Deploying knackup v2.0... done"] },
    },
  ],
  terminal: {
    host: "app-1",
    user: "deploy",
    intro: ["Pager: deploy failed: ./deploy.sh: Permission denied.", "Make the script runnable."],
    steps: [
      {
        goal: "Try to run the script",
        accept: ["./deploy.sh"],
        output: ["bash: ./deploy.sh: Permission denied"],
        hint: "Run a script in this folder with ./ in front of its name.",
        decoys: ["deploy", "run deploy.sh"],
      },
      {
        goal: "Look at its permissions",
        accept: ["ls -l deploy.sh", "ls -l", "ls -la"],
        output: ["-rw-r--r-- 1 deploy deploy 2.3K Dec  1 16:00 deploy.sh"],
        hint: "ls -l shows permissions.",
        decoys: ["cat deploy.sh", "pwd"],
      },
      {
        goal: "Add the execute permission",
        accept: ["chmod +x deploy.sh", "chmod u+x deploy.sh", "chmod 755 deploy.sh"],
        output: [],
        hint: "chmod +x <file> adds the x permission.",
        decoys: ["chown root deploy.sh", "chmod -w deploy.sh"],
      },
      {
        goal: "Run it again",
        accept: ["./deploy.sh"],
        output: ["Deploying knackup v2.0... done"],
        hint: "Same as the first step.",
        decoys: ["sh", "bash"],
      },
    ],
    extra: { pwd: ["/home/deploy"], whoami: ["deploy"], ls: ["deploy.sh"] },
    done: "deploy.sh runs. The deploy is out.",
  },
};

/* ---------------- Server slow ---------------- */

const crewNormal = (backup: Partial<Worker> = {}): Worker[] => [
  { id: "nginx", name: "nginx", cpu: 4 },
  { id: "app", name: "app", cpu: 10 },
  { id: "backup", name: "backup.sh", cpu: 98, s: "hog", ...backup },
];

const slowCpu: Situation = {
  name: "A runaway process",
  incident: [
    { time: "03:00", who: "Log", text: "A nightly backup script starts." },
    { time: "03:05", who: "Log", text: "A bug makes it loop forever instead of finishing." },
    { time: "08:30", who: "Pager", text: "web-1 CPU at 99% for 5 hours" },
    { time: "08:31", who: "Users", text: "Every page takes 10 seconds to load!" },
  ],
  real: "One stuck process can eat a whole CPU core. top shows it in seconds, and kill stops it by its process number, the PID.",
  steps: [
    {
      who: "Crew",
      say: "Captain, everything is so slow! Customers are leaving.",
      scene: room({ cam: "wide", cap: "door", disk: 40, cpu: 99, mem: 45, crew: crewNormal() }),
    },
    {
      who: "Captain",
      say: "Every process is a crew member doing a job. top shows who works hardest. Look at backup.sh running in circles.",
      scene: room({
        cam: "crew",
        cap: "crew",
        pose: "point",
        disk: 40,
        cpu: 99,
        mem: 45,
        crew: crewNormal(),
      }),
      cmd: {
        input: "top -b -n 1 | head -10",
        output: [
          "  PID USER     %CPU %MEM COMMAND",
          " 4242 root     98.7  1.2 backup.sh",
          " 1310 app       9.8  6.1 app",
          "  880 www-data   4.1  0.8 nginx",
        ],
      },
      predict: {
        question: "backup.sh is stuck at 98% CPU. What do we do first?",
        options: ["Reboot the server", "Stop process 4242 with kill", "Buy a bigger server"],
        answer: 1,
        why: "kill 4242 sends SIGTERM, a polite request to stop. Only if it ignores that do you use kill -9.",
      },
    },
    {
      who: "Captain",
      say: "Tap backup.sh to send it the stop signal.",
      scene: room({
        cam: "crew",
        cap: "crew",
        pose: "point",
        disk: 40,
        cpu: 99,
        mem: 45,
        crew: crewNormal(),
      }),
      action: { label: "Tap backup.sh", target: "backup" },
    },
    {
      who: "Captain",
      say: "SIGTERM sent. backup.sh cleaned up and stopped. The CPU is free again.",
      scene: room({
        cam: "crew",
        cap: "crew",
        pose: "point",
        disk: 40,
        cpu: 14,
        mem: 44,
        crew: crewNormal({ cpu: 0, s: "stopped" }),
      }),
      cmd: {
        input: "kill 4242 && uptime",
        output: [" 08:34:12 up 12 days,  load average: 0.42, 2.10, 5.80"],
      },
    },
    {
      who: "Captain",
      say: "The load is falling. Next, someone must fix the loop in the script. Your turn, sailor!",
      scene: room({
        cam: "wide",
        cap: "door",
        pose: "wave",
        disk: 40,
        cpu: 14,
        mem: 44,
        crew: crewNormal({ cpu: 0, s: "stopped" }),
      }),
    },
  ],
  terminal: {
    host: "web-1",
    user: "root",
    intro: ["Pager: web-1 CPU at 99% for 5 hours.", "Find the process and stop it."],
    steps: [
      {
        goal: "Find the busiest process",
        accept: [
          "top",
          "top -b -n 1",
          "top -b -n 1 | head -10",
          "ps aux --sort=-%cpu | head -5",
          "ps aux --sort=-%cpu",
        ],
        output: [
          "  PID USER     %CPU %MEM COMMAND",
          " 4242 root     98.7  1.2 backup.sh",
          " 1310 app       9.8  6.1 app",
        ],
        hint: "top shows processes sorted by CPU.",
        decoys: ["df -h", "ls /proc"],
      },
      {
        goal: "Ask process 4242 to stop",
        accept: ["kill 4242", "kill -15 4242", "kill -TERM 4242"],
        output: [],
        hint: "kill <PID> sends the polite stop signal.",
        decoys: ["kill -9 1", "rm 4242"],
      },
      {
        goal: "Check the load is falling",
        accept: ["uptime", "top", "top -b -n 1"],
        output: [" 08:34:12 up 12 days,  load average: 0.42, 2.10, 5.80"],
        hint: "uptime shows the load average for 1, 5 and 15 minutes.",
        decoys: ["date", "free"],
      },
    ],
    extra: { pwd: ["/root"], whoami: ["root"] },
    done: "CPU back to normal. Pages are fast again.",
  },
};

const crewLeak = (fixed = false): Worker[] => [
  { id: "app", name: "app", cpu: 8, mem: 10, s: fixed ? "ok" : "stopped" },
  { id: "report", name: "report-worker", cpu: 12, mem: fixed ? 15 : 78, s: fixed ? "ok" : "leak" },
  { id: "nginx", name: "nginx", cpu: 3, mem: 2 },
];

const slowMem: Situation = {
  name: "Out of memory",
  incident: [
    { time: "09:00", who: "Log", text: "A report worker starts its weekly job." },
    { time: "09:40", who: "Log", text: "Its memory keeps growing: 1 GB, 2 GB, 3 GB..." },
    { time: "09:52", who: "Pager", text: "app process killed on web-1" },
    { time: "09:53", who: "Crew", text: "Captain, the app just died out of nowhere!" },
  ],
  real: "When Linux runs out of memory, the kernel's OOM killer picks a process and kills it to save the server. Often it is not the process that leaked.",
  steps: [
    {
      who: "Crew",
      say: "Captain, the app died and nobody touched it!",
      scene: room({ cam: "wide", cap: "door", disk: 40, cpu: 30, mem: 97, crew: crewLeak() }),
    },
    {
      who: "Captain",
      say: "Memory is almost gone. Out of 3.8 GB, only 58 MB is still available.",
      scene: room({
        cam: "crew",
        cap: "crew",
        pose: "point",
        disk: 40,
        cpu: 30,
        mem: 97,
        crew: crewLeak(),
      }),
      cmd: {
        input: "free -h",
        output: [
          "               total        used        free      shared  buff/cache   available",
          "Mem:           3.8Gi       3.7Gi        62Mi       1.0Mi        84Mi        58Mi",
        ],
      },
    },
    {
      who: "Captain",
      say: "The kernel's log tells the truth: the OOM killer killed our app to save the server.",
      scene: room({
        cam: "crew",
        cap: "crew",
        pose: "point",
        disk: 40,
        cpu: 30,
        mem: 97,
        crew: crewLeak(),
      }),
      cmd: {
        input: 'sudo dmesg | grep -i "killed process"',
        output: ["Out of memory: Killed process 1310 (app) total-vm:1450212kB, anon-rss:402112kB"],
      },
    },
    {
      who: "Captain",
      say: "But who ate the memory? ps sorts by memory: report-worker uses 78%.",
      scene: room({
        cam: "crew",
        cap: "crew",
        pose: "point",
        disk: 40,
        cpu: 30,
        mem: 97,
        crew: crewLeak(),
      }),
      cmd: {
        input: "ps aux --sort=-%mem | head -3",
        output: [
          "USER     PID %CPU %MEM COMMAND",
          "report  2280 12.0 78.4 report-worker",
          "www-data 880  0.5  2.1 nginx",
        ],
      },
      predict: {
        question: "report-worker uses 78% of memory and keeps growing. What is going on?",
        options: ["A memory leak in report-worker", "The disk is full", "The app was too big"],
        answer: 0,
        why: "A leak means memory is taken and never given back. The app was only the victim the OOM killer picked.",
      },
    },
    {
      who: "Captain",
      say: "Tap report-worker to restart it, then bring the app back.",
      scene: room({
        cam: "crew",
        cap: "crew",
        pose: "point",
        disk: 40,
        cpu: 30,
        mem: 97,
        crew: crewLeak(),
      }),
      action: { label: "Tap report-worker", target: "report" },
    },
    {
      who: "Captain",
      say: "Memory is back to 35%. The real fix is the leak in its code, plus a memory limit so it can't take the whole server again.",
      scene: room({
        cam: "crew",
        cap: "crew",
        pose: "wave",
        disk: 40,
        cpu: 20,
        mem: 35,
        crew: crewLeak(true),
      }),
      cmd: { input: "sudo systemctl restart report-worker app", output: [] },
    },
    {
      who: "Captain",
      say: "Find the eater, not just the victim. Your turn, sailor!",
      scene: room({
        cam: "wide",
        cap: "door",
        pose: "wave",
        disk: 40,
        cpu: 20,
        mem: 35,
        crew: crewLeak(true),
      }),
    },
  ],
  terminal: {
    host: "web-1",
    user: "captain",
    intro: ["Pager: app process killed on web-1.", "Find out why and who ate the memory."],
    steps: [
      {
        goal: "Check the memory",
        accept: ["free -h", "free", "free -m"],
        output: [
          "               total        used        free      shared  buff/cache   available",
          "Mem:           3.8Gi       3.7Gi        62Mi       1.0Mi        84Mi        58Mi",
        ],
        hint: "free -h shows memory in readable sizes.",
        decoys: ["df -h", "du -h"],
      },
      {
        goal: "Search the kernel log for killed processes",
        accept: [
          'sudo dmesg | grep -i "killed process"',
          "sudo dmesg | grep -i killed",
          "sudo dmesg | grep -i oom",
          'dmesg | grep -i "killed process"',
          "dmesg | grep -i killed",
        ],
        output: ["Out of memory: Killed process 1310 (app) total-vm:1450212kB, anon-rss:402112kB"],
        hint: 'dmesg prints the kernel log. Pipe it to grep -i "killed process".',
        decoys: ["history", "cat /etc/passwd"],
        needsSudo: true,
      },
      {
        goal: "Find who uses the most memory",
        accept: [
          "ps aux --sort=-%mem | head -3",
          "ps aux --sort=-%mem | head",
          "ps aux --sort=-%mem",
          "top",
        ],
        output: ["USER     PID %CPU %MEM COMMAND", "report  2280 12.0 78.4 report-worker"],
        hint: "ps aux --sort=-%mem sorts by memory, biggest first.",
        decoys: ["ps", "uptime"],
      },
      {
        goal: "Restart report-worker and the app",
        accept: [
          "sudo systemctl restart report-worker app",
          "sudo systemctl restart app report-worker",
        ],
        output: [],
        hint: "systemctl restart can take two services at once.",
        decoys: ["sudo reboot", "sudo kill -9 1"],
        needsSudo: true,
      },
    ],
    extra: { pwd: ["/home/captain"], whoami: ["captain"] },
    done: "Memory back to 35%. The app is up.",
  },
};

export const LINUX_SITUATIONS: Record<string, Situation[]> = {
  "disk-full": [diskBig, diskRotate],
  "service-down": [svcTypo, svcPort],
  "permission-denied": [permOwner, permExec],
  "server-slow": [slowCpu, slowMem],
};

export type { TermLevel };
