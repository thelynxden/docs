# Install Lynx

There is no installer yet: Lynx is in early development, and the first release isn't out. For now you build it from source, which takes a few minutes.

## What you need

- Git
- [Rust](https://rustup.rs), the stable version
- A C compiler: Clang, GCC, or MSVC (Build Tools for Visual Studio, with the C++ workload)
- [Go](https://go.dev/dl/), if you also want Den, the package manager

## Build the compiler

```sh
git clone --recursive https://github.com/thelynxden/lynx
cd lynx
cargo build -p lynxc --no-default-features
```

This builds `lynxc` with its C backend, which needs nothing else. The LLVM backend, used for release builds, needs LLVM as well: [Code and tooling](https://github.com/thelynxden/lynx/blob/main/docs/CODE.md) explains how to set it up.

Leave the folder where it is after you build. `lynxc` remembers where it found the standard library.

## Check that it works

```sh
cargo run -p lynxc --no-default-features -- run docs/examples/01-hello-world.lynx
```

It prints:

```text
Hello, Lynx!
```

## Build Den

```sh
cd den
go build ./cmd/den
```

Den runs `lynxc`, so put both on your `PATH`. `lynxc` is in `target/debug`.
