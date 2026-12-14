# NomaOS.Onboarding
## Operational layer (implementation in progress)

- [Operations runbook](docs/operations.md)
- [Parity matrix, executed validation and release blockers](docs/operational-parity.md)

Local deterministic validation: `dotnet run --project Tools/Operations/Operations.csproj --configuration Release -- validate-syntax`.
Production deployment is not approved until the blockers in the parity report are resolved.
