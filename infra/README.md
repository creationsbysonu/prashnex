# Infrastructure Notes

This directory is reserved for infrastructure-as-code and deployment manifests. The v1 foundation
uses Docker images built from the repository root:

```bash
docker build -f apps/api/Dockerfile -t prashnex-api .
docker build -f apps/web/Dockerfile --build-arg API_INTERNAL_URL=https://api.prashnex.app -t prashnex-web .
docker build -f apps/admin/Dockerfile --build-arg NEXT_PUBLIC_API_URL=https://api.prashnex.app/api/v1 -t prashnex-admin .
```

## Target layout

| Component | Service | Notes |
|---|---|---|
| CDN/WAF | CloudFront or Cloudflare | Cache public catalog; never cache `/api/v1/attempts/*` |
| Web | ECS Fargate / Cloud Run | 2+ tasks, health-checked |
| Admin | ECS Fargate / Cloud Run | Restrict access by IP/VPN; separate origin |
| API | ECS Fargate / Cloud Run | 2+ tasks behind ALB, autoscaling on CPU + request count |
| Workers | Same image as API, different command | BullMQ queues |
| Database | RDS PostgreSQL 16 Multi-AZ | PITR, automated backups, private subnet |
| Cache/queue | ElastiCache Redis 7 | TLS + AUTH, private subnet |
| Storage | S3 | Private bucket, versioning, signed URLs |
| Secrets | AWS Secrets Manager / SSM | Injected at runtime, never baked into images |
| Observability | CloudWatch + Sentry | JSON logs, metrics, alerts per `docs/08-operations.md` |

## Environments

Separate stacks for staging and production (VPC, database, Redis, buckets, OAuth clients, secrets).
Production deploys require a manual approval gate and a green staging smoke test. Migrations run as
a one-off task before API rollout with `prisma migrate deploy`.

## Important build-time values

- Web rewrites bake `API_INTERNAL_URL` at build time. Use an internal service URL in staging/prod.
- Admin bakes `NEXT_PUBLIC_API_URL` at build time. Use the public HTTPS API origin.
- Do not bake secrets into any image. Only non-secret configuration belongs in build args.

## IaC status

Terraform (or CDK) is **not yet implemented**. The delivery plan budgets Month 1 and Month 5 for
environments and hardening; this README documents the intended topology so the IaC can be written
without architectural churn. Until then, staging/production are not provisioned and the launch
checklist gates remain open.
