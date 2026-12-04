# Pardonomics task runner. `just` lists recipes; `just check` is the pre-merge gate.
set shell := ["bash", "-euo", "pipefail", "-c"]

default:
    @just --list

# Install every toolchain's dependencies
setup:
    uv sync
    cd api && uv sync
    cd web && pnpm install --frozen-lockfile

# Lint, type-check, test and build everything (CI runs the same steps)
check: check-pipeline check-api check-web

# Data pipeline: ruff, mypy --strict, pytest
check-pipeline:
    uv run ruff check src tests
    uv run ruff format --check src tests
    uv run mypy
    uv run pytest -q

# FastAPI Worker: ruff, mypy --strict, pytest against the committed data
check-api:
    cd api && uv run ruff check src tests && uv run ruff format --check src tests && uv run mypy && uv run pytest -q

# Next.js site: tsc, vitest (incl. data contract), static export
check-web:
    cd web && pnpm typecheck && pnpm test && pnpm build

# Refresh market data and recompute every indicator
data resamples="10000":
    uv run pardonomics build --resamples {{resamples}}

# Add this season's turkey, ceremony and AFBF data from official sources (what CI runs daily)
update:
    uv run pardonomics update

# Rebuild last season from official sources and compare with the record (CI runs it Nov 1)
rehearse:
    uv run pardonomics rehearse

# Run the production Worker (API + static site) locally on :8787
dev:
    cd web && pnpm build
    cd api && uv run pywrangler dev --port 8787

# Deploy to Cloudflare Workers (needs wrangler login or CLOUDFLARE_API_TOKEN)
deploy:
    cd web && pnpm build
    cd api && uv run pywrangler deploy
