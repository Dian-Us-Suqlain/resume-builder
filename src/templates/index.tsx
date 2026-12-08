/**
 * The four resume templates, drawn with react-pdf. All follow the ATS rules in the spec (§3):
 * real text, standard headings, contact details in the body, no icons carrying meaning,
 * and a reading order that matches the visual order (Sidebar puts the main column first).
 */
import { Document, Image, Link, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import type { ReactNode } from "react";
import { FONT_FAMILIES, fontFor } from "@/lib/pdf/fonts";
import { metricsFor, type Metrics } from "@/lib/layout/metrics";
import { formatDate, formatRange } from "@/lib/resume/dates";
import { sectionTitle, type Resume, type SectionKey, type TemplateId } from "@/lib/resume/schema";
import { parseRichText, type Run } from "@/lib/text/format";

type Theme = {
  align: "left" | "center";
  headingCase: "upper" | "normal";
  headingRule: boolean;
  headingAccent: boolean;
  nameAccent: boolean;
  /** Extra tightness on top of the density level. */
  tight: number;
};

const THEMES: Record<TemplateId, Theme> = {
  classic: {
    align: "center",
    headingCase: "upper",
    headingRule: true,
    headingAccent: false,
    nameAccent: false,
    tight: 0,
  },
  modern: {
    align: "left",
    headingCase: "normal",
    headingRule: false,
    headingAccent: true,
    nameAccent: true,
    tight: 0,
  },
  compact: {
    align: "left",
    headingCase: "upper",
    headingRule: true,
    headingAccent: true,
    nameAccent: false,
    tight: 1,
  },
  sidebar: {
    align: "left",
    headingCase: "upper",
    headingRule: false,
    headingAccent: true,
    nameAccent: true,
    tight: 0,
  },
};

/** Sections shown in the Sidebar template's side column. */
const SIDE_SECTIONS = new Set<SectionKey>(["skills", "languages", "certificates"]);

const TEXT = "#1a1a1a";
const MUTED = "#555555";

type Ctx = {
  resume: Resume;
  m: Metrics;
  theme: Theme;
  accent: string;
  s: ReturnType<typeof makeStyles>;
  narrow?: boolean;
};

function tint(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const mix = (c: number) => Math.round(c + (255 - c) * amount);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(mix);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

function makeStyles(m: Metrics, theme: Theme, accent: string, family: string) {
  const f = m.fontSize;
  return StyleSheet.create({
    page: {
      paddingVertical: m.margin,
      paddingHorizontal: m.margin,
      fontFamily: family,
      fontSize: f,
      lineHeight: m.lineHeight,
      color: TEXT,
    },
    header: { marginBottom: m.sectionGap * 0.6, textAlign: theme.align },
    name: {
      fontSize: m.nameSize,
      fontWeight: "bold",
      lineHeight: 1.1,
      color: theme.nameAccent ? accent : TEXT,
    },
    label: { fontSize: f * 1.15, color: MUTED, marginTop: 2 },
    contact: { fontSize: f * 0.92, color: MUTED, marginTop: 4 },
    link: { color: TEXT, textDecoration: "none" },
    section: { marginTop: m.sectionGap },
    heading: {
      fontSize: f * 1.08,
      fontWeight: "bold",
      letterSpacing: theme.headingCase === "upper" ? 0.8 : 0,
      color: theme.headingAccent ? accent : TEXT,
      paddingBottom: 2,
      marginBottom: m.itemGap * 0.8,
      borderBottomWidth: theme.headingRule ? 0.75 : 0,
      borderBottomColor: theme.headingAccent ? accent : "#888888",
    },
    entry: { marginBottom: m.itemGap },
    row: { flexDirection: "row", justifyContent: "space-between" },
    title: { fontWeight: "bold", flex: 1, paddingRight: 8 },
    date: { color: MUTED, textAlign: "right", fontSize: f * 0.95 },
    sub: { color: MUTED, fontStyle: "italic" },
    para: { marginTop: 1 },
    bulletRow: { flexDirection: "row", marginTop: 1 },
    bullet: { width: f * 0.9 },
    bulletText: { flex: 1 },
    pageNo: {
      position: "absolute",
      bottom: m.margin / 2.4,
      right: m.margin,
      fontSize: f * 0.8,
      color: MUTED,
    },
    photo: { width: f * 6.5, height: f * 6.5, borderRadius: f * 3.25, objectFit: "cover" },
  });
}

// ---------- small building blocks ----------

function Runs({ runs, s }: { runs: Run[]; s: Ctx["s"] }) {
  return (
    <>
      {runs.map((r, i) => {
        const style = {
          fontWeight: r.bold ? ("bold" as const) : undefined,
          fontStyle: r.italic ? ("italic" as const) : undefined,
        };
        return r.link ? (
          <Link key={i} src={r.link} style={[s.link, style]}>
            {r.text}
          </Link>
        ) : (
          <Text key={i} style={style}>
            {r.text}
          </Text>
        );
      })}
    </>
  );
}

function Bullets({ items, s }: { items: (string | Run[])[]; s: Ctx["s"] }) {
  return (
    <>
      {items.map((it, i) => (
        <View key={i} style={s.bulletRow} wrap={false}>
          <Text style={s.bullet}>•</Text>
          <Text style={s.bulletText}>{typeof it === "string" ? it : <Runs runs={it} s={s} />}</Text>
        </View>
      ))}
    </>
  );
}

function RichText({ text, s }: { text: string; s: Ctx["s"] }) {
  return (
    <>
      {parseRichText(text).map((b, i) =>
        b.type === "paragraph" ? (
          <Text key={i} style={s.para}>
            <Runs runs={b.runs} s={s} />
          </Text>
        ) : (
          <Bullets key={i} items={b.items} s={s} />
        ),
      )}
    </>
  );
}

function Entry(props: {
  s: Ctx["s"];
  narrow?: boolean;
  title: string;
  date?: string;
  sub?: string;
  summary?: string;
  bullets?: string[];
}) {
  const { s, title, date, sub, summary, bullets = [], narrow } = props;
  const short = bullets.length <= 3 && (summary ?? "").length < 300;
  return (
    <View style={s.entry} wrap={!short}>
      <View wrap={false} minPresenceAhead={bullets.length ? 24 : 0}>
        {narrow ? (
          <>
            <Text style={{ fontWeight: "bold" }}>{title}</Text>
            {date ? <Text style={[s.date, { textAlign: "left" }]}>{date}</Text> : null}
          </>
        ) : (
          <View style={s.row}>
            <Text style={s.title}>{title}</Text>
            {date ? <Text style={s.date}>{date}</Text> : null}
          </View>
        )}
        {sub ? <Text style={s.sub}>{sub}</Text> : null}
      </View>
      {summary?.trim() ? <RichText text={summary} s={s} /> : null}
      {bullets.length ? <Bullets items={bullets} s={s} /> : null}
    </View>
  );
}

const join = (...parts: (string | undefined)[]) =>
  parts
    .map((p) => p?.trim())
    .filter(Boolean)
    .join(" · ");
const nonEmpty = (o: object) =>
  Object.entries(o).some(
    ([k, v]) => k !== "id" && (Array.isArray(v) ? v.length > 0 : !!String(v).trim()),
  );

/** The body of one section, or null when it has nothing to show. */
function sectionBody(key: SectionKey, ctx: Ctx): ReactNode | null {
  const { resume: r, s, narrow } = ctx;
  switch (key) {
    case "summary":
      return r.basics.summary.trim() ? <RichText text={r.basics.summary} s={s} /> : null;
    case "work": {
      const items = r.work.filter(nonEmpty);
      return items.length
        ? items.map((w) => (
            <Entry
              narrow={narrow}
              key={w.id}
              s={s}
              title={w.position || w.name}
              sub={w.position ? join(w.name, w.location) : w.location}
              date={formatRange(w.startDate, w.endDate)}
              summary={w.summary}
              bullets={w.highlights}
            />
          ))
        : null;
    }
    case "volunteer": {
      const items = r.volunteer.filter(nonEmpty);
      return items.length
        ? items.map((w) => (
            <Entry
              narrow={narrow}
              key={w.id}
              s={s}
              title={w.position || w.organization}
              sub={w.position ? w.organization : ""}
              date={formatRange(w.startDate, w.endDate)}
              summary={w.summary}
              bullets={w.highlights}
            />
          ))
        : null;
    }
    case "education": {
      const items = r.education.filter(nonEmpty);
      return items.length
        ? items.map((e) => {
            const degree = join(e.studyType, e.area).replace(" · ", " ");
            return (
              <Entry
                narrow={narrow}
                key={e.id}
                s={s}
                title={degree || e.institution}
                sub={join(degree ? e.institution : "", e.location, e.score)}
                date={formatRange(e.startDate, e.endDate)}
                bullets={e.courses}
              />
            );
          })
        : null;
    }
    case "projects": {
      const items = r.projects.filter(nonEmpty);
      return items.length
        ? items.map((p) => (
            <Entry
              narrow={narrow}
              key={p.id}
              s={s}
              title={p.name}
              sub={p.url.replace(/^https?:\/\//, "")}
              date={formatRange(p.startDate, p.endDate)}
              summary={p.description}
              bullets={p.highlights}
            />
          ))
        : null;
    }
    case "skills": {
      const items = r.skills.filter(nonEmpty);
      return items.length
        ? items.map((k) => (
            <Text key={k.id} style={{ marginBottom: 2 }}>
              {k.name ? (
                <Text style={{ fontWeight: "bold" }}>
                  {k.name}
                  {k.keywords.length ? ": " : ""}
                </Text>
              ) : null}
              {k.keywords.join(", ")}
              {k.level ? <Text style={{ color: MUTED }}>{` (${k.level})`}</Text> : null}
            </Text>
          ))
        : null;
    }
    case "languages": {
      const items = r.languages.filter(nonEmpty);
      if (!items.length) return null;
      const label = (l: (typeof items)[number]) =>
        l.fluency ? `${l.language} (${l.fluency})` : l.language;
      return narrow ? (
        items.map((l) => (
          <Text key={l.id} style={{ marginBottom: 2 }}>
            {label(l)}
          </Text>
        ))
      ) : (
        <Text>{items.map(label).join(" · ")}</Text>
      );
    }
    case "certificates": {
      const items = r.certificates.filter(nonEmpty);
      return items.length
        ? items.map((c) => (
            <Entry
              narrow={narrow}
              key={c.id}
              s={s}
              title={join(c.name, c.issuer).replace(" · ", " — ")}
              date={formatDate(c.date)}
            />
          ))
        : null;
    }
    case "awards": {
      const items = r.awards.filter(nonEmpty);
      return items.length
        ? items.map((a) => (
            <Entry
              narrow={narrow}
              key={a.id}
              s={s}
              title={join(a.title, a.awarder).replace(" · ", " — ")}
              date={formatDate(a.date)}
              summary={a.summary}
            />
          ))
        : null;
    }
    default: {
      const c = r.meta.customSections.find((x) => `custom:${x.id}` === key);
      return c && c.content.trim() ? <RichText text={c.content} s={s} /> : null;
    }
  }
}

function Section({ k, ctx }: { k: SectionKey; ctx: Ctx }) {
  const body = sectionBody(k, ctx);
  if (!body) return null;
  const title = sectionTitle(ctx.resume, k);
  return (
    <View style={ctx.s.section}>
      <Text style={ctx.s.heading} minPresenceAhead={ctx.m.fontSize * 3}>
        {ctx.theme.headingCase === "upper" ? title.toUpperCase() : title}
      </Text>
      {body}
    </View>
  );
}

function contactParts(r: Resume) {
  const b = r.basics;
  const loc = join(b.location.city, b.location.region, b.location.countryCode).replace(
    / · /g,
    ", ",
  );
  const parts: { text: string; href?: string }[] = [];
  if (b.email.trim()) parts.push({ text: b.email.trim(), href: `mailto:${b.email.trim()}` });
  if (b.phone.trim()) parts.push({ text: b.phone.trim() });
  if (loc) parts.push({ text: loc });
  if (b.url.trim())
    parts.push({ text: b.url.trim().replace(/^https?:\/\//, ""), href: withScheme(b.url.trim()) });
  for (const p of b.profiles) {
    const shown = p.url.trim() ? p.url.trim().replace(/^https?:\/\//, "") : "";
    const text = p.network && p.username ? `${p.network}: ${p.username}` : shown || p.username;
    if (text) parts.push({ text, href: p.url.trim() ? withScheme(p.url.trim()) : undefined });
  }
  return parts;
}
/** Only web and mail links become clickable; other schemes (javascript:, file:…) stay plain text. */
const withScheme = (u: string): string | undefined => {
  if (/^(https?:\/\/|mailto:)/i.test(u)) return u;
  // Other schemes (javascript:, file:, ftp://…) never become clickable; "site.dev:8080" is a host.
  if (/^[a-z][a-z0-9+.-]*:(\/\/|[^0-9])/i.test(u)) return undefined;
  return `https://${u}`;
};

function Contact({ ctx, stacked }: { ctx: Ctx; stacked?: boolean }) {
  const parts = contactParts(ctx.resume);
  if (!parts.length) return null;
  const { s } = ctx;
  if (stacked) {
    return (
      <View>
        {parts.map((p, i) => (
          <Text key={i} style={{ marginBottom: 2 }}>
            {p.href ? (
              <Link src={p.href} style={s.link}>
                {p.text}
              </Link>
            ) : (
              p.text
            )}
          </Text>
        ))}
      </View>
    );
  }
  return (
    <Text style={s.contact}>
      {parts.map((p, i) => (
        <Text key={i}>
          {i > 0 ? "  ·  " : ""}
          {p.href ? (
            <Link src={p.href} style={[s.link, { color: MUTED }]}>
              {p.text}
            </Link>
          ) : (
            p.text
          )}
        </Text>
      ))}
    </Text>
  );
}

function Photo({ ctx }: { ctx: Ctx }) {
  const { image } = ctx.resume.basics;
  if (!ctx.resume.meta.settings.showPhoto || !image) return null;
  // eslint-disable-next-line jsx-a11y/alt-text -- react-pdf Image has no alt; the PDF is text-first
  return <Image src={image} style={ctx.s.photo} />;
}

function Header({ ctx, withContact = true }: { ctx: Ctx; withContact?: boolean }) {
  const { resume: r, s, theme } = ctx;
  const hasPhoto = r.meta.settings.showPhoto && !!r.basics.image;
  const text = (
    <View style={theme.align === "center" ? { alignItems: "center" } : { flex: 1 }}>
      <Text style={s.name}>{r.basics.name.trim() || "Your Name"}</Text>
      {r.basics.label.trim() ? <Text style={s.label}>{r.basics.label}</Text> : null}
      {withContact ? <Contact ctx={ctx} /> : null}
    </View>
  );
  if (theme.align === "center") {
    return (
      <View style={[s.header, { alignItems: "center" }]}>
        {hasPhoto ? (
          <View style={{ marginBottom: 6 }}>
            <Photo ctx={ctx} />
          </View>
        ) : null}
        {text}
      </View>
    );
  }
  return (
    <View style={[s.header, { flexDirection: "row", alignItems: "center" }]}>
      {text}
      {hasPhoto ? (
        <View style={{ marginLeft: 12 }}>
          <Photo ctx={ctx} />
        </View>
      ) : null}
    </View>
  );
}

function PageNumber({ ctx }: { ctx: Ctx }) {
  return (
    <Text
      style={ctx.s.pageNo}
      fixed
      render={({ pageNumber, totalPages }) =>
        totalPages > 1 ? `${pageNumber} / ${totalPages}` : ""
      }
    />
  );
}

export function ResumeDocument({ resume, density = 0 }: { resume: Resume; density?: number }) {
  const settings = resume.meta.settings;
  const theme = THEMES[settings.template];
  const m = metricsFor(settings, density + theme.tight);
  const family = FONT_FAMILIES[fontFor(settings.template, settings.font)].family;
  const ctx: Ctx = {
    resume,
    m,
    theme,
    accent: settings.accentColor,
    s: makeStyles(m, theme, settings.accentColor, family),
  };
  const visible = resume.meta.layout.order.filter((k) => !resume.meta.layout.hidden.includes(k));
  const name = resume.basics.name.trim();

  const pageProps = {
    size: settings.paper === "LETTER" ? "LETTER" : "A4",
    style: ctx.s.page,
  } as const;
  let body: ReactNode;
  if (settings.template === "sidebar") {
    const main = visible.filter((k) => !SIDE_SECTIONS.has(k));
    const side = visible.filter((k) => SIDE_SECTIONS.has(k));
    const pageWidth = settings.paper === "LETTER" ? 612 : 595.28;
    const sideWidth = Math.round(pageWidth * 0.32);
    body = (
      <Page {...pageProps} style={[ctx.s.page, { paddingRight: 0 }]}>
        <View
          fixed
          style={{
            position: "absolute",
            top: 0,
            bottom: 0,
            right: 0,
            width: sideWidth,
            backgroundColor: tint(settings.accentColor, 0.92),
          }}
        />
        <View style={{ flexDirection: "row" }}>
          {/* Main column first, so text is read in the right order. */}
          <View style={{ flex: 1, paddingRight: m.margin * 0.8 }}>
            <Header ctx={ctx} withContact={false} />
            {main.map((k) => (
              <Section key={k} k={k} ctx={ctx} />
            ))}
          </View>
          <View
            style={{
              width: sideWidth,
              paddingHorizontal: m.margin * 0.6,
              fontSize: m.fontSize * 0.95,
            }}
          >
            {contactParts(resume).length ? (
              <View style={ctx.s.section}>
                <Text style={ctx.s.heading}>CONTACT</Text>
                <Contact ctx={ctx} stacked />
              </View>
            ) : null}
            {side.map((k) => (
              <Section key={k} k={k} ctx={{ ...ctx, narrow: true }} />
            ))}
          </View>
        </View>
        <PageNumber ctx={ctx} />
      </Page>
    );
  } else {
    body = (
      <Page {...pageProps}>
        <Header ctx={ctx} />
        {visible.map((k) => (
          <Section key={k} k={k} ctx={ctx} />
        ))}
        <PageNumber ctx={ctx} />
      </Page>
    );
  }

  return (
    <Document
      title={name ? `${name} — Resume` : "Resume"}
      author={name || undefined}
      subject="Resume"
      creator="resume-builder"
      producer="resume-builder"
      language="en"
    >
      {body}
    </Document>
  );
}
