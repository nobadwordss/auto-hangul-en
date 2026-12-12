#!/usr/bin/env bash
# Sign inside an isolated Fedora container. Only the release subkey enters via stdin.
set -euo pipefail
umask 077
export LC_ALL=C
export GNUPGHOME=$(mktemp -d)
trap 'gpgconf --kill gpg-agent; rm -rf -- "$GNUPGHOME"' EXIT
key=$(dirname "$0")/auto-hangul-en.asc
primary=0422459ED2A8351C2D38095DAABED867AAF22000
subkey=5642BD8E2C007F5DA3CE9FA8B80662FE5DB7C549
fingerprints() {
    gpg --batch --with-colons "$@" | awk -F: '$1=="fpr" {print $10}'
}
[[ $(fingerprints --show-keys "$key") == "$primary"$'\n'"$subkey" ]]
gpg --batch --import
[[ $(fingerprints --list-secret-keys) == "$primary"$'\n'"$subkey" ]]
# Refuse a usable primary private key, missing subkey, or unexpected key material.
gpg --batch --with-colons --list-secret-keys | awk -F: '
    $1=="sec" && $15=="#" {stub++}
    $1=="ssb" && $15=="+" {signer++}
    END {exit !(stub==1 && signer==1)}'

rpmdb="$GNUPGHOME/rpmdb"
mkdir "$rpmdb"
rpmkeys --dbpath "$rpmdb" --import "$key"
install -m644 "$key" dist/auto-hangul-en.asc
cd dist
sha256sum --check SHA256SUMS
rpmsign --define "_openpgp_sign gpg" --key-id "$subkey!" --addsign ./*.rpm
rpmkeys --dbpath "$rpmdb" --define '_pkgverify_level all' --checksig --verbose ./*.rpm
# Embedded RPM signatures change file hashes. DEBs stay byte-for-byte identical.
sha256sum *.rpm *.deb > SHA256SUMS
for file in *.deb SHA256SUMS; do
    gpg --batch --pinentry-mode error --armor --local-user "$subkey!" --detach-sign "$file"
    gpg --batch --verify "$file.asc" "$file"
done
chmod 644 *.rpm *.asc SHA256SUMS
