import { rotationOf, type Gallery, type PhotoList } from "./photoStorage.ts"

export const photosByDate = async (
  gallery: Gallery,
  page = 1,
  pageSize = 20,
): Promise<PhotoList> => {
  const sorted = gallery.photos.sort(({ takenAt: a }, { takenAt: b }) => b.getTime() - a.getTime())
  const start = (page - 1) * pageSize
  return {
    matches: sorted.slice(start, start + pageSize).map(({ name, frontMatter }) => ({
      name,
      url: frontMatter.url,
      video: frontMatter.video,
      rotate: rotationOf(frontMatter),
    })),
    total: sorted.length,
  }
}
