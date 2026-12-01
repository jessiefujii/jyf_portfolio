import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Story } from "@/components/story";
import {
  categories,
  getAdjacentProjects,
  getProject,
  projects,
  type Project,
} from "@/content/projects";

// Prerender one page per entry in content/projects.ts at build time.
export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/projects/[slug]">): Promise<Metadata> {
  const project = getProject((await params).slug);
  return project
    ? { title: project.title, description: project.summary }
    : {};
}

// Reading `params` waits on the URL, so it sits inside <Suspense>: the
// shared shell (back link, page frame) shows at once on navigation, and
// <Link prefetch> fills in each case study ahead of the click.
export default function CaseStudyPage({ params }: PageProps<"/projects/[slug]">) {
  return (
    <Suspense fallback={<CaseStudyFallback />}>
      <CaseStudy params={params} />
    </Suspense>
  );
}

function CaseStudyFallback() {
  return (
    <div className="mx-auto max-w-3xl">
      <BackLink />
      <div className="mt-4 h-10 w-2/3 animate-pulse rounded bg-foreground/5" />
      <div className="relative mt-8 aspect-[16/9] animate-pulse rounded-lg bg-foreground/5" />
    </div>
  );
}

function BackLink() {
  return (
    <Link
      href="/projects"
      className="text-sm text-foreground/60 hover:text-foreground"
    >
      ← All projects
    </Link>
  );
}

async function CaseStudy({
  params,
}: {
  params: PageProps<"/projects/[slug]">["params"];
}) {
  const { slug } = await params;
  const project = getProject(slug);
  // With cacheComponents on, `dynamicParams = false` isn't allowed,
  // so unknown slugs are turned into a 404 here.
  if (!project) notFound();

  const { links, story } = project;

  return (
    <article className={`mx-auto ${story ? "max-w-5xl" : "max-w-3xl"}`}>
      <BackLink />

      <header className="mt-4 max-w-3xl">
        <p className="text-sm text-foreground/65">
          {categories.find((c) => c.id === project.category)?.label}
          {project.year && ` · ${project.year}`}
        </p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">
          {project.title}
        </h1>
        <p className="mt-3 text-lg text-foreground/70">{project.summary}</p>

        {(links.repo || links.pdf || links.more?.length) && (
          <div className="mt-5 flex flex-wrap gap-3">
            {links.repo && (
              <a
                href={links.repo}
                className="rounded-md bg-foreground px-4 py-2 text-sm font-medium text-background hover:opacity-90"
              >
                View repo
              </a>
            )}
            {links.pdf && (
              <a
                href={links.pdf}
                className="rounded-md border border-foreground/20 px-4 py-2 text-sm font-medium hover:border-foreground/40"
              >
                {links.pdfLabel ??
                  (story ? "Original portfolio layout (PDF)" : "Read the PDF")}
              </a>
            )}
            {links.more?.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="rounded-md border border-foreground/20 px-4 py-2 text-sm font-medium hover:border-foreground/40"
              >
                {link.label}
              </a>
            ))}
          </div>
        )}
      </header>

      <div className="relative mt-8 aspect-[16/9] overflow-hidden rounded-lg bg-foreground/5">
        <Image
          src={project.cover.src}
          alt={project.cover.alt}
          fill
          priority
          sizes={story ? "(max-width: 1024px) 100vw, 976px" : "(max-width: 768px) 100vw, 768px"}
          className="object-cover"
        />
      </div>

      {story ? (
        <>
          <AtAGlance
            credits={project.credits}
            question={project.question}
            result={project.result}
            tools={project.tools}
          />
          <div className="mt-12 max-w-3xl">
            <Section title="What I did">
              <BulletList items={project.whatIDid} />
            </Section>
          </div>
          <div className="mt-16">
            <Story blocks={story} />
          </div>
        </>
      ) : (
      <div className="mt-12 space-y-12">
        {project.credits && <Credits credits={project.credits} />}

        <Section title="The question">
          <p className="text-lg">{project.question}</p>
        </Section>

        <Section title="What I did">
          <BulletList items={project.whatIDid} />
        </Section>

        <Section title="The result">
          <BulletList items={project.result} />
        </Section>

        {project.tools.length > 0 && (
          <Section title="Tools">
            <ul className="flex flex-wrap gap-2">
              {project.tools.map((tool) => (
                <li
                  key={tool}
                  className="rounded bg-foreground/5 px-2.5 py-1 font-mono text-sm"
                >
                  {tool}
                </li>
              ))}
            </ul>
          </Section>
        )}

        {project.gallery.length > 0 && (
          <Section title="Gallery">
            <div className="grid gap-6 sm:grid-cols-2">
              {project.gallery.map((img) => (
                <figure key={img.src}>
                  <a
                    href={img.src}
                    className="relative block aspect-[4/3] overflow-hidden rounded-lg border border-foreground/10 bg-foreground/5"
                  >
                    <Image
                      src={img.src}
                      alt={img.alt}
                      fill
                      sizes="(max-width: 640px) 100vw, 384px"
                      className="object-contain"
                    />
                  </a>
                  {img.caption && (
                    <figcaption className="mt-2 text-sm text-foreground/60">
                      {img.caption}
                    </figcaption>
                  )}
                </figure>
              ))}
            </div>
          </Section>
        )}
      </div>
      )}

      <ProjectNav slug={project.slug} />
    </article>
  );
}

// Links to the previous and next case studies, in /projects order, so
// visitors keep reading instead of going back to the list.
function ProjectNav({ slug }: { slug: string }) {
  const adjacent = getAdjacentProjects(slug);
  if (!adjacent) return null;
  return (
    <nav
      aria-label="More projects"
      className="mt-20 grid gap-4 border-t border-foreground/10 pt-8 sm:grid-cols-2"
    >
      <ProjectNavLink project={adjacent.previous} direction="previous" />
      <ProjectNavLink project={adjacent.next} direction="next" />
    </nav>
  );
}

function ProjectNavLink({
  project,
  direction,
}: {
  project: Project;
  direction: "previous" | "next";
}) {
  const isNext = direction === "next";
  return (
    <Link
      href={`/projects/${project.slug}`}
      prefetch
      className={`group rounded-lg border border-foreground/10 p-5 hover:border-foreground/30 ${
        isNext ? "sm:text-right" : ""
      }`}
    >
      <span className="text-sm text-foreground/60">
        {isNext ? "Next project →" : "← Previous project"}
      </span>
      <span className="mt-1 block font-medium group-hover:underline">
        {project.title}
      </span>
    </Link>
  );
}

// Compact summary shown above a project's story: the question, the result
// and the tools as rows, at the same width as "What I did" below it.
function AtAGlance({
  credits,
  question,
  result,
  tools,
}: {
  credits?: Project["credits"];
  question: string;
  result: string[];
  tools: string[];
}) {
  return (
    <section className="mt-10 max-w-3xl space-y-6 rounded-lg border border-foreground/10 p-6">
      {credits && <Credits credits={credits} />}
      <div>
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wider text-foreground/65">
          The question
        </h2>
        <p className="text-lg">{question}</p>
      </div>
      <div>
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wider text-foreground/65">
          The result
        </h2>
        <BulletList items={result} />
      </div>
      {tools.length > 0 && (
        <div>
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wider text-foreground/65">
            Tools
          </h2>
          <ul className="flex flex-wrap gap-2">
            {tools.map((tool) => (
              <li
                key={tool}
                className="rounded bg-foreground/5 px-2.5 py-1 font-mono text-sm"
              >
                {tool}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

// Role, team and client for group projects, as label/value rows.
function Credits({
  credits,
}: {
  credits: NonNullable<Project["credits"]>;
}) {
  const rows = [
    { label: "My role", value: credits.role },
    { label: "Team", value: credits.team },
    { label: "Client", value: credits.client },
  ].filter((row): row is { label: string; value: string } => !!row.value);

  return (
    <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[auto_1fr]">
      {rows.map((row) => (
        <div key={row.label} className="contents">
          <dt className="font-semibold uppercase tracking-wider text-foreground/65">
            {row.label}
          </dt>
          <dd>{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-foreground/65">
        {title}
      </h2>
      {children}
    </section>
  );
}

function BulletList({ items }: { items: string[] }) {
  return (
    <ul className="list-disc space-y-2 pl-5 marker:text-foreground/30">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}
