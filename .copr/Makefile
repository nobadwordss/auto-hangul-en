# COPR "SCM" source with the "make srpm" method builds the source package
# from the checked-out commit.
spec := packaging/auto-hangul-en.spec
outdir ?= .

srpm:
	dnf -y install git rpm-build
	git config --global --add safe.directory '*'
	version=$$(rpmspec -q --srpm --qf '%{version}' $(spec)); \
	git archive --prefix=auto-hangul-en-$$version/ -o auto-hangul-en-$$version.tar.gz HEAD && \
	rpmbuild -bs --define "_sourcedir $$PWD" --define "_srcrpmdir $(outdir)" $(spec)
