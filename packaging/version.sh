# Shared by the workflow, package builders and release notes. Git tags use a
# hyphen, while RPM and dpkg sort a tilde before the corresponding final version.
release_version() {
    local number='(0|[1-9][0-9]*)'
    local pattern="^$number[.]$number[.]$number(-(beta|rc)[.]$number)?$"
    if ! [[ $1 =~ $pattern ]]; then
        echo "Expected X.Y.Z, X.Y.Z-beta.N or X.Y.Z-rc.N" >&2
        return 1
    fi
    version=$1
    package_version=${version/-/\~}
    case "$version" in
        *-beta.*) channel=beta ;;
        *-rc.*)   channel=rc ;;
        *)        channel=stable ;;
    esac
    if [[ $channel == stable ]]; then
        release_flags=(--latest)
    else
        release_flags=(--prerelease --latest=false)
    fi
}
