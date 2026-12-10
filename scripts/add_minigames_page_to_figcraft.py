"""Add page «10  Мини-игры (редизайн v2)» with the 4 redesigned phone mini-games and 18 Nano Banana icons
into assets-src/figcraft/fgis-redesign.figcraft via figcraft-cli run.
"""
import json
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DOC = ROOT / "assets-src" / "figcraft" / "fgis-redesign.figcraft"
CLI = Path(r"C:\Program Files\ArtCraft\FigCraft\figcraft-cli.exe")
SCR = ROOT / "assets-src" / "ui" / "screens"
ICO = ROOT / "assets-src" / "ui"

SCREENS = [
    ("Раунд 1 · Завал созвонов", SCR / "r1_jira.png"),
    ("Раунд 2 · Капча ФГИС ТП", SCR / "r2_captcha.png"),
    ("Раунд 3 · Подключи серверы", SCR / "r3_patch.png"),
    ("Раунд 4 · Перехвати замечания", SCR / "r4_intercept.png"),
]

ICONS = [
    ("crutch", "Костыль"),
    ("dumpling", "Пельмень"),
    ("mug", "Чашка Макса"),
    ("monitor", "Синий экран"),
    ("leaf", "Подорожник"),
    ("cat", "Кот в худи"),
    ("stamp", "Красная печать"),
    ("printer", "Принтер"),
    ("file", "финал_2.docx"),
    ("patch", "Патч"),
    ("testprod", "Тестовый прод"),
    ("emptyact", "Пустой акт"),
    ("jira_badge", "Jira ФГИС-42"),
    ("calendar_bell", "Созвон Муляжа"),
    ("server_plug", "Кабель RJ45"),
    ("power_bolt", "Питание прода"),
    ("inbox_tray", "Лоток заказчика"),
    ("stamp_alert", "Замечание !"),
]


def main() -> None:
    cmds: list[dict] = [
        {"command": "page.add", "params": {"name": "10  Мини-игры (редизайн v2)"}},
        {
            "command": "text.create",
            "params": {
                "text": "Мини-игры телефона · Редизайн v2 (Nano Banana)",
                "x": 0,
                "y": 0,
                "name": "Заголовок",
                "props": {"fontSize": 36, "fontWeight": 800, "fill": "#1E3650"},
            },
        },
    ]

    # 4 phone screens side-by-side
    for i, (title, img_path) in enumerate(SCREENS):
        x = i * 440
        cmds.append({
            "command": "text.create",
            "params": {
                "text": title,
                "x": x,
                "y": 64,
                "name": f"Подпись {i + 1}",
                "props": {"fontSize": 20, "fontWeight": 800, "fill": "#38596E"},
            },
        })
        cmds.append({
            "command": "image.place",
            "params": {
                "path": str(img_path),
                "x": x,
                "y": 100,
                "width": 390,
                "height": 844,
                "name": title,
            },
        })

    # 18 Nano Banana icons showcase (9 columns x 2 rows)
    cmds.append({
        "command": "text.create",
        "params": {
            "text": "Иконки и стикеры Nano Banana (18 шт., прозрачный RGBA)",
            "x": 0,
            "y": 1004,
            "name": "Заголовок иконок",
            "props": {"fontSize": 28, "fontWeight": 800, "fill": "#1E3650"},
        },
    })
    for idx, (slug, label) in enumerate(ICONS):
        col = idx % 9
        row = idx // 9
        cx = col * 192
        cy = 1064 + row * 210
        cmds.append({
            "command": "frame.create",
            "params": {
                "x": cx,
                "y": cy,
                "width": 172,
                "height": 186,
                "name": f"Карточка · {label}",
                "props": {
                    "fill": "#FFFCF0",
                    "stroke": "#C7D5D9",
                    "strokeWeight": 2,
                    "cornerRadius": 18,
                },
            },
        })
        cmds.append({
            "command": "image.place",
            "params": {
                "path": str(ICO / f"{slug}.png"),
                "x": cx + 26,
                "y": cy + 16,
                "width": 120,
                "height": 120,
                "name": slug,
            },
        })
        cmds.append({
            "command": "text.create",
            "params": {
                "text": label,
                "x": cx + 10,
                "y": cy + 148,
                "width": 152,
                "name": f"Имя · {label}",
                "props": {"fontSize": 15, "fontWeight": 800, "fill": "#233C53"},
            },
        })

    script_path = ROOT / "assets-src" / "ui" / "figcraft_add_page10.json"
    script_path.write_text(json.dumps(cmds, ensure_ascii=False, indent=2), encoding="utf-8")

    res = subprocess.run(
        [
            str(CLI),
            "run",
            str(script_path),
            "--in",
            str(DOC),
            "--out",
            str(DOC),
            "--in-place",
        ],
        capture_output=True,
        text=True,
        encoding="utf-8",
    )
    if res.returncode != 0:
        print("STDOUT:", res.stdout[-1000:])
        print("STDERR:", res.stderr[-1000:])
        raise SystemExit(res.returncode)
    print("Successfully added page 10 to", DOC.name)

    # Render page 10 for visual verification
    preview = ROOT / "assets-src" / "ui" / "figcraft_page10_preview.png"
    r2 = subprocess.run(
        [
            str(CLI),
            "render",
            str(DOC),
            "--page",
            "10  Мини-игры (редизайн v2)",
            "--out",
            str(preview),
        ],
        capture_output=True,
        text=True,
        encoding="utf-8",
    )
    if r2.returncode == 0:
        print("Rendered preview:", preview)
    else:
        print("Render note:", r2.stderr)


if __name__ == "__main__":
    main()
