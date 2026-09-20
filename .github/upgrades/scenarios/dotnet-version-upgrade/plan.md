# .NET Version Upgrade Plan

## Overview

**Target**: net10.0
**Scope**: 4 projects (API, Core, Infrastructure, Test). Upgrade verification, package updates if needed, build fixes, and test validation.

## Tasks

### 01-verify-targets-and-packages: Verify project target frameworks and package compatibility

Confirm every project targets net10.0, validate NuGet package compatibility against the assessment, and list any packages that require updates or replacements.

**Done when**: All projects explicitly target net10.0 in their project files and any incompatible packages are documented with a recommended action.

---

### 02-update-packages: Apply safe NuGet package updates

Update packages that the assessment recommends or that have newer versions compatible with net10.0, prioritizing security fixes. Record exact versions changed.

**Done when**: All package updates are applied, package references compile, and no dependency conflicts remain.

---

### 03-build-and-fix: Build solution and fix compilation errors and warnings

Perform a full solution build, resolve any compilation errors and all warnings introduced by changes. Treat warnings as errors for modified projects.

**Done when**: Solution builds without errors and modified projects have zero warnings.

---

### 04-run-tests: Execute test suite and address failures

Run unit and integration tests, fix failing tests or update test expectations if changes are intentional. Ensure test runner and SDK versions are compatible with net10.0.

**Done when**: All tests pass locally.

---

### 05-finalize-and-document: Final verification and cleanup

Update scenario-instructions.md with decisions made, write tasks/*/progress-details.md for each task, and prepare execution-log entry. If commit strategy is After Each Task, ensure commits were created.

**Done when**: Execution log contains summaries for each task and scenario-instructions.md reflects any new preferences or decisions.
