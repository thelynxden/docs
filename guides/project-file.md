# The project file

Every project has a `project.lynxb`. It says what the project is called, which packages it uses, and how it is built. `den new` makes the smallest one:

```lynxb
project {
    name = "hello"
    version = "0.1.0"
}
```

Everything else has a default, so you add only what you need. This page shows the common parts; [Build configuration](/build-configuration#project-lynxb) has every rule and setting.

> `project.lynxb` came with Lynx 0.1.4. An older project has a `lynx.yaml` instead: [see below](#coming-from-lynx-yaml).

## Settings

A setting is `name = value` on a line of its own. Blocks group settings, and dots do the same:

```lynxb
compiler {
    optimization = release
}

output.name = "hello-app"
```

Text needs quotes. Choices such as `release` do not. A typing error is reported with its line and column, and with what you probably meant:

```text
project.lynxb:6:1: unknown setting `output.nam`; did you mean `output.name`?
```

## Packages

```lynxb
dependencies {
    text = "0.1.0"
    colors = path("../colors")
    charts = git("https://github.com/example/charts", tag = "v0.9.2")
}
```

A package comes from the [registry](https://den.lynxlang.dev/packages), from a folder, or from git. You don't have to edit this by hand: `den add text` adds the newest version, and leaves your comments and layout alone.

## Names, profiles, and conditions

`let` names a value, `${...}` puts one into text, and `env` reads an environment variable:

```lynxb
let channel = env("CHANNEL") ?? "dev"

output.name = "hello-${channel}"
```

A profile has settings for some builds only, here for `den build --profile release`:

```lynxb
profile release {
    compiler.optimization = release
}
```

`when` has settings for one system:

```lynxb
when os == "windows" {
    output.name = "Hello"
}
```

Several projects can share a file with `include "../shared.lynxb"`.

## Tasks

A task runs Lynx code. This one writes a module before every build:

```lynxb
import * as Files from "lynx:filesystem";

project {
    name = "hello"
    version = "0.1.0"
}

let greeting = "Hello from a task!"

task writeGreeting {
    description = "Writes src/greeting.lynx"
    before = build
    outputs = ["src/greeting.lynx"]

    run {
        // From here to the closing brace it is ordinary Lynx.
        Files.write("src/greeting.lynx", "export final string GREETING = \"" + greeting + "\";\n");
    }
}
```

The program imports what the task wrote:

```lynx
import { GREETING } from "./greeting.lynx";

void main()
{
    println(GREETING);
}
```

```sh
den run
```

```text
Compiling the tasks of project.lynxb
note: The tasks of project.lynxb are programs; they can do anything you can, so build only projects you trust
Running task writeGreeting
Compiling hello 0.1.0 (debug)
Finished build/hello.exe
Hello from a task!
```

- **`before = build`** runs the task in every build. Without it, `den task writeGreeting` runs it.
- **`inputs` and `outputs`** are files. Den skips the task while its inputs are the same and its outputs exist.
- **`after = [other]`** puts tasks in order. `after = [build]` runs one when the program is ready.
- **`den tasks`** lists them all.

The tasks of a package you depend on never run on your computer.

## In your editor

The [VS Code extension](https://marketplace.visualstudio.com/items?itemName=thelynxden.lynxlang) shows errors while you type, suggests settings and package versions, and has a button above each task that runs it. `den fmt` formats the file, along with your source code.

## Coming from lynx.yaml

Den still builds projects with a `lynx.yaml` or a `lynx.build.lynx`, but a later version will not. One command makes the new file:

```sh
den migrate
```

It keeps the settings and the comments of `lynx.yaml`, and removes the old file. For a `lynx.build.lynx` it writes the settings and a `task` for each task; you move the code into the `run` blocks yourself, from `lynx.build.lynx.old`.
