import { IMAGE_MANIFEST, type OptimizedImageName } from '$lib/image-manifest';
import { SITE_URL } from '$lib/site-config';

/** `/images/foo-bar.jpg` → `foo-bar`, the key used in the image manifest. */
export function imageName(src: string): OptimizedImageName {
	return src.replace(/^.*\//, '').replace(/\.[^.]+$/, '') as OptimizedImageName;
}

/**
 * Path of the resized JPEG rendition for a source image in `static/images`.
 * This is the `<img src>` fallback and the URL search engines index, so structured
 * data and the sitemap use it too instead of the multi-MB original.
 */
export function fallbackSrc(src: string): string {
	const name = imageName(src);
	const entry = IMAGE_MANIFEST[name];
	return entry ? `/images/optimized/${name}-${entry.fallback}.jpg` : src;
}

/** Absolute URL of the JPEG rendition, for JSON-LD and the sitemap. */
export function imageUrl(src: string): string {
	return SITE_URL + fallbackSrc(src);
}

/** schema.org ImageObject for a photo from `static/images`, with its real dimensions. */
export function imageObject(src: string) {
	const entry = IMAGE_MANIFEST[imageName(src)];
	if (!entry) return { '@type': 'ImageObject', url: SITE_URL + src };
	return {
		'@type': 'ImageObject',
		url: imageUrl(src),
		width: entry.fallback,
		height: Math.round((entry.height / entry.width) * entry.fallback)
	};
}

/**
 * `image` for an Article: the 1200x630 share card first, then the real photos from
 * the post. Google picks whichever fits the surface (Discover, Images, rich results).
 */
export function articleImages(ogImage: string, photos: readonly string[]) {
	return [
		{ '@type': 'ImageObject', url: ogImage, width: 1200, height: 630 },
		...photos.map(imageObject)
	];
}
