"""Builds a two-glyph font with a flat and a sharp sign that match the weight of Nunito."""

import sys

from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

Contour = list[tuple]  # ("L", point) or ("Q", control, point); the first entry is the start point


def glyph(contours: list[Contour]):
    pen = TTGlyphPen(None)
    for contour in contours:
        pen.moveTo(contour[0])
        for kind, *points in contour[1:]:
            if kind == "L":
                pen.lineTo(points[0])
            else:
                pen.qCurveTo(*points)
        pen.closePath()
    return pen.glyph()


FLAT = [
    [(150, 0), ("L", (150, 760)), ("Q", (150, 810), (200, 810)), ("Q", (250, 810), (250, 760)), ("L", (250, 440)),
     ("Q", (360, 520), (470, 450)), ("Q", (560, 390), (520, 270)), ("Q", (470, 130), (210, -10)), ("Q", (150, -40), (150, 0))],
    [(250, 130), ("Q", (400, 220), (425, 300)), ("Q", (445, 380), (380, 400)), ("Q", (320, 415), (250, 340))],
]


def bar(x: int, bottom: int, top: int) -> Contour:
    return [(x, bottom), ("L", (x, top)), ("Q", (x + 45, top + 45), (x + 90, top)), ("L", (x + 90, bottom)), ("Q", (x + 45, bottom - 45), (x, bottom))]


def beam(bottom: int) -> Contour:
    return [(80, bottom), ("L", (80, bottom + 105)), ("L", (520, bottom + 185)), ("L", (520, bottom + 80))]


SHARP = [bar(165, 10, 700), bar(345, 60, 750), beam(170), beam(430)]

builder = FontBuilder(1000, isTTF=True)
builder.setupGlyphOrder([".notdef", "flat", "sharp"])
builder.setupCharacterMap({0x266D: "flat", 0x266F: "sharp"})
builder.setupGlyf({".notdef": glyph([]), "flat": glyph(FLAT), "sharp": glyph(SHARP)})
builder.setupHorizontalMetrics({".notdef": (500, 0), "flat": (600, 150), "sharp": (600, 80)})
builder.setupHorizontalHeader(ascent=1011, descent=-353)
builder.setupNameTable({"familyName": "Sopilkar Signs", "styleName": "Regular"})
builder.setupOS2(sTypoAscender=1011, sTypoDescender=-353, usWinAscent=1011, usWinDescent=353)
builder.setupPost()
builder.font.flavor = "woff"
builder.save(sys.argv[1])
