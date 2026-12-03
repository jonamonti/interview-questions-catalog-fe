import {
  siDocker,
  siEslint,
  siJavascript,
  siJsonwebtokens,
  siMongodb,
  siNodedotjs,
  siNpm,
  siPostgresql,
  siPrisma,
  siReact,
} from "simple-icons";
import type { Tag } from "../../api/types";
import { lineIcons } from "../../assets/icons/line-icons";

export type TopicIconDefinition = {
  label: string;
  path: string;
  kind: "brand" | "line";
  size: number;
};

// Brand logos come from Simple Icons (CC0) and are drawn filled; the others are
// line icons drawn with a round stroke.
const brand = (
  icon: { title: string; path: string },
  size = 28,
): TopicIconDefinition => ({
  label: icon.title,
  path: icon.path,
  kind: "brand",
  size,
});

const line = (icon: { label: string; path: string }): TopicIconDefinition => ({
  label: icon.label,
  path: icon.path,
  kind: "line",
  size: 26,
});

// The order is the priority: a question shows the first icon here that any of
// its tags matches. So the most specific topics come first (Docker, npm, JWT...),
// then concepts such as design and architecture, then the languages and
// runtimes (JavaScript before Node.js), and the general topics last. Several
// slugs can share one icon.
const iconsByPriority: [slugs: string[], icon: TopicIconDefinition][] = [
  [["docker", "dockerfile"], brand(siDocker)],
  [["mongodb"], brand(siMongodb)],
  [["jwt"], brand(siJsonwebtokens)],
  [["npm"], brand(siNpm)],
  [["linter"], brand(siEslint)],
  [["solid", "oop", "design-pattern"], line(lineIcons.design)],
  [["architecture", "system-design"], line(lineIcons.architecture)],
  [["prisma"], brand(siPrisma, 28)],
  [["react"], brand(siReact, 30)],
  [["sql"], brand(siPostgresql)],
  [["javascript"], brand(siJavascript)],
  [["node"], brand(siNodedotjs)],
  [["security"], line(lineIcons.security)],
  [["api"], line(lineIcons.api)],
  [["networking"], line(lineIcons.networking)],
];

const fallbackIcon = line(lineIcons.topic);

export const getTopicIcon = (tags: Tag[]): TopicIconDefinition => {
  const slugs = new Set(tags.map((tag) => tag.slug));
  for (const [iconSlugs, icon] of iconsByPriority) {
    if (iconSlugs.some((slug) => slugs.has(slug))) return icon;
  }
  return fallbackIcon;
};
