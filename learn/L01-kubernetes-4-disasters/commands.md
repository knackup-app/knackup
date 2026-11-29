# L01 · All commands on one page

Everything runs on your own laptop. Nothing here costs money.

## 0. Install once

| Tool | What it does | Windows install |
|---|---|---|
| Docker Desktop | Runs containers (our "servers" are containers) | docker.com/products/docker-desktop |
| kind | Makes a Kubernetes cluster inside Docker | `winget install Kubernetes.kind` |
| kubectl | The command you use to talk to Kubernetes | `winget install Kubernetes.kubectl` |

Mac: `brew install kind kubectl`. Linux: see kind.sigs.k8s.io and kubernetes.io/docs/tasks/tools.

Check: `docker version`, `kind version`, `kubectl version --client`.

## 1. Start the lab

Run these from the [`lab/`](lab/) folder.

```bash
kind create cluster --config kind-config.yaml
kubectl apply -f https://github.com/kubernetes-sigs/metrics-server/releases/download/v0.7.2/components.yaml
kubectl -n kube-system patch deployment metrics-server --type=json -p '[{"op":"add","path":"/spec/template/spec/containers/0/args/-","value":"--kubelet-insecure-tls"}]'
kubectl apply -f knackup.yaml
kubectl get nodes                 # 1 control-plane + 3 workers, all Ready
kubectl get pods -o wide          # 3 knackup Pods Running, one on each worker
kubectl top pods                  # works after about 1 minute (metrics-server ready)
```

Tip: keep a second terminal open with `kubectl get pods -o wide -w` to watch everything live.

## 2. Disaster 1 · Self-healing

```bash
kubectl get pods
kubectl delete pod <one-knackup-pod-name>
kubectl get pods -w
```

## 3. Disaster 2 · Bad update + rollback

```bash
kubectl set image deployment/knackup app=registry.k8s.io/hpa-example:v2-typo
kubectl get pods
kubectl rollout status deployment/knackup --timeout=20s
kubectl run check --rm -it --restart=Never --image=busybox:1.36 -- wget -qO- http://knackup
kubectl rollout undo deployment/knackup
kubectl rollout status deployment/knackup
```

## 4. Disaster 3 · Autoscaling

```bash
kubectl autoscale deployment knackup --cpu-percent=50 --min=2 --max=10
kubectl get hpa -w
kubectl run load --restart=Never --image=busybox:1.36 -- /bin/sh -c "while true; do wget -q -O- http://knackup; done"
kubectl get pods -o wide
kubectl delete pod load
kubectl get hpa -w                # back to 2 after about 5 minutes
```

## 5. Disaster 4 · A server dies

```bash
kubectl delete hpa knackup
kubectl scale deployment knackup --replicas=3
kubectl get pods -o wide
docker stop l01-worker2
kubectl get nodes -w
kubectl get pods -o wide -w
docker start l01-worker2
kubectl get nodes
```

## 6. Clean up

```bash
kind delete cluster --name l01
```

## If something does not work

| You see | Try this |
|---|---|
| `kubectl top pods` says metrics not available | Wait 1 minute after installing metrics-server, then try again |
| HPA shows `<unknown>/50%` | metrics-server is not ready yet, or the patch command was skipped |
| `kind create cluster` fails | Make sure Docker Desktop is running |
| Pods stay `Pending` | `kubectl describe pod <name>` and read the Events at the bottom |
