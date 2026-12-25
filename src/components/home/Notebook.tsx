import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Paper } from "@/components/ui/paper";
import { Separator } from "@/components/ui/separator";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { focusAreas } from "@/data/focus";
import { InkProvider } from "@/lib/ink/react";

interface Project {
  title: string;
  description: string;
  href: string;
  category: string[];
}

interface Note {
  href: string;
  title: string;
  kind: string;
  date: string;
}

const github = "https://github.com/Llldmiao";
const filters = [
  { value: "all", label: "全部" },
  { value: "ai", label: "AI" },
  { value: "market", label: "市场" },
  { value: "utility", label: "效率" }
];
const tornEdge = { bottom: "torn" } as const;

function SectionHeading({ id, title }: { id: string; title: string }) {
  return (
    <div className="notebook-heading">
      <h2 id={id}><span className="notebook-mark">{title}</span></h2>
      <Separator className="notebook-heading-rule" />
    </div>
  );
}

function SelectedProjects({ projects }: { projects: Project[] }) {
  const [filter, setFilter] = useState("all");
  const shown = filter === "all" ? projects : projects.filter((project) => project.category.includes(filter));

  return (
    <section id="projects" className="notebook-section" aria-labelledby="projects-title">
      <SectionHeading id="projects-title" title="精选项目" />
      <ToggleGroup
        className="notebook-filters"
        type="single"
        variant="outline"
        spacing={2}
        value={filter}
        onValueChange={(value) => value && setFilter(value)}
        aria-label="项目筛选"
      >
        {filters.map(({ value, label }) => (
          <ToggleGroupItem key={value} value={value}>{label}</ToggleGroupItem>
        ))}
      </ToggleGroup>
      <ul className="notebook-projects" aria-label="公开项目和正在成形的工具">
        {shown.map(({ title, description, href, category }) => (
          <li key={href}>
            <a href={href}>
              <span className="notebook-project-category">{category.join(" / ")}</span>
              <strong>{title}</strong>
              <span className="notebook-project-description">{description}</span>
              <svg aria-hidden="true" viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="m6 3 5 5-5 5" />
              </svg>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function Notebook({ projects, notes }: { projects: Project[]; notes: Note[] }) {
  return (
    <InkProvider>
      <main id="main">
        <section id="top" className="notebook-hero" aria-labelledby="hero-title">
          <div>
            <p className="notebook-eyebrow"><span className="notebook-mark">Beijing based builder</span></p>
            <h1 id="hero-title">冷冷冷的<span className="notebook-mark">喵</span></h1>
            <p className="notebook-signature">Llldmiao</p>
            <p className="notebook-intro">
              我把碎片化的兴趣做成能反复使用的工具：<span className="notebook-phrase">AI agents</span>、<span className="notebook-phrase">A 股数据</span>、浏览器效率、<span className="notebook-phrase">个人知识系统</span>，以及一点点让日常工作更顺手的界面。
            </p>
            <div className="notebook-actions">
              <Button asChild size="lg"><a href="#projects">看项目</a></Button>
              <Button asChild size="lg" variant="outline"><a href={github}>GitHub</a></Button>
            </div>
          </div>

          <Paper className="notebook-map" stock="graph" edge={tornEdge} tilt={false} shadow="none">
            <div className="notebook-map-sheet">
              <div className="notebook-map-holes" aria-hidden="true" />
              <canvas id="hero-field" aria-hidden="true" />
              <p className="notebook-status"><span>Now</span> 把网站升级成内容系统</p>
            </div>
          </Paper>
        </section>

        <section id="work" className="notebook-section" aria-labelledby="work-title">
          <SectionHeading id="work-title" title="工作方向" />
          <div className="notebook-focus">
            {focusAreas.map(({ index, title, body }) => (
              <Paper key={index} as="article" className="notebook-tile" stock="card" edge={tornEdge} tilt={false} shadow="none">
                <Badge variant="secondary">{index}</Badge>
                <h3>{title}</h3>
                <p>{body}</p>
              </Paper>
            ))}
          </div>
        </section>

        <SelectedProjects projects={projects} />

        <section id="notes" className="notebook-section" aria-labelledby="notes-title">
          <SectionHeading id="notes-title" title="笔记" />
          <div className="notebook-notes">
            {notes.map(({ href, title, kind, date }) => (
              <Paper key={href} as="article" className="notebook-note" stock="slip" edge={{ left: "perf", bottom: "torn" }} tilt={false} shadow="none">
                <a href={href}>
                  <span className="notebook-note-meta">{kind} <time dateTime={date}>{date}</time></span>
                  <h3>{title}</h3>
                </a>
              </Paper>
            ))}
          </div>
        </section>

        <section id="contact" className="notebook-section" aria-labelledby="contact-title">
          <SectionHeading id="contact-title" title="关于" />
          <Paper className="notebook-about" stock="paper" edge={tornEdge} tilt={false} shadow="none">
            <div>
              <h3>我喜欢把不稳定的灵感，做成稳定可用的东西。</h3>
              <p>这里会逐步变成一个更完整的个人入口：项目、笔记、工具、实验，以及那些值得长期维护的小系统。</p>
            </div>
            <div className="notebook-actions">
              <Button asChild variant="outline"><a href={github}>GitHub</a></Button>
              <Button asChild variant="ghost"><a href="/notes/">全部笔记</a></Button>
            </div>
          </Paper>
        </section>
      </main>
    </InkProvider>
  );
}
