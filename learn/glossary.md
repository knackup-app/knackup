# Glossary: Kubernetes terms in simple words

New terms are added with every video. The video in which a term first appears is shown in brackets.

| Term | Meaning |
|---|---|
| **Server / Node** (L01) | One computer that runs your app. In Kubernetes a server is called a node. |
| **Cluster** (L01) | A group of servers working together as one team. |
| **Container** (L01) | Your app packed with everything it needs, so it runs the same everywhere. |
| **Image** (L01) | The packed file a container starts from. Like an installer. It has a name and a version (tag). |
| **Pod** (L01) | One running copy of your app in Kubernetes. |
| **Deployment** (L01) | Your instruction "keep N copies of this version running". Kubernetes keeps it true. |
| **Service** (L01) | One fixed address in front of all the copies, so users do not need to know which copy they hit. |
| **Self-healing** (L01) | A copy dies, Kubernetes starts a new one by itself. |
| **Rolling update** (L01) | Updating one copy at a time instead of all at once. |
| **Rollback / rollout undo** (L01) | Going back to the previous working version with one command. |
| **ErrImagePull / ImagePullBackOff** (L01) | "I could not download this image": usually a wrong name or version. |
| **Autoscaling / HPA** (L01) | Adding copies when the load is high and removing them when it is low. HPA = Horizontal Pod Autoscaler. |
| **CPU percent** (L01) | How busy a copy is, compared with the CPU it asked for. |
| **NotReady** (L01) | Kubernetes cannot reach a server any more. |
| **Scheduler** (L01) | The part of Kubernetes that decides which server runs which copy. |
| **kind** (L01) | A tool that makes a small Kubernetes cluster inside Docker on your laptop. |
| **kubectl** (L01) | The command-line tool you use to talk to Kubernetes. |
| **metrics-server** (L01) | Collects CPU and memory numbers so autoscaling can work. |
