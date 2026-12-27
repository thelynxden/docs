import { Blocks, BookOpen, Library, Rocket, Shapes, Sprout } from "lucide-react";
import type { ReactNode } from "react";

/** The icon of each group in the menu. */
const ICONS: Record<string, ReactNode> = {
  "Start here": <Rocket />, "Basics": <Sprout />, "Types": <Shapes />, "Larger programs": <Blocks />, "Standard library": <Library />, "Reference": <BookOpen />,
};
export const GroupName = ({ name }: { name: string }) => <span className="inline-flex items-center gap-2">{ICONS[name]}{name}</span>;
