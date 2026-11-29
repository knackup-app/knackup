# L01 · 4 real disasters, and how Kubernetes fixes each one

**Video:** DevOps with Rajesh, long video L01 (the link will be added after the video is published)
**Lab:** [`lab/`](lab/) · **All commands in one page:** [`commands.md`](commands.md) · **Words:** [`../glossary.md`](../glossary.md)

## The main idea

In Kubernetes you **say once what you want**: "run 3 copies of KnackUp, version 1".
Kubernetes then **checks it all the time**. If reality is different from what you asked for, it fixes it by itself.

All 4 fixes in this video are this same idea.

## Lab setup

- **3 worker servers** (in the lab they are 3 Docker containers made by `kind`). A group of servers working together is a **cluster**.
- **KnackUp** runs as **3 copies**. In Kubernetes each copy is a **Pod**.
- The thing that keeps "3 copies" true is a **Deployment**.
- Users reach the copies through one fixed address, a **Service**.

---

## Disaster 1 · A copy crashes → Self-healing

**The real story.** Boeing 787 planes had a counter in the power system that filled up after 248 days of being switched on.
Like a bike km meter going from 99999 back to 00000, it reset, and that could switch off the power.
The fix for years: **restart the plane before day 248**. A person had to remember it.

**The problem.** Software crashes. If a person must notice and restart it, users wait, maybe at 2 AM.

**How Kubernetes solves it.** You asked for 3 copies. One dies, so only 2 are left. Kubernetes sees "2 is not 3" and starts a new copy straight away. No person needed.

**Try it yourself:**
```bash
kubectl get pods
kubectl delete pod <one-knackup-pod-name>
kubectl get pods -w
```
**Expected result:** the old Pod goes `Terminating`, a new Pod appears `ContainerCreating`, then `Running`. Back to 3.

> **In one line:** if a copy dies, Kubernetes brings it back by itself.

---

## Disaster 2 · A bad update → Rolling update + rollback

**The real story.** July 2024: one CrowdStrike security update went to about 8.5 million Windows computers **at the same time**.
They all crashed (blue screen). In India, airports wrote boarding passes by hand.

**The problem.** Updating **every copy at once** means one mistake breaks everything at once.

**How Kubernetes solves it.**
- **Rolling update:** Kubernetes updates **one copy at a time**. A new copy must be healthy before an old one is removed.
- If the new copy never becomes healthy, the update **stops there**. The old copies keep serving users.
- **Rollback:** one command takes you back to the old, working version.

**Try it yourself** (the version name has a deliberate spelling mistake, so that version does not exist):
```bash
kubectl set image deployment/knackup app=registry.k8s.io/hpa-example:v2-typo
kubectl get pods
kubectl rollout status deployment/knackup --timeout=20s
kubectl run check --rm -it --restart=Never --image=busybox:1.36 -- wget -qO- http://knackup
kubectl rollout undo deployment/knackup
kubectl rollout status deployment/knackup
```
**Expected result:** one new Pod with `ErrImagePull` / `ImagePullBackOff` ("I could not download this version"),
the 3 old Pods still `Running`, the check prints `OK!` (users are still served), and after `rollout undo` you see "successfully rolled out".

> **In one line:** update one copy at a time; if something goes wrong, `rollout undo` takes you back.

---

## Disaster 3 · A sudden crowd → Autoscaling

**The real story.** 2019 World Cup, India vs New Zealand: about 25.3 million people watched live on Hotstar at the same time.
Many of us have faced this too: Tatkal booking at 10 AM. Fine at 9:59, then everyone clicks at once.

**The problem.** Each copy can handle only so many users. With a fixed number of copies, extra users wait or fail.

**The picture.** A supermarket billing counter: long queue, open more counters. Short queue, close them.

**How Kubernetes solves it.** **Autoscaling** (HPA, Horizontal Pod Autoscaler). Our rule: when average **CPU** goes over **50 percent**, add copies. Minimum 2, maximum 10.

**Try it yourself:**
```bash
kubectl autoscale deployment knackup --cpu-percent=50 --min=2 --max=10
kubectl get hpa -w        # keep this running in a second terminal
kubectl run load --restart=Never --image=busybox:1.36 -- /bin/sh -c "while true; do wget -q -O- http://knackup; done"
kubectl get pods -o wide
kubectl delete pod load
```
**Expected result:** CPU climbs past 50 %, the number of copies goes up by itself (it takes 1 to 3 minutes).
After you stop the load, it comes back down to 2 in about 5 minutes. You do not pay for copies you do not need.

> **In one line:** when the crowd grows, copies grow by themselves; when the crowd leaves, they come down.

---

## Disaster 4 · A whole server dies → Moving work to healthy servers

**The real story.** 28 February 2017, AWS: an engineer typed a command to remove a few servers, but **one value was typed wrong**,
so far more servers were removed. They ran S3, a huge online storage, so many websites went down.
Those systems had not been fully restarted in years, so the restart itself was slow: from 9:37 AM to 1:54 PM (their time).

**The problem.** Servers **will** fail one day. The work on them must move somewhere else by itself.

**How Kubernetes solves it.**
- Kubernetes marks the dead server **NotReady**, then waits a little (it might be a short network blip).
- By default it waits **5 minutes** (300 seconds). In our lab file we cut it to **30 seconds** so the demo is quick.
- The **scheduler** then starts the lost copies on the healthy servers. Like a food delivery app deciding which rider gets an order, the scheduler decides which server runs which copy.

**Try it yourself:**
```bash
kubectl delete hpa knackup                       # reset from Disaster 3
kubectl scale deployment knackup --replicas=3
kubectl get pods -o wide                         # note which Pods are on l01-worker2
docker stop l01-worker2                          # stop one server, like pulling out its power plug
kubectl get nodes -w                             # l01-worker2 becomes NotReady (about 40-50 s)
kubectl get pods -o wide -w                      # about 30 s later its Pods start on the other servers
docker start l01-worker2
kubectl get nodes                                # Ready again
```

> **In one line:** if a server fails, its copies move to a healthy server by themselves.

---

## Do you really need Kubernetes?

**Not always.** A small website, one server and a few users do not need Kubernetes.
That is like booking a big lorry to send a small parcel. Learning and running Kubernetes costs time and money, and one simple server is enough there.

Kubernetes really helps when the app is big, many people use it at once, and nobody should have to wake up at 2 AM when something breaks.

## Recap

| Disaster | Kubernetes feature | Command to remember |
|---|---|---|
| A copy crashes | Self-healing (Deployment keeps the count) | `kubectl delete pod ...` and watch it come back |
| A bad update | Rolling update + rollback | `kubectl rollout undo deployment/knackup` |
| A sudden crowd | Autoscaling (HPA) | `kubectl autoscale deployment knackup --cpu-percent=50 --min=2 --max=10` |
| A server dies | Node NotReady + scheduler moves the Pods | `kubectl get pods -o wide -w` |

## Sources

- Boeing 787, 248 days: FAA Airworthiness Directive 2015-09-07 (federalregister.gov, 1 May 2015)
- CrowdStrike, 8.5 million devices: Microsoft, July 2024 (reported by TechCrunch, 20 Jul 2024); CrowdStrike incident review, Jul/Aug 2024
- AWS S3 outage, 28 Feb 2017: aws.amazon.com/message/41926
- Kubernetes docs: Deployments and rolling updates; Horizontal Pod Autoscaling walkthrough; Taints and tolerations (300 s default)
