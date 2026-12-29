# DevOps learnings

One important flow from each DevOps tool, animated step by step.

Open `main.html` in a browser. There is nothing to install or build.

| Topic | Walkthrough | File |
| --- | --- | --- |
| Linux | `grep ERROR app.log \| wc -l` | `linux/command-pipeline.html` |
| Docker | `docker run -p 8080:80 nginx` | `docker/docker-run.html` |
| Kubernetes | `kubectl apply -f frontend.yaml` | `kubernetes/kubectl-apply.html` |
| Jenkins | `git push` with a `Jenkinsfile` | `jenkins/pipeline-run.html` |
| GitHub Actions | `git push` with a `deploy.yml` | `github-actions/workflow-run.html` |
| Terraform | `terraform apply` | `terraform/terraform-apply.html` |

`assets/flow.css` and `assets/flow.js` hold the look and the animation for all pages. `index.html` only forwards to `main.html`, so the site also works on GitHub Pages.

## Add a topic

1. Copy an existing page into a new folder, for example `ansible/playbook-run.html`.
2. Change the header, the reference cards and the `Flow({...})` call at the bottom.
3. Add a section to `main.html`, and a link to the `topnav` of the other pages.

The parts of `Flow({...})`:

| Key | What it is |
| --- | --- |
| `view` | Width and height of the diagram |
| `zones` | Dashed areas. `c` is the colour: `client`, `cp`, `node` or `sys` |
| `nodes` | Fixed boxes. `chips` are the small labels inside |
| `cards` | Boxes that change state: `ghost`, `wait`, `busy`, `ok`, `bad`, `idle` |
| `edges` | Lines: `['api.r', 'etcd.l']` joins two sides, `'api.b.25'` is a quarter along the bottom. An SVG path also works |
| `steps` | One entry per step, see below |

In a step, `on` lists the highlighted nodes and `flows` is what moves, in order: `p` is an edge (`'-id'` runs it backwards, an array runs several at once), `c` a chip, `m` the caption, and `set` the new state of a card.

Add `#step-5` to the address of a walkthrough to link to one step. The ← and → keys move between steps, and Space plays.
