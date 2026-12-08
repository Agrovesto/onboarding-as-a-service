namespace NomaOS.Operations;

/// <summary>
/// The deployment definitions the toolchain consumes at runtime, carried inside the compiled tool.
///
/// These four documents used to live in a deploy/ tree in the repository. They are here instead for
/// three reasons: they cannot drift from the code that reads them, they are covered by the same
/// review and the same test run as that code, and a release kit no longer has to copy a directory
/// whose contents nothing validates. <c>emit-deploy-tree</c> materializes them in the layout the kit
/// and docker compose expect, so the relative mount inside the edge Compose file still resolves.
///
/// Everything else that used to be under deploy/ — the monitoring stack, the example env file, the
/// service contract note — was operator-applied infrastructure that no command read, and it is not
/// reproduced here.
/// </summary>
internal static class DeployDefinitions
{
    /// <summary>Where each definition lands inside an emitted tree, relative to its root.</summary>
    internal static readonly (string Name, string Relative, string Contents)[] All =
    {
        ("SlotCompose", "compose/slot.yml", Terminated(SlotCompose)),
        ("EdgeCompose", "compose/edge.yml", Terminated(EdgeCompose)),
        ("NginxConfig", "nginx/nginx.conf", Terminated(NginxConfig)),
        ("TaskTemplate", "ecs/task.template.json", Terminated(TaskTemplate)),
    };

    /// <summary>
    /// A raw string literal does not carry the newline that precedes its closing delimiter, and
    /// every one of these is written to disk as a complete text file: Compose and nginx both end
    /// their input at a newline, and a file that does not is a diff waiting to happen. Applied here
    /// rather than at each literal so a fifth definition cannot forget it.
    /// </summary>
    private static string Terminated(string contents) =>
        contents.EndsWith("\n", StringComparison.Ordinal) ? contents : contents + "\n";

    /// <summary>
    /// One Compose project per slot. Every value arrives through the environment the release
    /// transaction already validated, so nothing here interpolates an untrusted string.
    /// </summary>
    internal const string SlotCompose =
        """
        # Each slot is a separate Compose project. Shared external edge network created by bootstrap.
        services:
          app:
            image: ${IMAGE:?immutable image required}
            platform: ${PLATFORM:?linux/amd64 or linux/arm64 required}
            env_file: ${APP_ENV_FILE:?external protected runtime env file required}
            environment:
              DEPLOYMENT_SLOT: ${SLOT:?slot required}
              ASPNETCORE_HTTP_PORTS: "8080"
            restart: unless-stopped
            init: true
            read_only: true
            tmpfs: ["/tmp:size=128m,uid=1654,gid=1654,mode=0700"]
            cap_drop: [ALL]
            security_opt: ["no-new-privileges:true"]
            mem_limit: 1g
            cpus: 1.0
            pids_limit: 256
            stop_grace_period: 60s
            ports: ["127.0.0.1:${SLOT_PORT:?}:8080"]
            networks:
              edge:
                aliases: ["onboarding-${ENVIRONMENT:?}-${SLOT:?}"]
              data: {}
            logging:
              driver: json-file
              options:
                max-size: 20m
                max-file: "5"
        networks:
          edge:
            external: true
            name: ${EDGE_NETWORK:?}
          data: {}
        """;


    /// <summary>
    /// The unprivileged nginx edge. It mounts the main config beside it and the route directory
    /// from the protected state directory, read-only.
    /// </summary>
    internal const string EdgeCompose =
        """
        services:
          edge:
            image: nginxinc/nginx-unprivileged:1.28.0-alpine
            restart: unless-stopped
            read_only: true
            tmpfs: ["/tmp:size=64m"]
            volumes:
              - ../nginx/nginx.conf:/etc/nginx/nginx.conf:ro
              - ${STATE_DIR:?}/routes:/etc/nginx/routes:ro
            # TLS is terminated at approved ALB/private ingress. Never publish this on 0.0.0.0.
            ports: ["127.0.0.1:${EDGE_PORT:-18080}:8080"]
            networks: [edge]
            cap_drop: [ALL]
            security_opt: ["no-new-privileges:true"]
            mem_limit: 128m
            cpus: 0.5
            logging:
              driver: json-file
              options: {max-size: 20m, max-file: "5"}
        networks:
          edge:
            external: true
            name: ${EDGE_NETWORK:?}
        """;


    /// <summary>
    /// The main nginx config. It includes the per-release route blocks the tool writes, and keeps
    /// access logging off because the application emits its own sanitized events.
    /// </summary>
    internal const string NginxConfig =
        """
        worker_processes auto;
        pid /tmp/nginx.pid;
        error_log /dev/stderr warn;
        events { worker_connections 1024; }
        http {
            access_log off; # Avoid default URL/query logging; app supplies sanitized JSON events.
            client_body_temp_path /tmp/client_temp;
            proxy_temp_path /tmp/proxy_temp;
            resolver 127.0.0.11 valid=5s ipv6=off;
            map $http_upgrade $connection_upgrade { default upgrade; '' close; }
            include /etc/nginx/routes/*.conf;
        }
        """;


    /// <summary>
    /// The ECS task definition template. REPLACE_ tokens are the only mutable parts, and
    /// render-task refuses to emit a document with any of them left unresolved.
    /// </summary>
    internal const string TaskTemplate =
        """
        {
          "family": "onboarding-api",
          "networkMode": "awsvpc",
          "requiresCompatibilities": ["FARGATE"],
          "cpu": "1024",
          "memory": "2048",
          "runtimePlatform": {"cpuArchitecture": "ARM64", "operatingSystemFamily": "LINUX"},
          "executionRoleArn": "REPLACE_EXECUTION_ROLE_ARN",
          "taskRoleArn": "REPLACE_TASK_ROLE_ARN",
          "containerDefinitions": [{
            "name": "app",
            "image": "REPLACE_ECR_REPOSITORY@sha256:REPLACE_APPROVED_DIGEST",
            "essential": true,
            "user": "1654:1654",
            "readonlyRootFilesystem": false,
            "portMappings": [{"containerPort": 8080, "protocol": "tcp"}],
            "stopTimeout": 60,
            "linuxParameters": {"initProcessEnabled": true},
            "environment": [
              {"name": "ASPNETCORE_ENVIRONMENT", "value": "Production"},
              {"name": "ASPNETCORE_HTTP_PORTS", "value": "8080"},
              {"name": "DEPLOYMENT_ENVIRONMENT", "value": "production"},
              {"name": "DEPLOYMENT_SLOT", "value": "ecs"},
              {"name": "OTEL_SERVICE_NAME", "value": "onboarding-api"},
              {"name": "OTEL_SERVICE_NAMESPACE", "value": "agrovesto.onboarding"},
              {"name": "WORKERS_ENABLED", "value": "false"},
              {"name": "VAULT_ADDR", "value": "REPLACE_PRIVATE_VAULT_URL"},
              {"name": "Vault__Path", "value": "kv/onboarding/production/appsetting"},
              {"name": "OTEL_EXPORTER_OTLP_ENDPOINT", "value": "REPLACE_TLS_COLLECTOR_URL"},
              {"name": "OTEL_EXPORTER_OTLP_PROTOCOL", "value": "grpc"},
              {"name": "OTEL_PROPAGATORS", "value": "tracecontext,baggage"},
              {"name": "TRUSTED_PROXIES", "value": "REPLACE_APPROVED_PROXY_IPS"}
            ],
            "secrets": [
              {"name": "VAULT_ROLE_ID", "valueFrom": "REPLACE_ROLE_ID_SECRET_ARN"},
              {"name": "VAULT_SECRET_ID", "valueFrom": "REPLACE_SECRET_ID_SECRET_ARN"},
              {"name": "OTEL_EXPORTER_OTLP_HEADERS", "valueFrom": "REPLACE_COLLECTOR_AUTH_SECRET_ARN"}
            ],
            "healthCheck": {"command": ["CMD-SHELL", "curl -fsS --max-time 5 http://127.0.0.1:${ASPNETCORE_HTTP_PORTS}/health/live >/dev/null || exit 1"], "interval": 30, "timeout": 6, "retries": 3, "startPeriod": 60},
            "logConfiguration": {"logDriver": "awslogs", "options": {"awslogs-region": "REPLACE_REGION", "awslogs-group": "/onboarding/production/api", "awslogs-stream-prefix": "app"}}
          }]
        }
        """;


    /// <summary>
    /// Writes the definitions out under <paramref name="root"/>, in the layout a release kit and
    /// docker compose expect: <c>compose/</c> beside <c>nginx/</c>, so the edge Compose file's
    /// relative <c>../nginx/nginx.conf</c> mount still resolves.
    ///
    /// Idempotent, and refuses to overwrite a tree that already holds different content — a
    /// hand-edited kit is an operator decision and silently replacing it would hide the fact that the
    /// host is no longer running the reviewed definition. Every conflict is found before anything is
    /// written, because the convention across this tool is that exit status 2 means nothing changed.
    /// </summary>
    internal static int EmitTree(Arguments arguments)
    {
        arguments.Reject("output", "force");
        var root = Path.GetFullPath(arguments.Required("output"));
        var force = arguments.Flag("force");

        var targets = new List<(string Relative, string Path, string Contents)>(All.Length);
        foreach (var (_, relative, contents) in All)
        {
            targets.Add((relative,
                Path.Combine(root, relative.Replace('/', Path.DirectorySeparatorChar)), contents));
        }

        if (!force)
        {
            var conflicts = targets
                .Where(target => File.Exists(target.Path) && File.ReadAllText(target.Path) != target.Contents)
                .Select(target => target.Relative)
                .OrderBy(relative => relative, StringComparer.Ordinal)
                .ToList();
            if (conflicts.Count > 0)
            {
                throw new RefusalException(
                    $"already present with different content: {string.Join(", ", conflicts)}");
            }
        }

        foreach (var target in targets)
        {
            AtomicFile.Write(target.Path, target.Contents);
        }

        Report.Line(new SortedDictionary<string, object?>(StringComparer.Ordinal)
        {
            ["files"] = targets.Select(target => target.Relative).ToList(),
            ["result"] = "emitted",
            ["root"] = root,
        });
        return ExitCodes.Ok;
    }
}
