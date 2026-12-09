# Промпты для генерации недостающих фонов в едином стиле v3

**Единый стиль-референс (прикладывать ко всем генерациям):**
`assets-src/gen_raw/final/lobby_clean.png` (чистая иллюстрация лобби v3) и `concepts/01_main_screen_v3.jpg`

**Общий стиль (v3), добавлять в каждый промпт:**
Crisp, fresh, lively modern 2D vector cartoon style (thick clean dark outlines, flat vibrant-yet-balanced cel-shading, soft rounded shapes), children's adventure cartoon look, 16:9 wide game background, empty scene with no people, no characters, no text, no letters, no logos, no watermark. Same palette and line weight as the reference.

**Куда сохранять результат** (дальше пайплайн подхватывает файлы сам):
`assets-src/gen_raw/final/<имя>.png`, затем `python -I scripts/build_art.py backgrounds && python -I scripts/build_art.py manifest`.

---

## 1. `r1.png` — «Мост Дедлайнов» (раунд 1)
Wide view of an old rope-and-wooden-planks suspension bridge spanning a deep rocky chasm between two green cliffs, wooden signpost at the left end of the bridge, white paper sheets and a red stamp flying in the wind, pale mint sky with round clouds, distant blue mountains. Empty bridge.

## 2. `r2.png` — «Клетка Капчи» (раунд 2)
Interior of a funny medieval dungeon cell inside a sand-coloured cartoon castle: grey stone block walls, a huge iron cage with thick bars standing in the left half, wooden sign on the wall, torch light, purple curtains, slightly menacing but comic.

## 3. `r3.png` — «Зал Деплоя» (раунд 3)
Interior of a castle hall turned into a cartoon server room: rows of blinking server racks with green and red lights along the walls, a giant red button on a stone pedestal in the centre, cables on the floor, big arched window with night sky, comic and cosy.

## 4. `r4.png` — «Логово Муляжа» (раунд 4)
Villain's throne room at the top of the cartoon castle at night: a big chair made of stacked paper folders, mountains of white documents and red stamps, shelves with scroll-like regulation volumes, purple and dark-blue night lighting with warm candle glow, comic and cluttered.

## 5. `map.png` — карта приключения
Top-down tilted view of a cartoon adventure world on a wide meadow: a small village office at the left, a rope bridge over a chasm, a castle with a dungeon tower, a server hall tower, and the villain's tallest tower at the right, a winding sandy path connecting all five places left to right, trees, hills and a river around. No path labels, no text.

## 6. `bush.png` — передний куст для лобби (прозрачный фон)
A single large lush green leafy cartoon bush with detailed rounded leaf clusters and thick dark outlines, seen from the front, bottom edge flat as if standing on the ground, on a fully transparent background (PNG with alpha). Used as the foreground layer the villain peeks out from behind.
