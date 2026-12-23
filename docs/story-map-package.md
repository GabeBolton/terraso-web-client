# Story map package format

A story map package is a zip file that holds one complete story map: its text, chapter order,
camera positions, media, map layers with their styling, the title section and the theme. A person
who can edit a story map downloads a package from one Terraso server, and uploads it to any other
Terraso server, which restores it as a new draft owned by the uploader.

The point is that nothing a person made is held hostage by the server it was made on. If that
server goes away, the open source server can be run anywhere and the package restored on it with
no access to the old one.

- Format name: `terraso-story-map-package`
- Current version: `1`
- File name: `<story-map-slug>.terraso-story-map.zip`
- Media type: `application/zip`

## Layout

```
manifest.json                  what this is, when and where it was made, and every file with its checksum
story-map.json                 the story map configuration
media/<n>-<name>.<ext>         every uploaded media file (images, audio, video)
layers/<nnn>/layer.json        one map layer: its title and visualization settings
layers/<nnn>/<data file>       that layer's data, as it was uploaded
```

Paths use `/`, are relative to the root of the zip and never start with `/`, contain `..` or a
drive letter. A package with such a path is refused.

Files the manifest does not list are ignored: they are not read, checked or stored. A tool can
keep its own records in a package (for example a record of sources) without affecting an import.

### `manifest.json`

```json
{
  "format": "terraso-story-map-package",
  "formatVersion": 1,
  "exportedAt": "2026-12-23T21:09:26.244062+00:00",
  "exportedBy": { "server": "terraso.example.org", "terrasoVersion": "1.0" },
  "storyMap": {
    "title": "My story",
    "published": true,
    "configuration": "story-map.json"
  },
  "layers": { "<layer key>": "layers/001" },
  "files": {
    "story-map.json": { "sha256": "<hex>", "size": 1234 },
    "media/001-photo.jpg": { "sha256": "<hex>", "size": 5678 }
  }
}
```

| Field                       | Meaning                                                                                                                                                                            |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `format`                    | Always `terraso-story-map-package`. Anything else is refused.                                                                                                                      |
| `formatVersion`             | Integer, see [Versioning](#versioning).                                                                                                                                            |
| `exportedAt`                | ISO 8601 time of the export.                                                                                                                                                       |
| `exportedBy.server`         | Host name of the exporting server. For people; never fetched.                                                                                                                      |
| `exportedBy.terrasoVersion` | Version of Terraso that wrote the package. For people and for diagnosing a bad package; never used to decide how to read it.                                                       |
| `storyMap.title`            | The title the new story map gets, unless the uploader gives another.                                                                                                               |
| `storyMap.published`        | Whether the story map was published when exported. Informational: an import is always a draft unless the uploader asks to publish it.                                              |
| `storyMap.configuration`    | Path of the configuration file. Always `story-map.json` in version 1.                                                                                                              |
| `layers`                    | Maps each key in the configuration's `dataLayers` to the folder holding that layer's `layer.json` and data file.                                                                   |
| `files`                     | Every file the package depends on, with its SHA-256 and size. A listed file that is missing or does not match its checksum refuses the package. The manifest itself is not listed. |

### `story-map.json`

The story map configuration exactly as the editor saves it, with these differences:

- **Media.** Each media item's `url` (and the featured image's) is the relative path of its file
  under `media/`. `signedUrl` is removed. Embedded media (`"type": "embedded"`) keeps its
  external `url`, since nothing is stored for it.
- **Layers.** `dataLayers` has one entry per layer, keyed by a layer key, and each entry's `id` is
  that key. Entries hold the layer's settings as the editor keeps them (for example
  `visualizeConfig`, `annotateConfig`), without `geojsonSignedUrl`, tileset ids, `slug`,
  `readableId`, `ownerType` or the feature data itself.
- **Layer references.** `dataLayerConfigId` on a chapter or on `titleTransition` holds a layer
  key, and `onChapterEnter` / `onChapterExit` entries name layers as `<layer key>-<kind>`
  (for example `<key>-markers`, `<key>-polygons-fill`). A chapter can show any number of layers
  through these lists. All of them are carried and rewritten on import.
- **Everything else** is left as saved: chapters in order with their `id`, `title`,
  `description`, `alignment`, `location` (camera: center, zoom, bounds, pitch, bearing),
  `mediaItems` or the older `media`, `mediaPresentation`, `rotateAnimation`, `mapAnimation`;
  `titleTransition`; `style`, `themeId`, `showMarkers`, `use3dTerrain`, `projection`,
  `title`, `subtitle`, `byline`, `featuredImage`.

The configuration of the working draft is exported, not the published copy, so that the person
gets back what they were editing.

### `layers/<nnn>/layer.json`

```json
{
  "key": "<layer key>",
  "title": "Parking today",
  "description": "optional text",
  "configuration": {
    "visualizeConfig": {
      "shape": "circle",
      "color": "#B00020",
      "size": 10,
      "opacity": 40
    }
  },
  "data": {
    "path": "layers/001/parking.geojson",
    "name": "parking.geojson",
    "description": "",
    "resourceType": "geojson"
  }
}
```

- `configuration` is the visualization config's own `configuration` JSON (visualization settings,
  annotations and, for spreadsheets, the latitude and longitude columns).
- `data.path` is the layer's data file as it was uploaded: GeoJSON, KML, KMZ, GPX, a zipped
  shapefile, or a CSV/Excel spreadsheet. It must be under the layer's own folder.
- On import the server rebuilds the layer's map data from this file and its configuration, the
  same way it does when a person adds a layer in the editor. Nothing derived (GeoJSON in object
  storage, Mapbox tilesets) is carried.

A layer shown from a group's or landscape's shared data is exported as a copy and imported as
data of the new story map.

## What is deliberately left out

| Left out                                                      | Why                                                          |
| ------------------------------------------------------------- | ------------------------------------------------------------ |
| Owner, creator, editors, invitations, memberships             | People belong to a server. The uploader becomes the owner.   |
| Story map id, slug, short id                                  | The new server makes its own; the address changes.           |
| Visualization config ids, data entry ids, shares              | Recreated; see [Ids](#ids).                                  |
| Signed or absolute links to object storage                    | They expire and point at the old server.                     |
| Mapbox tileset ids and status, stored GeoJSON keys            | Specific to the exporting server's accounts and buckets.     |
| Featured flag, published and edited times, the published copy | Editorial state of the old server. An upload is a new draft. |
| Data files not used by the story map                          | A package holds the story map, not its owner's library.      |

## Ids

Nothing in a package is an id of the exporting server. Layer keys are labels that only have to be
unique inside the package. On import:

1. A new story map is created with a new id, slug and short id, owned by the uploader.
2. For each layer, a data entry (the data file, owned by the uploader and shared with the new
   story map) and a visualization config (owned by the new story map) are created, with new ids.
3. Each layer key is replaced by the new visualization config's id: the `dataLayers` key and
   entry `id`, every `dataLayerConfigId`, and the prefix of every `<key>-<kind>` layer name
   (the longest matching key wins, so a key may start with another key).
4. Each media file is stored with the same media storage the editor uses, under a new random name
   in the uploader's folder, and `url` is replaced by the new storage path. Links are signed the
   next time the story map is read, as for any story map.
5. The result is saved as the draft configuration. With publishing requested, it is also saved as
   the published copy and the story map is marked published.

If anything fails, the story map and records are rolled back and every file already stored is
deleted, so a refused upload leaves nothing behind.

## Versioning

`formatVersion` is an integer.

- A change that older readers can ignore (a new optional field, a new optional file) does not
  change the version. Readers ignore fields and files they do not know.
- A change that would make an older reader restore something wrongly bumps the version.
- A reader refuses a package whose `formatVersion` is higher than it knows
  (`unsupported_version`), and says so, rather than guess.
- A reader reads every older version. Each version bump comes with a function that upgrades
  that version's manifest to the next (`_upgrade_manifest` in the backend); a package is
  upgraded in memory step by step before it is validated. Version 1 is the first, so there is
  nothing to upgrade yet.
- The version describes the package, not the Terraso release. `exportedBy.terrasoVersion` is
  recorded for people only.

## Limits

Defaults. Each is a server setting; all but `MEDIA_UPLOAD_MAX_FILE_SIZE`, which is the existing
fixed media limit, can be set through an environment variable of the same name:

| Setting                                | Default | Meaning                                                |
| -------------------------------------- | ------- | ------------------------------------------------------ |
| `STORY_MAP_PACKAGE_MAX_BYTES`          | 200 MB  | Size of the uploaded zip.                              |
| `STORY_MAP_PACKAGE_MAX_UNPACKED_BYTES` | 400 MB  | Declared size of all entries together.                 |
| `STORY_MAP_PACKAGE_MAX_ENTRIES`        | 500     | Files in the zip.                                      |
| `MEDIA_UPLOAD_MAX_FILE_SIZE`           | 50 MB   | Any one media or data file (the existing media limit). |
| `STORY_MAP_PACKAGE_MAX_JSON_BYTES`     | 20 MB   | The manifest, configuration and each `layer.json`.     |
| `STORY_MAP_PACKAGE_MAX_LAYERS`         | 100     | Map layers.                                            |

Only the manifest and the files it lists are read, and each is read with a bound, so a zip that
lies about its sizes cannot make the server read more than the limits allow.

## Errors

A refused upload answers `400` (`413` for a package over the size limit) with the same error
shape as the other story map endpoints: `{"errors": [{"message": [{"code", "context": {"model",
"field", "extra"}}]}]}`. `extra` is a message for people; `code` is stable.

| Code                                                                                | Meaning                                                                  |
| ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| `file_required`                                                                     | Not exactly one `file` in the request.                                   |
| `not_a_zip`, `missing_manifest`, `wrong_format`, `invalid_manifest`, `invalid_json` | Not a package, or its manifest or JSON is unreadable.                    |
| `unsupported_version`                                                               | Written by a newer format version than this server reads.                |
| `package_too_large`, `too_many_files`, `file_too_large`, `too_many_layers`          | A [limit](#limits) was exceeded.                                         |
| `unsafe_path`, `duplicate_path`                                                     | A path leaves the package or appears twice.                              |
| `missing_file`, `checksum_mismatch`                                                 | A listed file is missing or does not match its checksum.                 |
| `missing_story_map`, `invalid_story_map`, `invalid_media_type`, `missing_layer`     | The configuration is not a usable story map or refers to missing parts.  |
| `invalid_layer_data`                                                                | The server does not accept a layer's data file, or it holds no map data. |

An export answers `404` when the story map does not exist or the person cannot edit it, and
`409` (`media_unavailable`, `layer_unavailable`, `layer_data_unavailable`) when a file the story map
depends on can no longer be read, rather than writing a package that would not restore.

## Interface

- `GET /story-map/export/<story map id>/` returns the package as an attachment. It needs a signed-in
  person who can edit the story map (its owner or an approved editor).
- `POST /story-map/import/` takes a multipart form with `file` (the package), optionally `title`
  and `publish=true`. It answers `201` with the new story map as `/story-map/add/` does
  (`id`, `slug`, `story_map_id`, `configuration`, ...) and the client opens its editor.

Both are REST endpoints, beside `/story-map/add/` and `/story-map/update/`, because they carry
files; GraphQL in Terraso does not take uploads.

The code is in `terraso_backend/apps/story_map/portable.py` and `views.py` in the backend, and
`StoryMapDownloadButton`, `StoryMapUploadButton` and `storyMapService.js` here.

## Decisions

**Transport: REST, not GraphQL mutations.** The options were a GraphQL mutation taking a
base64 package, a multipart upload through a GraphQL upload scalar, or a REST view. Story map media
and data files already go through REST views with multipart bodies, and Terraso has no upload
scalar, so the new endpoints sit beside them and follow their error shape.

**Layer data: the original data file plus the visualization settings, not GeoJSON.** The options
were (a) GeoJSON inline in `story-map.json`, (b) the GeoJSON the server derived for the layer, and
(c) the original data file. Terraso draws a layer from a visualization config tied to a data entry
file, and the derived GeoJSON depends on settings such as which spreadsheet columns hold the
coordinates. Keeping the original file and the settings and rebuilding exactly as the editor does
means an imported layer behaves like one a person made, can be restyled, and no format other than
the existing accepted data types is needed. A tool that only has GeoJSON writes it as the data
file (`resourceType` `geojson`). The cost is that import repeats the conversion work.

**Layers are separate from the configuration.** Inline features made `story-map.json` large
(hundreds of KB for a few layers) and mixed content a person edits with bulk data. Keeping them in
`layers/` leaves the configuration readable and lets the layer data be validated by the same
code that accepts uploads.

**Layer keys are the exporting server's visualization ids.** The simplest label that is already
unique and already what the configuration refers to, so no second reference scheme is needed.
Other writers may use any string; the importer maps by longest matching prefix.

**Media names.** Files are stored as `media/<n>-<name>.<ext>` with a counter, so two items with the
same file name never collide and the extension (needed to serve the file) is kept. Identical files
referenced twice are stored once.

**Integrity.** Every file has a SHA-256 in the manifest, checked before anything is stored, so a
truncated or edited package is refused whole instead of restored partly.

**Draft by default.** Publishing is something the uploader chooses on the new server, since a
copy on a new server has a new address. `publish=true` is an option for scripts.

**Who can export.** Whoever can edit the story map, the same rule as saving it. Someone who can
only view a published story map cannot download a package of it.

**Unlisted files are ignored.** Refusing them would make tools that keep their own records in the
package unusable; ignoring them is safe because they are never read.

## Interop with storymap-anastom

storymap-anastom already writes a zip for Terraso (`story-map.json`, `media/...`, and extra
records such as `sources.json`) and a loader that pushes it through the API in several steps. The
format above is one it can write directly. Compared with its export today, it would change:

1. Add `manifest.json` with the fields above and the checksum and size of each file it lists.
2. Move each entry of `dataLayers` out of `story-map.json`: write its features as
   `layers/<nnn>/<name>.geojson`, its other settings (`visualizeConfig`, ...) into that layer's
   `layer.json` under `configuration`, and leave `{ "id": <key>, "title": ... }` (plus any
   settings the editor keeps on the entry) in `dataLayers`. List the layer in the manifest's
   `layers`.
3. Keep `media/...` paths as they are. They already are relative paths of files in the zip, which
   is all this format needs; list each in `files`.
4. Keep its extra files; they are ignored.
5. Keep layer ids as they are, including the `<key>-<kind>` names in `onChapterEnter` and
   `onChapterExit`.

Chapters written with a single `media` object need no change. The loader's three steps (add a
story map without layers, upload each layer, update with the layers' ids) are replaced by one
`POST /story-map/import/`.
