import { route } from "preact-router"
import { useEffect, useState } from "preact/hooks"
import { AlbumCart } from "./AlbumCart.tsx"
import { DeleteButton } from "./DeleteButton.tsx"
import { PhotoMap } from "./PhotoMap.tsx"
import { isQuarterTurn, rotateBy, rotationOf, type Rotation } from "./rotation.ts"

type LoadedPhoto = {
  name: string
  frontMatter: {
    title: string
    description?: string
    takenAt: string
    license: string
    geo?: { lat: number; lng: number }
    tags?: string[]
    url?: string
    size?: number
    image?: { width: number; height: number }
    video?: { youtube: string }
    rotate?: 90 | 180 | 270
  }
  takenAt: null
}

const previewWidth = 500

/**
 * Shows the photo rotated as it will be displayed on the photos page.
 *
 * For quarter turns, the box swaps the photo's aspect ratio, so the rotated photo fits into it.
 */
const RotatedPreview = ({ url, rotate }: { url: string; rotate?: number }) => {
  const [ratio, setRatio] = useState<number>() // width / height of the unrotated photo
  const r = rotationOf(rotate)
  if (!isQuarterTurn(r)) {
    return (
      <img
        src={`${url}?w=${previewWidth}&fm=webp`}
        style={{ width: `${previewWidth}px`, transform: `rotate(${r}deg)` }}
      />
    )
  }
  // The rotated photo is as tall as the unrotated photo is wide
  const height = ratio !== undefined ? previewWidth * ratio : previewWidth
  return (
    <div
      style={{
        position: "relative",
        width: `${previewWidth}px`,
        height: `${height}px`,
        overflow: "hidden",
      }}
    >
      <img
        src={`${url}?w=${Math.round(height)}&fm=webp`}
        onLoad={(e) => {
          const { naturalWidth, naturalHeight } = e.currentTarget
          if (naturalHeight > 0) setRatio(naturalWidth / naturalHeight)
        }}
        style={{
          position: "absolute",
          top: "50%",
          left: "50%",
          width: `${height}px`,
          transform: `translate(-50%, -50%) rotate(${r}deg)`,
        }}
      />
    </div>
  )
}

const RotateButtons = ({
  rotate,
  onRotate,
}: {
  rotate?: number
  onRotate: (rotate: Rotation) => void
}) => (
  <div class="d-flex align-items-center mb-2">
    <span class="me-2">Rotation: {rotationOf(rotate)}°</span>
    <div class="btn-group" role="group" aria-label="Rotate photo">
      <button
        class="btn btn-outline-secondary"
        type="button"
        title="Rotate 90° counterclockwise"
        onClick={() => onRotate(rotateBy(rotate, -1))}
      >
        ↺
      </button>
      <button
        class="btn btn-outline-secondary"
        type="button"
        title="Rotate 90° clockwise"
        onClick={() => onRotate(rotateBy(rotate, 1))}
      >
        ↻
      </button>
    </div>
  </div>
)

const LastGeoButton = ({ onClick }: { onClick: (geo: { lat: number; lng: number }) => void }) => {
  const lastGeo = localStorage.getItem("geo")

  if (lastGeo === null) return null

  return (
    <button
      class="btn btn-outline-secondary ms-2"
      type="button"
      onClick={() => onClick(JSON.parse(lastGeo))}
    >
      use last position
    </button>
  )
}

const LastTitleButton = ({ onClick }: { onClick: (title: string) => void }) => {
  const lastTitle = localStorage.getItem("title")

  if (lastTitle === null) return null

  return (
    <button class="btn btn-outline-secondary" type="button" onClick={() => onClick(lastTitle)}>
      {lastTitle}
    </button>
  )
}

const LastTagsButton = ({ onClick }: { onClick: (tags: string[]) => void }) => {
  const lastTags = localStorage.getItem("tags")

  if (lastTags === null) return null

  const tags = JSON.parse(lastTags)
  return (
    <button class="btn btn-outline-secondary" type="button" onClick={() => onClick(tags)}>
      {tags.join(", ")}
    </button>
  )
}

const relRx = /rel="(?<rel>[^"]+)"/

export const Photo = ({
  matches: { photoId } = { photoId: "" },
}: {
  path: string
  matches?: { photoId: string }
}) => {
  const [photo, setPhoto] = useState<LoadedPhoto>()
  const [next, setNext] = useState<string>()
  const [prev, setPrev] = useState<string>()
  const [newTag, setNewTag] = useState<string>("")
  const [geoInput, setGeoInput] = useState<string>("")

  const saveAndNext = () => {
    if (photo === undefined) return
    void fetch(`http://localhost:3000/photo/${photoId}`, {
      method: "PUT",
      body: JSON.stringify(photo.frontMatter),
    }).then((res) => {
      if (res.ok) route(`/photo/${next}`)
    })
  }

  useEffect(() => {
    void fetch(`http://localhost:3000/photo/${photoId}`, { mode: "cors" })
      .then(async (res) => {
        const links = res.headers
          .get("link")
          ?.split(",")
          .map((link) => {
            const [url, relSpec] = link.split(";")
            const rel = relRx.exec(relSpec)?.groups?.rel
            const href = url.slice(1, -1)
            if (rel === undefined) return {}
            return { [rel]: href }
          })
          .reduce<Record<string, string>>((acc, link) => ({ ...acc, ...link }), {})
        setNext(links?.["next"])
        setPrev(links?.["prev"])
        return res.json()
      })
      .then((photo) => {
        setPhoto(photo)
        if (photo.geo !== undefined) {
          setGeoInput(`${photo.geo.lat},${photo.geo.lng}`)
        }
      })
  }, [photoId])

  if (photo?.frontMatter === undefined) return null

  const { takenAt, title, description, tags, geo } = photo.frontMatter

  const setTags = (tags: string[]) => {
    setPhoto({
      ...photo,
      frontMatter: {
        ...photo.frontMatter,
        tags,
      },
    })
  }

  const addTag = () => {
    const tags = [...(photo.frontMatter.tags ?? []), newTag.replace(",", "")]
    localStorage.setItem("tags", JSON.stringify(tags))
    setTags(tags)
    setNewTag("")
  }

  const setGeo = (geo: { lat: number; lng: number }) => {
    setPhoto({
      ...photo,
      frontMatter: {
        ...photo.frontMatter,
        geo,
      },
    })
    setGeoInput(`${geo.lat},${geo.lng}`)
  }

  const setTitle = (title: string) => {
    setPhoto({
      ...photo,
      frontMatter: {
        ...photo.frontMatter,
        title,
      },
    })
  }

  const setRotate = (rotate: Rotation) => {
    setPhoto({
      ...photo,
      frontMatter: {
        ...photo.frontMatter,
        // Do not store a rotation of 0
        rotate: rotate === 0 ? undefined : rotate,
      },
    })
  }

  const setDescription = (description: string) => {
    setPhoto({
      ...photo,
      frontMatter: {
        ...photo.frontMatter,
        description,
      },
    })
  }

  return (
    <>
      <nav class="d-flex justify-content-between mb-2">
        {prev !== undefined && (
          <button
            class="btn btn-outline-secondary"
            type="button"
            onClick={() => {
              route(`/photo/${prev}`)
            }}
          >
            prev
          </button>
        )}
        <div>
          <button
            class="btn btn-primary"
            type="button"
            onClick={() => {
              void fetch(`http://localhost:3000/photo/${photoId}`, {
                method: "PUT",
                body: JSON.stringify(photo.frontMatter),
              })
            }}
          >
            save
          </button>
          {next !== undefined && (
            <button
              class="btn btn-outline-primary ms-2"
              type="button"
              onClick={() => {
                void fetch(`http://localhost:3000/photo/${photoId}`, {
                  method: "PUT",
                  body: JSON.stringify(photo.frontMatter),
                }).then((res) => {
                  if (res.ok) route(`/photo/${next}`)
                })
              }}
            >
              save + next
            </button>
          )}
          {next !== undefined && (
            <button
              class="btn btn-outline-secondary ms-2"
              type="button"
              onClick={() => {
                route(`/photo/${next}`)
              }}
            >
              next
            </button>
          )}
        </div>
      </nav>
      <div class="d-flex">
        <form class="flex-grow-1 me-4">
          <fieldset>
            <label for="title" class="form-label">
              Title
            </label>

            <div class="input-group mb-3">
              <input
                type="text"
                class="form-control"
                id="title"
                placeholder="Awesome Cat!"
                value={title}
                onInput={(e) => {
                  const value = e.currentTarget.value
                  localStorage.setItem("title", value)
                  setTitle(value)
                }}
              />
              <LastTitleButton onClick={setTitle} />
            </div>
          </fieldset>
          <fieldset>
            <label for="description" class="form-label">
              Description
            </label>
            <textarea
              class="form-control mb-3"
              id="description"
              placeholder="A short description of the photo"
              rows={4}
              value={description ?? ""}
              onInput={(e) => {
                setDescription(e.currentTarget.value)
              }}
            />
          </fieldset>
          <fieldset class="mt-2">
            <label for="tags" class="d-flex justify-content-between">
              Tags
              <LastTagsButton onClick={setTags} />
            </label>
            {(tags?.length ?? 0) > 0 && (
              <ul>
                {(tags ?? []).map((tag) => (
                  <li>
                    {tag}
                    <button
                      class="btn btn-outline-danger ms-2"
                      type="button"
                      id="add-tag"
                      onClick={() => {
                        setPhoto({
                          ...photo,
                          frontMatter: {
                            ...photo.frontMatter,
                            tags: (photo.frontMatter.tags ?? []).filter((t) => t !== tag),
                          },
                        })
                      }}
                    >
                      delete
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <div class="input-group mb-3">
              <input
                type="text"
                class="form-control"
                placeholder="Some tag"
                aria-label="Some tag"
                aria-describedby="add-tag"
                onInput={(e) => setNewTag(e.currentTarget.value)}
                value={newTag}
                onKeyUp={(e: KeyboardEvent) => {
                  if (e.key === "Enter") addTag()
                  if (e.key === ",") addTag()
                }}
              />
              <button
                class="btn btn-outline-secondary"
                type="button"
                id="add-tag"
                onClick={() => addTag()}
                disabled={newTag.length === 0}
              >
                add tag
              </button>
            </div>
          </fieldset>

          <label class="d-flex justify-content-between">
            Geo <LastGeoButton onClick={setGeo} />
          </label>
          <div class="input-group mb-3">
            <button
              class="btn btn-outline-danger"
              type="button"
              onClick={() => {
                setPhoto({
                  ...photo,
                  frontMatter: {
                    ...photo.frontMatter,
                    geo: undefined,
                  },
                })
              }}
            >
              delete
            </button>
            <input
              type="text"
              class="form-control"
              placeholder="e.g. '50.08980509521561,8.778178095817568'"
              aria-label="Geo location"
              aria-describedby="add-geolocation"
              onInput={(e) => setGeoInput(e.currentTarget.value)}
              value={geoInput}
            />

            <button
              class="btn btn-outline-secondary"
              type="button"
              id="add-geolocation"
              onClick={() => {
                const [lat, lng] = geoInput.split(",")
                setGeo({
                  lat: parseFloat(lat),
                  lng: parseFloat(lng),
                })
              }}
              disabled={(() => {
                const [lat, lng] = geoInput.split(",").map(parseFloat)
                return !(typeof lat === "number" && typeof lng === "number")
              })()}
            >
              set location
            </button>
          </div>
          <PhotoMap
            geo={geo}
            onGeo={(geo) => {
              localStorage.setItem("geo", JSON.stringify(geo))
              setGeo(geo)
            }}
          />
          <footer class="d-flex justify-content-end mt-2">
            <button
              class="btn btn-primary"
              type="button"
              onClick={() => {
                void fetch(`http://localhost:3000/photo/${photoId}`, {
                  method: "PUT",
                  body: JSON.stringify(photo.frontMatter),
                })
              }}
            >
              save
            </button>
            {next !== undefined && (
              <button class="btn btn-outline-primary ms-2" type="button" onClick={saveAndNext}>
                save + next
              </button>
            )}
          </footer>
        </form>
        <article>
          <h2>{title}</h2>
          {(tags?.length ?? 0) > 0 && <p>{tags?.map((t) => `#${t}`).join(" ")}</p>}
          <div class="d-flex">
            <div key={photoId}>
              {photo?.frontMatter?.url !== undefined && (
                <>
                  <RotateButtons rotate={photo.frontMatter.rotate} onRotate={setRotate} />
                  <RotatedPreview
                    key={photo.frontMatter.url}
                    url={photo.frontMatter.url}
                    rotate={photo.frontMatter.rotate}
                  />
                </>
              )}
              {photo?.frontMatter?.video !== undefined && (
                <iframe
                  width="100%"
                  height="400"
                  src={`https://www.youtube-nocookie.com/embed/${photo.frontMatter.video.youtube}?controls=0&autoplay=1`}
                  title="YouTube video player"
                  frameborder="0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen={true}
                ></iframe>
              )}
              <dl class="mt-2">
                <dt>ID</dt>
                <dd>{photoId}</dd>
                <dt>Taken at</dt>
                <dd>{takenAt}</dd>
              </dl>
              <DeleteButton
                onDelete={() => {
                  void fetch(`http://localhost:3000/photo/${photoId}`, {
                    method: "DELETE",
                  }).then((res) => {
                    if (res.ok) route(`/photo/${next}`)
                  })
                }}
              />
              <AlbumCart photoId={photoId} onAdd={saveAndNext} />
            </div>
          </div>
        </article>
      </div>
    </>
  )
}
