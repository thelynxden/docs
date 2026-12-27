# Install Lynx

One download has everything: the compiler `lynxc`, the package manager Den, the standard library, and the language server for editors.

## Get the installer

[lynxlang.dev/download](https://lynxlang.dev/download) picks the right file for your computer. All files are on the [releases page](https://github.com/thelynxden/lynx/releases/latest).

| System | File | How to install |
|---|---|---|
| Windows 10 or 11, x64 or ARM64 | `.exe` | Run it |
| macOS, Apple silicon or Intel | `.pkg` | Open it |
| Debian, Ubuntu | `.deb` | `sudo apt install ./lynx*.deb` |
| Fedora | `.rpm` | `sudo dnf install ./lynx*.rpm` |
| Other Linux, glibc 2.35 or newer | `.tar.gz` | Unpack it and run `./install.sh` |

The files are not signed yet, so Windows and macOS warn you before they run them. Every release has a `SHA256SUMS` file to [check your download](https://lynxlang.dev/download) against.

## Get a C compiler

Lynx uses one to link your programs:

- **Windows:** Build Tools for Visual Studio, with the "Desktop development with C++" workload
- **macOS:** Xcode Command Line Tools, from `xcode-select --install`
- **Linux:** GCC or Clang. The `.deb` and `.rpm` packages install one if it is missing.

## Check that it works

Open a new terminal, so that it finds the new programs:

```sh
lynxc --version
den --version
```

Then make [your first project](/first-project).

## Update Lynx

`lynxup` comes with Lynx 0.1.2 and newer:

```sh
lynxup update
```

It installs the newest version the same way as the one you have, and checks the download first. `lynxup check` only says whether there is a newer version, and `lynxup update 0.1.2` installs exactly that one. If you installed Lynx with Homebrew or Scoop, `lynxup` tells you their command instead.

Versions 0.1.0 and 0.1.1 do not have it: install the [newest version](https://lynxlang.dev/download) over them once.

## Set up your editor

For Visual Studio Code, install [Lynxlang Den Tools](https://marketplace.visualstudio.com/items?itemName=thelynxden.lynxlang). It shows errors as you type, completes names, formats files, and runs and debugs programs.

```sh
code --install-extension thelynxden.lynxlang
```

Restart VS Code after you install Lynx, so that the extension finds it.

## Build it from source

You need Git, [Rust](https://rustup.rs), [Go](https://go.dev/dl/) and a C compiler.

```sh
git clone --recursive https://github.com/thelynxden/lynx
cd lynx
cargo build -p lynxc --no-default-features
cd den
go build ./cmd/den
```

This builds `lynxc` with its C backend. The LLVM backend, used for release builds, needs LLVM as well: [Code and tooling](https://github.com/thelynxden/lynx/blob/main/docs/CODE.md) explains how to set it up.

`lynxc` is in `target/debug`, and Den needs it on your `PATH`. Leave the folder where it is after you build: `lynxc` remembers where it found the standard library.
