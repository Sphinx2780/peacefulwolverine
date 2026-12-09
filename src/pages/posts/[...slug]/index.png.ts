import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { fontData, experimental_getFontFileURL } from "astro:assets";
import { readFile } from "node:fs/promises";
import path from "node:path";
import satori from "satori";
import sharp from "sharp";
import { getFontPathByWeight } from "@/utils/getFontPathByWeight";
import { getPostSlug } from "@/utils/getPostPaths";
import config from "@/config";

// Link preview card for posts with no ogImage of their own.
// The description leads; the title, form label, and byline support it.

const COLOURS = {
  ground: "#1a201b",
  text: "#ece7da",
  title: "#cd7a57",
  quiet: "#9da89a",
};

// The first matching tag decides the label. No match, no label.
const FORM_LABELS: Record<string, string> = {
  reflections: "REFLECTION",
  "short-stories": "SHORT STORY",
  "daily-thoughts": "DAILY THOUGHT",
  poetry: "POEM",
  "local-news": "LOCAL NEWS",
};

const SERIF_FILE = "src/assets/fonts/SourceSerif4-Bold.ttf";
const BADGE_FILE = "public/wolverine-badge.png";

function sizeFor(length: number, steps: [number, number][], smallest: number) {
  for (const [limit, size] of steps) {
    if (length <= limit) return size;
  }
  return smallest;
}

export async function getStaticPaths() {
  if (!config.features.dynamicOgImage) {
    return [];
  }

  const posts = await getCollection("posts").then(p =>
    p.filter(({ data }) => !data.draft && !data.ogImage)
  );

  return posts.map(post => ({
    params: { slug: getPostSlug(post.id, post.filePath) },
    props: post,
  }));
}

export const GET: APIRoute = async ({ props, url }) => {
  if (!config.features.dynamicOgImage) {
    return new Response(null, { status: 404, statusText: "Not found" });
  }

  const fonts = fontData["--font-google-sans-code"];
  const regularFontPath = getFontPathByWeight(fonts, 400);
  const boldFontPath = getFontPathByWeight(fonts, 700);

  if (regularFontPath === undefined || boldFontPath === undefined) {
    throw new Error("Cannot find the font path.");
  }

  const [regularData, boldData, serifData, badgeData] = await Promise.all([
    fetch(experimental_getFontFileURL(regularFontPath, url)).then(res =>
      res.arrayBuffer()
    ),
    fetch(experimental_getFontFileURL(boldFontPath, url)).then(res =>
      res.arrayBuffer()
    ),
    readFile(path.join(process.cwd(), SERIF_FILE)),
    readFile(path.join(process.cwd(), BADGE_FILE)),
  ]);

  const badgeSrc = `data:image/png;base64,${badgeData.toString("base64")}`;

  const title: string = props.data.title;
  const description: string = props.data.description;
  const tags: string[] = props.data.tags ?? [];
  const formTag = tags.find(tag => tag in FORM_LABELS);
  const label = formTag ? FORM_LABELS[formTag] : undefined;

  const titleSize = sizeFor(
    title.length,
    [
      [34, 44],
      [70, 38],
    ],
    32
  );
  const descriptionSize = sizeFor(
    description.length,
    [
      [150, 50],
      [190, 44],
      [240, 40],
      [300, 36],
    ],
    32
  );

  const svg = await satori(
    {
      type: "div",
      props: {
        style: {
          background: COLOURS.ground,
          color: COLOURS.text,
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px",
          fontFamily: "Google Sans Code",
        },
        children: [
          {
            type: "div",
            props: {
              style: { display: "flex", flexDirection: "column" },
              children: [
                label
                  ? {
                      type: "div",
                      props: {
                        style: {
                          fontSize: 26,
                          fontWeight: 700,
                          letterSpacing: 5,
                          color: COLOURS.quiet,
                          marginBottom: 8,
                        },
                        children: label,
                      },
                    }
                  : null,
                {
                  type: "div",
                  props: {
                    style: {
                      fontFamily: "Source Serif 4",
                      fontSize: titleSize,
                      fontWeight: 700,
                      lineHeight: 1.15,
                      color: COLOURS.title,
                      maxHeight: titleSize * 1.15 * 2,
                      overflow: "hidden",
                    },
                    children: title,
                  },
                },
              ],
            },
          },
          {
            type: "div",
            props: {
              style: {
                fontFamily: "Source Serif 4",
                fontSize: descriptionSize,
                fontWeight: 700,
                lineHeight: 1.24,
                maxHeight: descriptionSize * 1.24 * 5,
                overflow: "hidden",
              },
              children: description,
            },
          },
          {
            type: "div",
            props: {
              style: {
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                fontSize: 28,
              },
              children: [
                {
                  type: "div",
                  props: {
                    style: { display: "flex", alignItems: "center" },
                    children: [
                      {
                        type: "img",
                        props: {
                          src: badgeSrc,
                          width: 76,
                          height: 76,
                          style: { marginRight: 20 },
                        },
                      },
                      {
                        type: "span",
                        props: { children: props.data.author },
                      },
                    ],
                  },
                },
                {
                  type: "span",
                  props: {
                    style: { color: COLOURS.quiet },
                    children: new URL(config.site.url).hostname,
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      width: 1200,
      height: 630,
      embedFont: true,
      fonts: [
        {
          name: "Google Sans Code",
          data: regularData,
          weight: 400,
          style: "normal",
        },
        {
          name: "Google Sans Code",
          data: boldData,
          weight: 700,
          style: "normal",
        },
        {
          name: "Source Serif 4",
          data: serifData,
          weight: 700,
          style: "normal",
        },
      ],
    }
  );

  const pngBuffer = await sharp(Buffer.from(svg)).png().toBuffer();

  return new Response(new Uint8Array(pngBuffer), {
    headers: { "Content-Type": "image/png" },
  });
};
