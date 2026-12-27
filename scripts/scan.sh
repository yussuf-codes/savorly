#!/usr/bin/env bash
set -euo pipefail

scanner=aquasec/trivy:0.69.3@sha256:bcc376de8d77cfe086a917230e818dc9f8528e3c852f7b1aff648949b6258d1c
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
scan_image() {
    docker run --rm -v "$work:/scan:ro" -v "${TRIVY_CACHE_VOLUME:-trivy-cache}":/root/.cache/trivy \
        "$scanner" image --input /scan/image.tar --scanners vuln --no-progress \
        --db-repository ghcr.io/aquasecurity/trivy-db:2 --java-db-repository ghcr.io/aquasecurity/trivy-java-db:1 \
        "$@"
}

status=0
for image in frontend:local backend:local savorly-db:local; do
    echo "Scanning $image"
    docker save -o "$work/image.tar" "$image"
    scan_image --severity HIGH,CRITICAL --format json > "$work/report.json"
    jq -r '.Results[] | .Target as $target | .Vulnerabilities[]? |
        [$target, .Severity, .VulnerabilityID, .PkgName, .InstalledVersion, .FixedVersion] | @tsv' "$work/report.json"
    if jq -e 'any(.Results[].Vulnerabilities[]?; .Severity == "CRITICAL")' "$work/report.json" >/dev/null; then
        # Keep all findings in the report, but only block on actionable ones.
        scan_image --severity CRITICAL --ignore-unfixed --exit-code 1 || status=1
    fi
done
exit "$status"
