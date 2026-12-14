# .NET Test Suite & Coverage Gate

## Stack

| Tool | Role |
|------|------|
| **xUnit** | Test framework |
| **Moq** | Mocks (HTTP handlers, `HealthCheckService`, `IHttpClientFactory`) |
| **FluentAssertions** | Assertions |
| **Coverlet** (msbuild + collector) | Line/branch coverage + **95% hard gate** |
| **Microsoft.AspNetCore.Mvc.Testing** / TestServer | Integration tests without full `Program.cs` |

## Layout

```
Test/
├── Test.csproj                    # Coverlet Threshold=95
├── coverlet.runsettings           # DataCollector settings for CI
├── run-tests-with-coverage.sh     # Local + CI entrypoint (exit 1 on fail)
├── Helpers/
│   └── FinancingConfigFactory.cs
├── Unit/
│   ├── Core/
│   │   ├── ApiResponseTests.cs
│   │   └── BaseExceptionTests.cs
│   ├── Infrastructure/
│   │   ├── ConfigurationValidatorTests.cs   # financing critical path
│   │   └── UtilitiesTests.cs                # pin hash, status map, mask
│   └── API/
│       ├── Controllers/
│       │   ├── DebugControllerTests.cs
│       │   └── HealthControllerTests.cs
│       ├── HealthChecks/
│       │   ├── SelfLivenessHealthCheckTests.cs
│       │   ├── RedisHealthCheckTests.cs
│       │   ├── VaultHealthCheckTests.cs
│       │   └── HealthCheckJsonResponseWriterTests.cs
│       └── Observability/
│           └── AppMetricsTests.cs
└── Integration/
    └── HealthEndpointsIntegrationTests.cs   # /health/live|ready|/status
```

## Coverage gate (95%)

Enforced two ways (both exit non-zero below threshold):

### 1. MSBuild properties (`Test.csproj`)

```xml
<Threshold>95</Threshold>
<ThresholdType>line,branch</ThresholdType>
<ThresholdStat>total</ThresholdStat>
```

### 2. DataCollector (`coverlet.runsettings`)

```xml
<Threshold>95</Threshold>
<ThresholdType>line,branch</ThresholdType>
```

### Scope

The gate applies to **owned modules under active test** (expand `Include` as suites grow):

- Health checks + JSON writers + AppMetrics  
- `DebugController`  
- `ConfigurationValidator` (financing / disbursement rules)  
- Crypto helpers used by wallet PIN paths (`HashingHelper`, `EncryptionUtil`)  
- `ProviderMapStatus` (payment state machine)  
- `ApiResponse<>`, `BaseException`  

Legacy commented suites under `Test/*.cs` are left in place for gradual reactivation; they are **not** compiled.

## Run locally

```bash
chmod +x Test/run-tests-with-coverage.sh
./Test/run-tests-with-coverage.sh

# or:
dotnet test Test/Test.csproj -c Release \
  /p:CollectCoverage=true \
  /p:Threshold=95 \
  /p:ThresholdType=line,branch
```

Artifacts:

```
Test/TestResults/
  coverage/coverage.cobertura.xml
  coverage/coverage.json
  coverage/coverage.info          # LCOV
  coverage-summary.md
  test-results.trx
```

## CI (`dotnet-api.yml` job)

```yaml
- name: Test with coverage gate
  run: |
    chmod +x Test/run-tests-with-coverage.sh
    ./Test/run-tests-with-coverage.sh

- uses: actions/upload-artifact@v4
  with:
    name: coverage-cobertura
    path: |
      Test/TestResults/**/coverage*.xml
      Test/TestResults/coverage-summary.md
```

## Zero-flakiness rules

| Dependency | Strategy in tests |
|------------|-------------------|
| SQL Server | Not touched — readiness faked via `AddCheck("sqlserver", …)` |
| Redis | Unreachable `127.0.0.1:1` **or** missing config (no real Redis) |
| Vault | `HttpMessageHandler` mock via Moq.Protected |
| External HTTP | Never called from unit/integration suites |
| Full `Program.cs` | Avoided — lightweight `WebApplication` + `UseTestServer` |

## Health endpoint matrix covered

| Scenario | `/health/live` | `/health/ready` | `/status` |
|----------|----------------|-----------------|-----------|
| All deps healthy | 200 | 200 | 200 (`Healthy`) |
| Deps unhealthy | **200** (no restart loop) | **503** | 200 (`Unhealthy`) |
| Degraded only | 200 | **200** (`ready=true`) | 200 (`Degraded`) |
