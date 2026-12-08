import os
from pathlib import Path

ROOT = Path(r"c:\Users\Андрей\Downloads\Корпоратив")
SVG_DIR = ROOT / "assets-src" / "svg" / "characters"
FIG_DIR = ROOT / "assets-src" / "figcraft" / "characters"
OUT_DIR = ROOT / "concepts" / "characters"

for d in (SVG_DIR, FIG_DIR, OUT_DIR):
    d.mkdir(parents=True, exist_ok=True)

OUTLINE = "#231F20"


def draw_teacup(x: float, y: float, scale: float = 1.0) -> str:
    return f"""
    <g transform="translate({x:.1f},{y:.1f}) scale({scale:.2f})">
      <path d="M 16 4 C 24 4, 24 16, 15 16" fill="none" stroke="{OUTLINE}" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M -14 0 L 16 0 L 13 18 C 11 23, -11 23, -13 18 Z" fill="#FFFFFF" stroke="{OUTLINE}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M 5 2 L 13 2 L 11 17 C 9 20, 4 21, 2 21 Z" fill="#DFE7F0"/>
      <ellipse cx="1" cy="0" rx="15" ry="3.5" fill="#E8EEF5" stroke="{OUTLINE}" stroke-width="2.6"/>
      <ellipse cx="1" cy="0.5" rx="11" ry="1.8" fill="#8C5A3C"/>
      <path d="M -5 -7 Q -7 -13, -3 -17 M 4 -8 Q 2 -14, 6 -18" fill="none" stroke="#9AA8B8" stroke-width="2" stroke-linecap="round" opacity="0.75"/>
    </g>"""


def draw_hair_back(char_id: str, hc: str, hs: str) -> str:
    if char_id == "irina":
        return f"""
        <path d="M -46 -12 C -58 25, -62 72, -46 104 C -36 112, -26 98, -22 86 L 22 86 C 26 98, 36 112, 46 104 C 62 72, 58 25, 46 -12 C 36 -54, -36 -54, -46 -12 Z"
              fill="{hs}" stroke="{OUTLINE}" stroke-width="4" stroke-linejoin="round"/>
        """
    if char_id == "tatyana":
        return f"""
        <circle cx="0" cy="-42" r="22" fill="{hc}" stroke="{OUTLINE}" stroke-width="4"/>
        <path d="M -16 -46 Q 0 -56, 16 -46" fill="none" stroke="{hs}" stroke-width="3" stroke-linecap="round"/>
        """
    return ""


def draw_hair_front(char_id: str, hc: str, hh: str) -> str:
    if char_id == "lesha":
        # Fluffy dark-brown wavy curtain-parted hair
        return f"""
        <path d="M -40 -14 C -46 -46, -24 -64, 0 -60 C 26 -64, 48 -46, 40 -14
                 C 35 -26, 22 -34, 6 -34 C 2 -28, -2 -28, -6 -34 C -22 -34, -35 -26, -40 -14 Z"
              fill="{hc}" stroke="{OUTLINE}" stroke-width="4" stroke-linejoin="round"/>
        <path d="M -26 -46 Q -12 -52, -3 -42 M 6 -43 Q 18 -52, 28 -44"
              fill="none" stroke="{hh}" stroke-width="3.5" stroke-linecap="round"/>
        """
    if char_id == "denis":
        # Light-brown hair swept to the side with cool volume
        return f"""
        <path d="M -39 -14 C -44 -48, -22 -64, 8 -60 C 34 -56, 45 -38, 39 -14
                 C 32 -28, 16 -32, -8 -28 C -22 -26, -32 -24, -39 -14 Z"
              fill="{hc}" stroke="{OUTLINE}" stroke-width="4" stroke-linejoin="round"/>
        <path d="M -28 -42 Q -4 -54, 24 -42" fill="none" stroke="{hh}" stroke-width="3.5" stroke-linecap="round"/>
        """
    if char_id == "dima":
        # Golden-brown medium-short swept side-parted hair
        return f"""
        <path d="M -39 -15 C -43 -46, -20 -62, 6 -58 C 32 -55, 44 -36, 39 -14
                 C 32 -26, 18 -34, 2 -32 C -14 -30, -28 -28, -39 -15 Z"
              fill="{hc}" stroke="{OUTLINE}" stroke-width="4" stroke-linejoin="round"/>
        <path d="M -24 -44 Q 0 -52, 22 -42 M -16 -35 Q 2 -40, 16 -36"
              fill="none" stroke="{hh}" stroke-width="3" stroke-linecap="round"/>
        """
    if char_id == "irina":
        # Flowing wavy blonde top & framing strands
        return f"""
        <path d="M -42 -10 C -44 -46, -22 -60, 4 -58 C 30 -56, 46 -38, 42 -8
                 C 46 20, 48 56, 36 88 C 28 72, 30 32, 30 4 C 26 -24, 14 -34, 4 -36
                 C -12 -32, -28 -22, -30 4 C -30 34, -28 72, -36 88 C -48 56, -46 20, -42 -10 Z"
              fill="{hc}" stroke="{OUTLINE}" stroke-width="4" stroke-linejoin="round"/>
        <path d="M -26 -42 Q 0 -52, 24 -40 M -36 18 Q -32 42, -38 64 M 36 18 Q 32 42, 38 64"
              fill="none" stroke="{hh}" stroke-width="3.2" stroke-linecap="round"/>
        """
    if char_id == "andrey":
        # Messy light-brown hair swept across forehead
        return f"""
        <path d="M -40 -14 C -45 -44, -24 -60, 2 -58 C 28 -56, 44 -40, 40 -14
                 C 32 -26, 20 -30, 10 -24 C 4 -32, -6 -22, -14 -26 C -22 -20, -32 -26, -40 -14 Z"
              fill="{hc}" stroke="{OUTLINE}" stroke-width="4" stroke-linejoin="round"/>
        <path d="M -24 -44 Q 0 -50, 22 -40" fill="none" stroke="{hh}" stroke-width="3.2" stroke-linecap="round"/>
        """
    if char_id == "tatyana":
        # Sleek dark hair pulled back neatly
        return f"""
        <path d="M -38 -12 C -40 -44, -20 -56, 0 -56 C 20 -56, 40 -44, 38 -12
                 C 32 -30, 18 -38, 0 -38 C -18 -38, -32 -30, -38 -12 Z"
              fill="{hc}" stroke="{OUTLINE}" stroke-width="4" stroke-linejoin="round"/>
        <path d="M -20 -44 Q 0 -50, 20 -44" fill="none" stroke="{hh}" stroke-width="2.8" stroke-linecap="round"/>
        """
    if char_id == "maks":
        # Straight ash-brown hair with forward bangs/fringe
        return f"""
        <path d="M -39 -16 C -42 -48, -22 -60, 0 -60 C 22 -60, 42 -48, 39 -16
                 L 31 -24 L 24 -17 L 14 -25 L 4 -17 L -8 -25 L -18 -17 L -29 -24 Z"
              fill="{hc}" stroke="{OUTLINE}" stroke-width="4" stroke-linejoin="round"/>
        <path d="M -22 -44 Q 0 -52, 22 -44" fill="none" stroke="{hh}" stroke-width="3" stroke-linecap="round"/>
        """
    return ""


def draw_facial_hair(char_id: str) -> str:
    if char_id == "andrey":
        return f"""
        <path d="M -33 2 C -34 26, -18 42, 0 43 C 18 42, 34 26, 33 2
                 C 29 14, 22 22, 14 24 C 8 18, -8 18, -14 24 C -22 22, -29 14, -33 2 Z"
              fill="#4A3425" stroke="{OUTLINE}" stroke-width="3" stroke-linejoin="round"/>
        <path d="M -14 17 Q 0 11, 14 17 Q 0 21, -14 17 Z" fill="#4A3425" stroke="{OUTLINE}" stroke-width="2.2"/>
        """
    if char_id == "dima":
        return f"""
        <path d="M -28 12 C -26 30, -14 40, 0 40 C 14 40, 26 30, 28 12
                 C 22 24, 12 31, 0 31 C -12 31, -22 24, -28 12 Z"
              fill="#A68763" opacity="0.55"/>
        <path d="M -11 16 Q 0 13, 11 16" fill="none" stroke="#8C6E4D" stroke-width="3" stroke-linecap="round" opacity="0.7"/>
        """
    if char_id == "denis":
        return f"""
        <path d="M -12 31 C -8 39, 8 39, 12 31 C 6 34, -6 34, -12 31 Z"
              fill="#7A5B40" opacity="0.65"/>
        """
    return ""


def draw_glasses(char_id: str) -> str:
    if char_id == "denis":
        # Stylish rectangular amber/brown-tinted sunglasses
        return f"""
        <g>
          <rect x="-32" y="-15" width="27" height="17" rx="4" fill="#B56E32" fill-opacity="0.78" stroke="#3A3F4B" stroke-width="2.8"/>
          <rect x="5" y="-15" width="27" height="17" rx="4" fill="#B56E32" fill-opacity="0.78" stroke="#3A3F4B" stroke-width="2.8"/>
          <line x1="-5" y1="-8" x2="5" y2="-8" stroke="#3A3F4B" stroke-width="2.8"/>
          <line x1="-38" y1="-10" x2="-32" y2="-10" stroke="#3A3F4B" stroke-width="2.8"/>
          <line x1="32" y1="-10" x2="38" y2="-10" stroke="#3A3F4B" stroke-width="2.8"/>
          <line x1="-27" y1="-11" x2="-19" y2="-3" stroke="#FFE3C2" stroke-width="2.4" stroke-linecap="round" opacity="0.7"/>
          <line x1="10" y1="-11" x2="18" y2="-3" stroke="#FFE3C2" stroke-width="2.4" stroke-linecap="round" opacity="0.7"/>
        </g>
        """
    if char_id == "andrey":
        # Large stylish round dark-rimmed glasses
        return f"""
        <g>
          <circle cx="-17" cy="-6" r="14.5" fill="#E8F4FF" fill-opacity="0.22" stroke="#22252C" stroke-width="3.4"/>
          <circle cx="17" cy="-6" r="14.5" fill="#E8F4FF" fill-opacity="0.22" stroke="#22252C" stroke-width="3.4"/>
          <path d="M -2.5 -7 Q 0 -10, 2.5 -7" fill="none" stroke="#22252C" stroke-width="3.2"/>
          <line x1="-38" y1="-8" x2="-31.5" y2="-7" stroke="#22252C" stroke-width="3.2"/>
          <line x1="31.5" y1="-7" x2="38" y2="-8" stroke="#22252C" stroke-width="3.2"/>
          <path d="M -24 -12 Q -21 -15, -17 -14" fill="none" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round" opacity="0.85"/>
          <path d="M 10 -12 Q 13 -15, 17 -14" fill="none" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round" opacity="0.85"/>
        </g>
        """
    return ""


def draw_face_expression(pose: str, female: bool, char_id: str) -> str:
    # Eyes
    if pose == "panic":
        eyes = f"""
        <ellipse cx="-16" cy="-7" rx="8.5" ry="10" fill="#FFFFFF" stroke="{OUTLINE}" stroke-width="2.8"/>
        <ellipse cx="16" cy="-7" rx="8.5" ry="10" fill="#FFFFFF" stroke="{OUTLINE}" stroke-width="2.8"/>
        <circle cx="-16" cy="-6" r="2.6" fill="{OUTLINE}"/>
        <circle cx="16" cy="-6" r="2.6" fill="{OUTLINE}"/>
        <path d="M -26 -21 Q -16 -27, -7 -21" fill="none" stroke="{OUTLINE}" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M 7 -21 Q 16 -27, 26 -21" fill="none" stroke="{OUTLINE}" stroke-width="3.2" stroke-linecap="round"/>
        """
        mouth = f"""
        <ellipse cx="0" cy="23" rx="11" ry="12" fill="#7A1D24" stroke="{OUTLINE}" stroke-width="3"/>
        <path d="M -7 29 Q 0 24, 7 29" fill="#E3656E"/>
        """
    elif pose == "decide":
        eyes = f"""
        <ellipse cx="-16" cy="-7" rx="7" ry="7.5" fill="#FFFFFF" stroke="{OUTLINE}" stroke-width="2.8"/>
        <ellipse cx="16" cy="-7" rx="7" ry="7.5" fill="#FFFFFF" stroke="{OUTLINE}" stroke-width="2.8"/>
        <circle cx="-14" cy="-7" r="3.6" fill="{OUTLINE}"/>
        <circle cx="18" cy="-7" r="3.6" fill="{OUTLINE}"/>
        <circle cx="-15.5" cy="-9" r="1.3" fill="#FFFFFF"/>
        <circle cx="16.5" cy="-9" r="1.3" fill="#FFFFFF"/>
        <path d="M -25 -19 L -7 -16" fill="none" stroke="{OUTLINE}" stroke-width="3.4" stroke-linecap="round"/>
        <path d="M 7 -19 Q 16 -23, 25 -18" fill="none" stroke="{OUTLINE}" stroke-width="3.4" stroke-linecap="round"/>
        """
        mouth = f"""
        <path d="M -10 21 Q 2 25, 13 18" fill="none" stroke="{OUTLINE}" stroke-width="3.2" stroke-linecap="round"/>
        """
    elif pose == "victory":
        eyes = f"""
        <path d="M -23 -7 Q -16 -15, -9 -7" fill="none" stroke="{OUTLINE}" stroke-width="3.6" stroke-linecap="round"/>
        <path d="M 9 -7 Q 16 -15, 23 -7" fill="none" stroke="{OUTLINE}" stroke-width="3.6" stroke-linecap="round"/>
        <path d="M -25 -20 Q -16 -25, -7 -20" fill="none" stroke="{OUTLINE}" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M 7 -20 Q 16 -25, 25 -20" fill="none" stroke="{OUTLINE}" stroke-width="3.2" stroke-linecap="round"/>
        """
        mouth = f"""
        <path d="M -14 16 Q 0 34, 14 16 Z" fill="#FFFFFF" stroke="{OUTLINE}" stroke-width="3" stroke-linejoin="round"/>
        <path d="M -10 22 Q 0 29, 10 22" fill="#E3656E"/>
        """
    else:
        # idle ("ПРИВЕТ!")
        if char_id == "maks":
            # Chill deadpan confident look
            eyes = f"""
            <ellipse cx="-16" cy="-6" rx="6.5" ry="6.5" fill="#FFFFFF" stroke="{OUTLINE}" stroke-width="2.6"/>
            <ellipse cx="16" cy="-6" rx="6.5" ry="6.5" fill="#FFFFFF" stroke="{OUTLINE}" stroke-width="2.6"/>
            <circle cx="-16" cy="-6" r="3.4" fill="{OUTLINE}"/>
            <circle cx="16" cy="-6" r="3.4" fill="{OUTLINE}"/>
            <circle cx="-17.5" cy="-7.8" r="1.2" fill="#FFFFFF"/>
            <circle cx="14.5" cy="-7.8" r="1.2" fill="#FFFFFF"/>
            <path d="M -24 -16 L -8 -16" fill="none" stroke="{OUTLINE}" stroke-width="3.4" stroke-linecap="round"/>
            <path d="M 8 -16 L 24 -16" fill="none" stroke="{OUTLINE}" stroke-width="3.4" stroke-linecap="round"/>
            """
            mouth = f"""
            <path d="M -10 21 Q 0 24, 11 20" fill="none" stroke="{OUTLINE}" stroke-width="3.2" stroke-linecap="round"/>
            """
        else:
            eyes = f"""
            <ellipse cx="-16" cy="-6" rx="6.8" ry="7.8" fill="#FFFFFF" stroke="{OUTLINE}" stroke-width="2.6"/>
            <ellipse cx="16" cy="-6" rx="6.8" ry="7.8" fill="#FFFFFF" stroke="{OUTLINE}" stroke-width="2.6"/>
            <circle cx="-15.5" cy="-6" r="3.6" fill="{OUTLINE}"/>
            <circle cx="15.5" cy="-6" r="3.6" fill="{OUTLINE}"/>
            <circle cx="-17" cy="-8" r="1.3" fill="#FFFFFF"/>
            <circle cx="14" cy="-8" r="1.3" fill="#FFFFFF"/>
            <path d="M -24 -18 Q -16 -22, -8 -18" fill="none" stroke="{OUTLINE}" stroke-width="3.2" stroke-linecap="round"/>
            <path d="M 8 -18 Q 16 -22, 24 -18" fill="none" stroke="{OUTLINE}" stroke-width="3.2" stroke-linecap="round"/>
            """
            mouth = f"""
            <path d="M -13 17 Q 0 29, 13 17 Z" fill="#FFFFFF" stroke="{OUTLINE}" stroke-width="2.8" stroke-linejoin="round"/>
            """

    lashes = ""
    blush = ""
    if female:
        if pose != "victory":
            lashes = f"""
            <path d="M -23 -10 L -27 -13 M 23 -10 L 27 -13" stroke="{OUTLINE}" stroke-width="2.4" stroke-linecap="round"/>
            """
        blush = """
        <ellipse cx="-24" cy="9" rx="6.5" ry="3.5" fill="#F28B82" opacity="0.45"/>
        <ellipse cx="24" cy="9" rx="6.5" ry="3.5" fill="#F28B82" opacity="0.45"/>
        """

    nose = f'<path d="M -1 2 C 2 7, 3 10, -2 11" fill="none" stroke="{OUTLINE}" stroke-width="2.5" stroke-linecap="round"/>'
    mole = '<circle cx="-18" cy="14" r="1.8" fill="#4A3425"/>' if char_id == "lesha" else ""
    return blush + eyes + lashes + nose + mole + mouth


def draw_torso_details(char_id: str, c: dict) -> str:
    if char_id == "lesha":
        # Beige polo collar + placket
        return f"""
        <path d="M -18 54 L -8 72 L 0 64 L 8 72 L 18 54" fill="{c['top_shade']}" stroke="{OUTLINE}" stroke-width="3" stroke-linejoin="round"/>
        <line x1="0" y1="64" x2="0" y2="90" stroke="{OUTLINE}" stroke-width="2.6"/>
        <circle cx="0" cy="74" r="2.2" fill="{OUTLINE}"/>
        <circle cx="0" cy="84" r="2.2" fill="{OUTLINE}"/>
        """
    if char_id == "denis":
        # White zip-up track jacket over olive-brown t-shirt + bold black lettering blocks
        return f"""
        <path d="M -17 55 L 17 55 L 15 168 L -15 168 Z" fill="#6B644D" stroke="{OUTLINE}" stroke-width="3"/>
        <path d="M -24 54 L -16 74 L -15 168 L -42 168 L -44 64 Z" fill="{c['top']}" stroke="{OUTLINE}" stroke-width="3.2" stroke-linejoin="round"/>
        <path d="M 24 54 L 16 74 L 15 168 L 42 168 L 44 64 Z" fill="{c['top']}" stroke="{OUTLINE}" stroke-width="3.2" stroke-linejoin="round"/>
        <rect x="-38" y="96" width="18" height="22" rx="2" fill="#1F232A"/>
        <rect x="20" y="96" width="18" height="22" rx="2" fill="#1F232A"/>
        <ellipse cx="27" cy="76" rx="8" ry="4.5" fill="none" stroke="#1F232A" stroke-width="2.2"/>
        <rect x="-36" y="128" width="14" height="26" rx="2" fill="#3B404B"/>
        <rect x="22" y="128" width="14" height="26" rx="2" fill="#3B404B"/>
        """
    if char_id == "dima":
        # Crisp white button-up shirt with open collar
        return f"""
        <path d="M -18 54 L -8 76 L 0 66 L 8 76 L 18 54" fill="#E8EEF5" stroke="{OUTLINE}" stroke-width="3" stroke-linejoin="round"/>
        <line x1="0" y1="66" x2="0" y2="168" stroke="#BAC7D6" stroke-width="2.6"/>
        <circle cx="0" cy="86" r="2.1" fill="#8C9CAD"/>
        <circle cx="0" cy="108" r="2.1" fill="#8C9CAD"/>
        <circle cx="0" cy="130" r="2.1" fill="#8C9CAD"/>
        """
    if char_id == "irina":
        # Crimson knit sweater ribbed collar + subtle vertical knit lines
        return f"""
        <path d="M -20 55 Q 0 69, 20 55" fill="none" stroke="{OUTLINE}" stroke-width="3.4"/>
        <line x1="-22" y1="74" x2="-22" y2="160" stroke="{c['top_shade']}" stroke-width="2.4" opacity="0.6"/>
        <line x1="0" y1="74" x2="0" y2="160" stroke="{c['top_shade']}" stroke-width="2.4" opacity="0.6"/>
        <line x1="22" y1="74" x2="22" y2="160" stroke="{c['top_shade']}" stroke-width="2.4" opacity="0.6"/>
        <rect x="-40" y="156" width="80" height="12" rx="4" fill="{c['top_shade']}" stroke="{OUTLINE}" stroke-width="3"/>
        """
    if char_id == "andrey":
        # Olive crewneck sweatshirt collar & hem
        return f"""
        <path d="M -21 54 Q 0 70, 21 54" fill="none" stroke="{OUTLINE}" stroke-width="3.6"/>
        <path d="M -18 57 Q 0 68, 18 57" fill="none" stroke="{c['top_shade']}" stroke-width="3"/>
        <rect x="-44" y="156" width="88" height="12" rx="4" fill="{c['top_shade']}" stroke="{OUTLINE}" stroke-width="3"/>
        """
    if char_id == "tatyana":
        # Brown t-shirt + light-cream crossbody bag strap
        return f"""
        <path d="M -19 54 Q 0 67, 19 54" fill="none" stroke="{OUTLINE}" stroke-width="3.2"/>
        <path d="M 18 55 L 26 55 L -28 168 L -36 168 Z" fill="#EFE2A8" stroke="{OUTLINE}" stroke-width="2.8" stroke-linejoin="round"/>
        """
    if char_id == "maks":
        # Fitted black t-shirt
        return f"""
        <path d="M -20 54 Q 0 67, 20 54" fill="none" stroke="#474E5D" stroke-width="3.2"/>
        <path d="M -24 94 Q 0 100, 24 94" fill="none" stroke="#353A45" stroke-width="2.5" opacity="0.7"/>
        """
    return ""


def draw_character(c: dict, cx: float, cy: float, pose: str = "idle", scale: float = 1.0) -> str:
    cid = c["id"]
    skin = c["skin"]
    skin_s = c["skin_shade"]
    top = c["top"]
    top_s = c["top_shade"]
    pants = c["pants"]
    shoe = c["shoe"]
    female = c.get("female", False)
    short_sleeve = c.get("short_sleeve", False)
    torso_w = 40 if female else 45
    if cid == "maks":
        torso_w = 48

    jump_y = -24 if pose == "victory" else 0
    shadow_rx = 42 if pose == "victory" else 56

    # Legs + solid pelvis block (no white triangle gap!)
    pelvis = f'<rect x="-31" y="158" width="62" height="28" rx="10" fill="{pants}" stroke="{OUTLINE}" stroke-width="4"/>'
    if pose == "victory":
        legs = f"""
        {pelvis}
        <path d="M -29 166 L -38 242 L -20 248 L -4 178 Z" fill="{pants}" stroke="{OUTLINE}" stroke-width="4" stroke-linejoin="round"/>
        <path d="M 29 166 L 46 218 L 28 248 L 14 238 L 24 214 L 4 178 Z" fill="{pants}" stroke="{OUTLINE}" stroke-width="4" stroke-linejoin="round"/>
        <ellipse cx="-32" cy="252" rx="22" ry="11" fill="{shoe}" stroke="{OUTLINE}" stroke-width="3.8"/>
        <ellipse cx="22" cy="248" rx="21" ry="11" fill="{shoe}" stroke="{OUTLINE}" stroke-width="3.8"/>
        """
    elif pose == "panic":
        legs = f"""
        {pelvis}
        <path d="M -30 166 L -40 264 L -16 264 L -4 178 Z" fill="{pants}" stroke="{OUTLINE}" stroke-width="4" stroke-linejoin="round"/>
        <path d="M 30 166 L 40 264 L 16 264 L 4 178 Z" fill="{pants}" stroke="{OUTLINE}" stroke-width="4" stroke-linejoin="round"/>
        <path d="M -52 272 C -52 258, -14 258, -14 272 Z" fill="{shoe}" stroke="{OUTLINE}" stroke-width="3.8" stroke-linejoin="round"/>
        <path d="M 14 272 C 14 258, 52 258, 52 272 Z" fill="{shoe}" stroke="{OUTLINE}" stroke-width="3.8" stroke-linejoin="round"/>
        """
    else:
        legs = f"""
        {pelvis}
        <path d="M -30 166 L -32 266 L -10 266 L -3 178 Z" fill="{pants}" stroke="{OUTLINE}" stroke-width="4" stroke-linejoin="round"/>
        <path d="M 30 166 L 32 266 L 10 266 L 3 178 Z" fill="{pants}" stroke="{OUTLINE}" stroke-width="4" stroke-linejoin="round"/>
        <path d="M -46 274 C -46 260, -8 260, -8 274 Z" fill="{shoe}" stroke="{OUTLINE}" stroke-width="3.8" stroke-linejoin="round"/>
        <path d="M 8 274 C 8 260, 46 260, 46 274 Z" fill="{shoe}" stroke="{OUTLINE}" stroke-width="3.8" stroke-linejoin="round"/>
        """

    arm_fill = skin if short_sleeve else top
    # Arms
    if pose == "panic":
        left_arm = f"""
        <path d="M -{torso_w} 68 C -78 72, -74 28, -42 12" fill="none" stroke="{OUTLINE}" stroke-width="24" stroke-linecap="round"/>
        <path d="M -{torso_w} 68 C -78 72, -74 28, -42 12" fill="none" stroke="{arm_fill}" stroke-width="16" stroke-linecap="round"/>
        <circle cx="-41" cy="11" r="11" fill="{skin}" stroke="{OUTLINE}" stroke-width="3.4"/>
        """
        right_arm = f"""
        <path d="M {torso_w} 68 C 78 72, 74 28, 42 12" fill="none" stroke="{OUTLINE}" stroke-width="24" stroke-linecap="round"/>
        <path d="M {torso_w} 68 C 78 72, 74 28, 42 12" fill="none" stroke="{arm_fill}" stroke-width="16" stroke-linecap="round"/>
        <circle cx="41" cy="11" r="11" fill="{skin}" stroke="{OUTLINE}" stroke-width="3.4"/>
        """
    elif pose == "decide":
        left_arm = f"""
        <path d="M -{torso_w} 68 C -66 96, -56 128, -32 132" fill="none" stroke="{OUTLINE}" stroke-width="24" stroke-linecap="round"/>
        <path d="M -{torso_w} 68 C -66 96, -56 128, -32 132" fill="none" stroke="{arm_fill}" stroke-width="16" stroke-linecap="round"/>
        <circle cx="-30" cy="132" r="10.5" fill="{skin}" stroke="{OUTLINE}" stroke-width="3.4"/>
        """
        right_arm = f"""
        <path d="M {torso_w} 68 C 72 64, 82 36, 76 14" fill="none" stroke="{OUTLINE}" stroke-width="24" stroke-linecap="round"/>
        <path d="M {torso_w} 68 C 72 64, 82 36, 76 14" fill="none" stroke="{arm_fill}" stroke-width="16" stroke-linecap="round"/>
        <circle cx="76" cy="12" r="11" fill="{skin}" stroke="{OUTLINE}" stroke-width="3.4"/>
        <!-- Glowing idea lightbulb above hand -->
        <g transform="translate(76,-22)">
          <circle cx="0" cy="0" r="13" fill="#FFE066" stroke="{OUTLINE}" stroke-width="3"/>
          <rect x="-5" y="11" width="10" height="6" rx="2" fill="#B8C2CC" stroke="{OUTLINE}" stroke-width="2.4"/>
          <path d="M 0 -20 L 0 -16 M -17 -11 L -13 -8 M 17 -11 L 13 -8" stroke="#F59F00" stroke-width="3" stroke-linecap="round"/>
        </g>
        """
    elif pose == "victory":
        left_arm = f"""
        <path d="M -{torso_w} 68 C -72 44, -84 12, -74 -20" fill="none" stroke="{OUTLINE}" stroke-width="24" stroke-linecap="round"/>
        <path d="M -{torso_w} 68 C -72 44, -84 12, -74 -20" fill="none" stroke="{arm_fill}" stroke-width="16" stroke-linecap="round"/>
        <circle cx="-74" cy="-22" r="11" fill="{skin}" stroke="{OUTLINE}" stroke-width="3.4"/>
        """
        right_arm = f"""
        <path d="M {torso_w} 68 C 72 44, 84 12, 74 -20" fill="none" stroke="{OUTLINE}" stroke-width="24" stroke-linecap="round"/>
        <path d="M {torso_w} 68 C 72 44, 84 12, 74 -20" fill="none" stroke="{arm_fill}" stroke-width="16" stroke-linecap="round"/>
        <circle cx="74" cy="-22" r="11" fill="{skin}" stroke="{OUTLINE}" stroke-width="3.4"/>
        """
    else:
        # idle ("ПРИВЕТ!") — right arm waving (or holding teacup for Maks!)
        left_arm = f"""
        <path d="M -{torso_w} 68 C -60 100, -58 134, -52 156" fill="none" stroke="{OUTLINE}" stroke-width="24" stroke-linecap="round"/>
        <path d="M -{torso_w} 68 C -60 100, -58 134, -52 156" fill="none" stroke="{arm_fill}" stroke-width="16" stroke-linecap="round"/>
        <circle cx="-52" cy="158" r="10.5" fill="{skin}" stroke="{OUTLINE}" stroke-width="3.4"/>
        """
        if cid == "maks":
            right_arm = f"""
            <path d="M {torso_w} 68 C 66 96, 62 122, 34 120" fill="none" stroke="{OUTLINE}" stroke-width="24" stroke-linecap="round"/>
            <path d="M {torso_w} 68 C 66 96, 62 122, 34 120" fill="none" stroke="{arm_fill}" stroke-width="16" stroke-linecap="round"/>
            <circle cx="32" cy="120" r="10.5" fill="{skin}" stroke="{OUTLINE}" stroke-width="3.4"/>
            """
        else:
            right_arm = f"""
            <path d="M {torso_w} 68 C 76 62, 86 34, 78 6" fill="none" stroke="{OUTLINE}" stroke-width="24" stroke-linecap="round"/>
            <path d="M {torso_w} 68 C 76 62, 86 34, 78 6" fill="none" stroke="{arm_fill}" stroke-width="16" stroke-linecap="round"/>
            <circle cx="78" cy="4" r="11.5" fill="{skin}" stroke="{OUTLINE}" stroke-width="3.4"/>
            """

    # Natural short-sleeve cuffs
    sleeves = ""
    if short_sleeve:
        sleeves = f"""
        <path d="M -{torso_w - 6} 56 L -{torso_w + 15} 70 L -{torso_w + 9} 96 L -{torso_w - 4} 90 Z" fill="{top}" stroke="{OUTLINE}" stroke-width="3.6" stroke-linejoin="round"/>
        <path d="M {torso_w - 6} 56 L {torso_w + 15} 70 L {torso_w + 9} 96 L {torso_w - 4} 90 Z" fill="{top}" stroke="{OUTLINE}" stroke-width="3.6" stroke-linejoin="round"/>
        """

    # Watch / Smartband on left wrist (idle/decide)
    wrist_acc = ""
    if cid == "lesha" and pose == "idle":
        wrist_acc = f'<rect x="-61" y="138" width="16" height="9" rx="3" fill="#C4CDD8" stroke="{OUTLINE}" stroke-width="2.4"/>'
    elif cid == "dima" and pose == "idle":
        wrist_acc = f'<rect x="-61" y="138" width="16" height="9" rx="3" fill="#2A2F3A" stroke="{OUTLINE}" stroke-width="2.4"/>'

    # Ear accessories
    ear_acc = ""
    if cid == "andrey":
        ear_acc = f"""
        <rect x="-44" y="-3" width="5.5" height="14" rx="2.5" fill="#FFFFFF" stroke="{OUTLINE}" stroke-width="2"/>
        <circle cx="-41" cy="-2" r="3.5" fill="#FFFFFF" stroke="{OUTLINE}" stroke-width="2"/>
        """
    elif cid == "tatyana":
        ear_acc = f"""
        <circle cx="-40" cy="11" r="5" fill="none" stroke="#E8C76A" stroke-width="2.6"/>
        <circle cx="40" cy="11" r="5" fill="none" stroke="#E8C76A" stroke-width="2.6"/>
        """

    # Maks's signature teacup!
    prop = ""
    if cid == "maks":
        if pose == "idle":
            prop = draw_teacup(26, 108, 1.0)
        elif pose == "victory":
            prop = draw_teacup(74, -44, 1.0)
        elif pose == "decide":
            prop = draw_teacup(-30, 120, 0.95)
        elif pose == "panic":
            prop = draw_teacup(58, -10, 0.9)

    torso_path = (
        f"M -{torso_w} 66 C -{torso_w} 54, -22 52, 0 52 C 22 52, {torso_w} 54, {torso_w} 66 "
        f"L {torso_w - 3} 168 L -{torso_w - 3} 168 Z"
    )

    return f"""
    <g transform="translate({cx:.1f},{cy:.1f}) scale({scale:.3f})">
      <!-- Ground shadow -->
      <ellipse cx="0" cy="276" rx="{shadow_rx}" ry="10" fill="#D5D0C3"/>
      <g transform="translate(0,{jump_y})">
        {draw_hair_back(cid, c['hair'], c['hair_shade'])}
        {legs}
        {left_arm}
        {right_arm}
        <!-- Torso -->
        <path d="{torso_path}" fill="{top}" stroke="{OUTLINE}" stroke-width="4" stroke-linejoin="round"/>
        {sleeves}
        {draw_torso_details(cid, c)}
        {wrist_acc}
        <!-- Neck -->
        <rect x="-12" y="34" width="24" height="24" rx="8" fill="{skin_s}" stroke="{OUTLINE}" stroke-width="3.6"/>
        <!-- Ears -->
        <ellipse cx="-38" cy="1" rx="8" ry="11" fill="{skin}" stroke="{OUTLINE}" stroke-width="3.6"/>
        <ellipse cx="38" cy="1" rx="8" ry="11" fill="{skin}" stroke="{OUTLINE}" stroke-width="3.6"/>
        {ear_acc}
        <!-- Head -->
        <rect x="-38" y="-44" width="76" height="86" rx="34" fill="{skin}" stroke="{OUTLINE}" stroke-width="4"/>
        <!-- Soft chin shading -->
        <path d="M -30 22 C -20 38, 20 38, 30 22 C 20 33, -20 33, -30 22 Z" fill="{skin_s}" opacity="0.5"/>
        {draw_facial_hair(cid)}
        {draw_face_expression(pose, female, cid)}
        {draw_glasses(cid)}
        {draw_hair_front(cid, c['hair'], c['hair_hi'])}
        {prop}
      </g>
    </g>
    """


CHARACTERS = [
    {
        "id": "lesha",
        "file": "05_character_lesha",
        "name": "ЛЁША МУШКАРЕВ",
        "short": "ЛЁША",
        "skin": "#F4C9A8",
        "skin_shade": "#DFA982",
        "hair": "#3B261D",
        "hair_hi": "#5A3D30",
        "hair_shade": "#2A1A13",
        "top": "#E7DEC9",
        "top_shade": "#CFC3AA",
        "pants": "#253247",
        "shoe": "#F7F8FA",
        "short_sleeve": True,
        "female": False,
    },
    {
        "id": "denis",
        "file": "06_character_denis",
        "name": "ДЕНИС РУКОСУЕВ",
        "short": "ДЕНИС",
        "skin": "#F5CEB0",
        "skin_shade": "#DEB08E",
        "hair": "#7A5B40",
        "hair_hi": "#9A7758",
        "hair_shade": "#5C432D",
        "top": "#EFECE4",
        "top_shade": "#D4CFC3",
        "pants": "#2A2D34",
        "shoe": "#EAECEF",
        "short_sleeve": False,
        "female": False,
    },
    {
        "id": "dima",
        "file": "07_character_dima",
        "name": "ДИМА ГОДВАН",
        "short": "ДИМА",
        "skin": "#F3C8A6",
        "skin_shade": "#DCAA84",
        "hair": "#A68356",
        "hair_hi": "#C7A474",
        "hair_shade": "#82643E",
        "top": "#F8FAFC",
        "top_shade": "#DCE4EE",
        "pants": "#2C3E57",
        "shoe": "#F5F7FA",
        "short_sleeve": False,
        "female": False,
    },
    {
        "id": "irina",
        "file": "08_character_irina",
        "name": "ИРИНА ЮРЬЕВНА",
        "short": "ИРИНА ЮРЬЕВНА",
        "skin": "#F7CFB4",
        "skin_shade": "#E2B292",
        "hair": "#E6CB88",
        "hair_hi": "#F7E4B2",
        "hair_shade": "#C4A662",
        "top": "#C92A37",
        "top_shade": "#9E1D28",
        "pants": "#242A36",
        "shoe": "#3A2229",
        "short_sleeve": False,
        "female": True,
    },
    {
        "id": "andrey",
        "file": "09_character_andrey",
        "name": "АНДРЕЙ КУРОВ",
        "short": "АНДРЕЙ",
        "skin": "#F2C5A5",
        "skin_shade": "#D9A682",
        "hair": "#856548",
        "hair_hi": "#A38060",
        "hair_shade": "#664B33",
        "top": "#6F6B4E",
        "top_shade": "#57533B",
        "pants": "#252830",
        "shoe": "#E5E7EB",
        "short_sleeve": False,
        "female": False,
    },
    {
        "id": "tatyana",
        "file": "10_character_tatyana",
        "name": "ТАТЬЯНА КАШИНА",
        "short": "ТАТЬЯНА",
        "skin": "#EBB995",
        "skin_shade": "#D49E79",
        "hair": "#261E1B",
        "hair_hi": "#4A3C37",
        "hair_shade": "#171210",
        "top": "#764837",
        "top_shade": "#5A3527",
        "pants": "#282D38",
        "shoe": "#F3EDE2",
        "short_sleeve": True,
        "female": True,
    },
    {
        "id": "maks",
        "file": "11_character_maks",
        "name": "МАКС ПОКАТАЙКИН",
        "short": "МАКС",
        "skin": "#F2C6A6",
        "skin_shade": "#DAA784",
        "hair": "#6E5845",
        "hair_hi": "#8C735D",
        "hair_shade": "#524031",
        "top": "#23262D",
        "top_shade": "#17191E",
        "pants": "#303644",
        "shoe": "#ECEFF4",
        "short_sleeve": True,
        "female": False,
    },
]


def build_sheet(c: dict) -> str:
    poses = [
        ("idle", "ПРИВЕТ!", 230),
        ("panic", "ПАНИКА!", 610),
        ("decide", "РЕШАЮ!", 990),
        ("victory", "ПОБЕДА!", 1370),
    ]
    lines = "".join(
        f'<line x1="60" y1="{y}" x2="1540" y2="{y}" stroke="#E3DDD0" stroke-width="2"/>'
        for y in (220, 340, 460, 580, 700, 770)
    )
    chars_svg = ""
    labels_svg = ""
    for pose, label, x in poses:
        chars_svg += draw_character(c, x, 370, pose=pose, scale=1.42)
        labels_svg += (
            f'<text x="{x}" y="845" text-anchor="middle" font-family="Arial, sans-serif" '
            f'font-size="40" font-weight="900" fill="{OUTLINE}">{label}</text>'
        )

    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900" viewBox="0 0 1600 900">
  <rect width="1600" height="900" fill="#FBF8F1"/>
  {lines}
  <text x="800" y="105" text-anchor="middle" font-family="Arial, sans-serif" font-size="56" font-weight="900" fill="{OUTLINE}">КОНЦЕПТ ПЕРСОНАЖА: {c['name']}</text>
  {chars_svg}
  {labels_svg}
</svg>
"""


def build_team_lineup() -> str:
    xs = [155, 370, 585, 800, 1015, 1230, 1445]
    chars_svg = ""
    labels_svg = ""
    for c, x in zip(CHARACTERS, xs):
        chars_svg += draw_character(c, x, 430, pose="idle", scale=1.18)
        labels_svg += (
            f'<text x="{x}" y="815" text-anchor="middle" font-family="Arial, sans-serif" '
            f'font-size="25" font-weight="900" fill="{OUTLINE}">{c["short"]}</text>'
        )
    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900" viewBox="0 0 1600 900">
  <rect width="1600" height="900" fill="#FBF8F1"/>
  <rect x="0" y="750" width="1600" height="150" fill="#EFE9DC"/>
  <line x1="0" y1="750" x2="1600" y2="750" stroke="#DDD5C5" stroke-width="3"/>
  <text x="800" y="96" text-anchor="middle" font-family="Arial, sans-serif" font-size="54" font-weight="900" fill="{OUTLINE}">КОМАНДА СПАСЕНИЯ ФГИС ТП (ВСЕ 7 ГЕРОЕВ)</text>
  {chars_svg}
  {labels_svg}
</svg>
"""


def main():
    for c in CHARACTERS:
        svg_path = SVG_DIR / f"{c['file']}.svg"
        svg_path.write_text(build_sheet(c), encoding="utf-8")
        print(f"Wrote {svg_path.name}")

    lineup_path = SVG_DIR / "00_team_lineup_all7.svg"
    lineup_path.write_text(build_team_lineup(), encoding="utf-8")
    print(f"Wrote {lineup_path.name}")


if __name__ == "__main__":
    main()
