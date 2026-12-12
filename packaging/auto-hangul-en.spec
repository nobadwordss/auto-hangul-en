Name:           auto-hangul-en
Version:        1.0.2
Release:        1%{?dist}
Summary:        Automatic Hangul and English input method
# Code: MIT. Generated word tables in dubeolsik.js: CC-BY-SA-4.0 (see README.md).
License:        MIT AND CC-BY-SA-4.0
URL:            https://github.com/nobadwordss/auto-hangul-en
Source0:        %{url}/archive/v%{version}/%{name}-%{version}.tar.gz

Source1:        kime-3.2.0.tar.gz
BuildRequires:  cargo
BuildRequires:  rust
BuildRequires:  gtk3-devel
BuildRequires:  gtk4-devel
BuildRequires:  qt6-qtbase-private-devel
BuildRequires:  qt6-qtbase-devel
BuildRequires:  gcc
BuildRequires:  gcc-c++
BuildRequires:  make
BuildRequires:  pkgconfig(glib-2.0)
BuildRequires:  pkgconfig(ibus-1.0)
BuildRequires:  pkgconfig(Fcitx5Core)
BuildRequires:  quickjs-ng-devel

%description
Types Dubeolsik Hangul and QWERTY English without switching: each word is
shown in the language its keys most likely mean. F2 switches the current word.

%package -n ibus-%{name}
Summary:        Automatic Hangul and English input for IBus (GNOME)
Requires:       ibus

%description -n ibus-%{name}
IBus engine for GNOME. Add "한영 자동 입력기" under Settings, Keyboard,
Input Sources, Korean.

%package -n fcitx5-%{name}
Summary:        Automatic Hangul and English input for Fcitx 5 (KDE Plasma)
Requires:       fcitx5

%description -n fcitx5-%{name}
Fcitx 5 input method for KDE Plasma. Add "한영 자동 입력기" in the Fcitx
configuration.

%package -n kime-%{name}
Summary:        Per-application Kime input modules for GTK 3, GTK 4 and Qt 6
License:        GPL-3.0-or-later AND CC-BY-SA-4.0 AND MIT
Requires:       zenity >= 4

%description -n kime-%{name}
Start kime-auto-hangul-en to test input, or pass gtk3, gtk4 or qt6 and
an application. Installed Kime modules and login settings are unchanged.

%prep
%autosetup -a 1

%build
%set_build_flags
%make_build build/libautohangul.so
mkdir kime-engine
(cd kime-3.2.0 && bash ../packaging/kime/engine.sh ../kime-engine)

%install
%set_build_flags
%make_install INSTALL_STRIP= install-light
%make_install INSTALL_STRIP= install-fcitx5 FCITX5_LIBDIR=%{_libdir}/fcitx5

bash packaging/kime/install.sh "%{buildroot}" kime-3.2.0 kime-engine

%files -n kime-%{name}
%{_bindir}/kime-%{name}
%{_libexecdir}/kime-%{name}
%{_datadir}/applications/kime-%{name}.desktop
%{_docdir}/kime-%{name}
%license kime-3.2.0/LICENSE kime-3.2.0/NOTICE.md kime-3.2.0/THIRD-PARTY

%files -n ibus-%{name}
%license LICENSE
%doc README.md
%{_libexecdir}/%{name}
%{_datadir}/ibus/component/%{name}.xml

%files -n fcitx5-%{name}
%license LICENSE
%doc README.md
%{_libdir}/fcitx5/libautohangul.so
%{_datadir}/fcitx5/addon/autohangul.conf
%{_datadir}/fcitx5/inputmethod/%{name}.conf

%changelog
* Sat Dec 12 2026 nobadwordss - 1.0.2-1
- Package isolated Kime modules for GTK 3, GTK 4 and Qt 6

* Sat Dec 12 2026 nobadwordss - 1.0.1-1
- Clear Fcitx 5 preedit and correction history before sensitive input
- Improve mixed words and chat jamo, add Shift+F2 for alternate boundaries

* Sat Dec 12 2026 nobadwordss - 1.0.0-1
- First stable release for IBus and Fcitx 5

* Sat Dec 12 2026 nobadwordss - 0.1.2-1
- Sign release packages and checksum manifests with OpenPGP

* Sat Dec 12 2026 nobadwordss - 0.1.1-1
- Build RPM and DEB releases together

* Fri Dec 11 2026 nobadwordss - 0.1.0-1
- First package
