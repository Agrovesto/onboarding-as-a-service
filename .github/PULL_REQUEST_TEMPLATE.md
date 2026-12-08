## Change and operational impact
- [ ] Business APIs, auth, migrations and worker behavior reviewed by application owner
- [ ] Health/telemetry coverage >=95% lines AND branches; actual startup/container tests pass
- [ ] Secrets, dependency, IaC, SAST and image gates pass (no unapproved exceptions)
- [ ] Configuration/env delivery and log redaction tested
- [ ] Candidate failure, post-switch failure and rollback evidence attached
- [ ] Pipeline touched? `dev.yml` gates `dev`, `staging.yml` releases to EC2 over SSM,
      `prod.yml` builds/pushes and releases to ECS; `Test/Unit/Operations/WorkflowTests.cs`
      must stay green and no step may soft-fail
- [ ] Worker coexistence and expand/contract plan approved
- [ ] `docs/operational-parity.md` updated with verified vs blocked evidence

## Release / rollback
Artifact digest, revision, pipeline run, approvers, rollback target and external verification.
For staging: the kit SHA-256, the instance id and the host's `verified` report. For production:
the task-definition revision deployed, the revision captured before it, and the readiness/commit
assertion from `deploy/scripts/ecs-verify.sh`:
