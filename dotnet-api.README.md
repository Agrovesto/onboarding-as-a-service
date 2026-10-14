> Historical documentation: use `docs/operations.md` and `docs/operational-parity.md` for the current operational contract and verification limits.

# `dotnet-api.yml` — CI/CD setup guide

> **Copy target:** place the workflow at  
> `.github/workflows/dotnet-api.yml`  
> (this repo keeps it at the root so you can copy it yourself).

## Pipeline graph

```
meta ─┬─ test ──────────────┐
      ├─ security-fs ───────┼─ container (build + Trivy image + smoke /health)
      └─ sonarqube (needs test)
                              │
                    [push dev|main only]
                              ▼
                          push-ecr  (linux/amd64 + linux/arm64)
                              │
              ┌───────────────┴───────────────┐
              ▼                               ▼
         deploy-dev                      deploy-prod
      (EC2 compose/SSH/SSM)         (ECS Fargate + rollback)
              │                               │
              └─────────── ci-gate ───────────┘
```

## Required GitHub configuration

### Secrets

| Name | Purpose |
|------|---------|
| `SONAR_TOKEN` | SonarQube user/project token |
| `AWS_ROLE_ARN_DEV` | OIDC IAM role for the **dev** AWS account |
| `AWS_ROLE_ARN_PROD` | OIDC IAM role for the **prod** AWS account |
| `DEV_SSH_PRIVATE_KEY` | (optional) PEM for EC2 docker-compose deploy |
| `DEV_SSH_HOST` | (optional) EC2 public/private DNS |
| `DEV_SSH_USER` | (optional) SSH user, default `ubuntu` |

### Variables (repo or environment)

| Name | Example | Notes |
|------|---------|-------|
| `SONAR_HOST_URL` | `https://sonar.agrovesto.com` | Skip Sonar if empty |
| `SONAR_PROJECT_KEY` | `agrovesto_nomaos-onboarding-api` | |
| `AWS_REGION` | `eu-west-1` | Default in workflow |
| `ECR_REPOSITORY` | `nomaos-onboarding-api` | |
| `ECS_CLUSTER_PROD` | `agrovesto-prod` | Required for prod |
| `ECS_SERVICE_PROD` | `nomaos-onboarding-api` | Required for prod |
| `ECS_CONTAINER_NAME` | `api` | Container name inside the task def |
| `PROD_ALB_HEALTH_URL` | `https://api.agrovesto.com/health/status` | Live probe after deploy |
| `DEV_COMPOSE_PATH` | `/opt/nomaos/docker-compose.yml` | |
| `DEV_COMPOSE_SERVICE` | `api` | |
| `DEV_INSTANCE_ID` | `i-0abc…` | SSM fallback when SSH unset |
| `DOTNET_VERSION` | `8.0.x` | SDK on the runner |
| `DOCKER_DOTNET_VERSION` | `8.0` | Dockerfile `ARG DOTNET_VERSION` |

### Environments

Create GitHub Environments:

- `development` — optional reviewers
- `production` — **required reviewers** recommended (blocks `deploy-prod`)

### AWS OIDC trust (both accounts)

```json
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Principal": { "Federated": "arn:aws:iam::<ACCOUNT_ID>:oidc-provider/token.actions.githubusercontent.com" },
    "Action": "sts:AssumeRoleWithWebIdentity",
    "Condition": {
      "StringEquals": {
        "token.actions.githubusercontent.com:aud": "sts.amazonaws.com"
      },
      "StringLike": {
        "token.actions.githubusercontent.com:sub": "repo:Agrovesto/onboarding-as-a-service:*"
      }
    }
  }]
}
```

Minimum IAM permissions:

- **Dev role:** `ecr:*` (push/pull on the repo), optional `ssm:SendCommand` on the EC2 instance
- **Prod role:** `ecr:GetAuthorizationToken` + push, `ecs:Describe*`, `ecs:RegisterTaskDefinition`, `ecs:UpdateService`, `ecs:DescribeTaskDefinition`, `iam:PassRole` on the ECS task execution/task roles

## Image tags produced

| Tag | Example |
|-----|---------|
| `sha-<12-char>` | `sha-a1b2c3d4e5f6` |
| `branch-<sanitized>` | `branch-main` |
| `build-<run_number>` | `build-42` |
| env floating | `dev` or `prod` |

OCI labels include `org.opencontainers.image.revision`, `created`, `source`, plus Agrovesto custom labels for branch/author/run URL.

## Branch protection (recommended)

Require these status checks on `dev` and `main`:

- `CI gate`
- `Unit tests & coverage`
- `Checkov + Trivy (filesystem)`
- `Build, scan & smoke-test image`

## Rollback behaviour (prod)

1. Capture running Task Definition ARN **before** any change  
2. Render + register new revision with the pushed image  
3. `update-service` + `aws ecs wait services-stable`  
4. Poll `PROD_ALB_HEALTH_URL` until HTTP 200  
5. On **any** failure after `update-service`:  
   - `update-service --task-definition $PREVIOUS_ARN`  
   - wait stable again  
   - job exits **non-zero** (pipeline stays red even if rollback succeeded)

## Local validation

```bash
# Copy into place
mkdir -p .github/workflows
cp dotnet-api.yml .github/workflows/dotnet-api.yml

# Optional: actionlint
actionlint .github/workflows/dotnet-api.yml
```
