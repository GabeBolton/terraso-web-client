/*
 * Copyright © 2026 Technology Matters
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published
 * by the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
 * GNU Affero General Public License for more details.
 *
 * You should have received a copy of the GNU Affero General Public License
 * along with this program. If not, see https://www.gnu.org/licenses/.
 */

import { setSectionDataLayer } from 'terraso-web-client/storyMap/storyMapUtils';

const events = (dataLayerId, opacity) =>
  ['markers', 'polygons-fill'].map(type => ({
    layer: `${dataLayerId}-${type}`,
    opacity,
    duration: 0,
  }));

const chapterShowing = (primary, ...others) => ({
  id: 'chapter-1',
  dataLayerConfigId: primary,
  onChapterEnter: [primary, ...others].flatMap(id => events(id, 1)),
  onChapterExit: [primary, ...others].flatMap(id => events(id, 0)),
});

const shownLayers = section => section.onChapterEnter.map(e => e.layer);

test('saving the map with the same layer keeps the other layers it shows', () => {
  const chapter = chapterShowing('a', 'b', 'c');

  const saved = setSectionDataLayer('a', events('a', 0.5))(chapter);

  expect(saved.dataLayerConfigId).toBe('a');
  expect(shownLayers(saved)).toEqual([
    'a-markers',
    'a-polygons-fill',
    'b-markers',
    'b-polygons-fill',
    'c-markers',
    'c-polygons-fill',
  ]);
  expect(saved.onChapterEnter[1].opacity).toBe(0.5);
  expect(saved.onChapterExit.map(e => e.opacity)).toEqual([0, 0, 0, 0, 0, 0]);
});

test('choosing another layer replaces only the one the editor shows', () => {
  const saved = setSectionDataLayer(
    'd',
    events('d', 1)
  )(chapterShowing('a', 'b'));

  expect(saved.dataLayerConfigId).toBe('d');
  expect(shownLayers(saved)).toEqual([
    'd-markers',
    'd-polygons-fill',
    'b-markers',
    'b-polygons-fill',
  ]);
});

test('choosing a layer the chapter already shows does not show it twice', () => {
  const saved = setSectionDataLayer(
    'b',
    events('b', 1)
  )(chapterShowing('a', 'b'));

  expect(shownLayers(saved)).toEqual(['b-markers', 'b-polygons-fill']);
});

test('removing the layer keeps the other layers the chapter shows', () => {
  const saved = setSectionDataLayer(undefined, [])(chapterShowing('a', 'b'));

  expect(saved.dataLayerConfigId).toBeUndefined();
  expect(shownLayers(saved)).toEqual(['b-markers', 'b-polygons-fill']);
});

test('a section with no layers gets the one chosen', () => {
  const saved = setSectionDataLayer('a', events('a', 1))({ id: 'title' });

  expect(shownLayers(saved)).toEqual(['a-markers', 'a-polygons-fill']);
  expect(saved.onChapterExit.map(e => e.opacity)).toEqual([0, 0]);
});
