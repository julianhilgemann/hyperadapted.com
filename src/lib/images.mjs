/**
 * The attributes of a project image: its own size, so the page does not jump
 * when it loads, and the smaller copies scripts/responsive-images.mjs made of
 * it, so each screen downloads what it can show. An image the script has not
 * seen yet is simply served as it is.
 *
 * Plain JavaScript, because astro.config.mjs imports it too: `rehypeImages`
 * gives the images in a project's Markdown the same attributes.
 */
import sizes from "../data/image-sizes.mjs";

/** Sources above this width are masters; the largest copy stands in for them. */
const MASTER = 1920;

/**
 * @param {string} path the image as the content names it, "/assets/projects/x.webp"
 * @param {(path: string) => string} [url] adds the site's base (src/lib/url.ts)
 * @returns {{ src: string, srcset?: string, width?: number, height?: number }}
 */
export function imageAttrs(path, url = (p) => p) {
    const image = sizes[path];
    if (!image) return { src: url(path) };

    const { width, height, widths } = image;
    const sources = widths.map((w) => ({ w, path: path.replace(/([^/]+)\.webp$/, `r/$1-${w}.webp`) }));
    if (width <= MASTER) sources.push({ w: width, path });
    return {
        src: url(sources[sources.length - 1].path),
        srcset: sources.map((s) => `${url(s.path)} ${s.w}w`).join(", "),
        width,
        height,
    };
}

/** Rehype plugin: project images in Markdown, sized to the body column. */
export function rehypeImages() {
    const visit = (node) => {
        if (node.tagName === "img") {
            const { srcset, ...attrs } = imageAttrs(node.properties.src);
            Object.assign(node.properties, attrs, { loading: "lazy", decoding: "async" });
            if (srcset) {
                node.properties.srcSet = srcset;
                node.properties.sizes = "(min-width: 768px) 42rem, calc(100vw - 4rem)";
            }
        }
        node.children?.forEach(visit);
    };
    return visit;
}
