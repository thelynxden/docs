# Your first project

Den creates a project, builds it, runs it and tests it. You need `lynxc` and `den` on your `PATH` first: see [Install Lynx](/install).

## Create it

```sh
den new hello
cd hello
```

You get two files: `project.lynxb`, which [describes the project](/project-file), and `src/main.lynx`, where the program starts.

```lynx
void main()
{
    println("Hello from hello!");
}
```

## Run it

```sh
den run
```

```text
Compiling hello 0.1.0 (debug)
Finished build/hello.exe
Hello from hello!
```

That is a native program. On macOS and Linux it is called `build/hello`.

## Test it

Replace `src/main.lynx` with a function and a test for it:

```lynx
import { Test, assertEquals } from "lynx:testing";

string greet(string name)
{
    return "Hello, " + name + "!";
}

@Test
void greetsByName()
{
    assertEquals("Hello, Ada!", greet("Ada"));
}

void main()
{
    println(greet("Lynx"));
}
```

```sh
den test
```

```text
Running 1 test of hello
PASS greetsByName
1 tests, 1 passed, 0 failed
```

## Where to go next

- [The project file](/project-file) shows how to add packages, settings, and tasks.
- [Null safety](/null-safety) is the part of Lynx that differs most from Java.
- [Den commands](/den) lists everything Den can do.
- [Error codes](/errors) explains every compiler error, with a fix.
