"""Kilerim logo/simge çizimi (cairo, vektörel). Üç tasarım seçeneği üretir:
  a: Kavanoz — yaprak etiketli kavanoz, altında durum renkleri (kırmızı/sarı/yeşil)
  b: Buzdolabı — iki kapılı buzdolabı ve takvim onay rozeti
  c: Harf — yaprağa dönüşen "K" harfi
Kullanım: python3 scripts/logo.py [a|b|c]  (seçilen tasarım uygulama simgesi olur; varsayılan a)
Çıktılar: tasarim/logo_<x>.png (önizleme), public/ simgeleri ve iOS AppIcon."""
import math
import pathlib
import sys

import cairocffi as cairo

kok = pathlib.Path(__file__).resolve().parent.parent


def renk(h, a=1.0):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)) + (a,)


def yuvarlak(c, x, y, w, h, r):
    c.new_sub_path()
    c.arc(x + w - r, y + r, r, -math.pi / 2, 0)
    c.arc(x + w - r, y + h - r, r, 0, math.pi / 2)
    c.arc(x + r, y + h - r, r, math.pi / 2, math.pi)
    c.arc(x + r, y + r, r, math.pi, 1.5 * math.pi)
    c.close_path()


def zemin(c, ust='#3f9a6c', alt='#1f5a40'):
    g = cairo.LinearGradient(0, 0, 1024, 1024)
    g.add_color_stop_rgba(0, *renk(ust))
    g.add_color_stop_rgba(1, *renk(alt))
    c.set_source(g)
    c.paint()
    # yumuşak ışık
    r = cairo.RadialGradient(300, 220, 0, 300, 220, 700)
    r.add_color_stop_rgba(0, 1, 1, 1, 0.18)
    r.add_color_stop_rgba(1, 1, 1, 1, 0)
    c.set_source(r)
    c.paint()


def golge(c, x, y, w, h, r, kuvvet=0.22, kay=18):
    for i in range(14, 0, -1):
        yuvarlak(c, x - i * 1.5, y + kay - i * 0.5, w + i * 3, h + i * 2, r + i * 1.5)
        c.set_source_rgba(0.04, 0.12, 0.08, kuvvet / 14)
        c.fill()


def yaprak(c, cx, cy, boy, aci, ana='#5cc98a', koyu='#2f8a5c'):
    c.save()
    c.translate(cx, cy)
    c.rotate(aci)
    c.move_to(0, 0)
    c.curve_to(boy * 0.35, -boy * 0.42, boy * 0.8, -boy * 0.35, boy, 0)
    c.curve_to(boy * 0.8, boy * 0.35, boy * 0.35, boy * 0.42, 0, 0)
    c.close_path()
    g = cairo.LinearGradient(0, -boy * 0.4, boy, boy * 0.4)
    g.add_color_stop_rgba(0, *renk(ana))
    g.add_color_stop_rgba(1, *renk(koyu))
    c.set_source(g)
    c.fill()
    c.move_to(boy * 0.08, 0)
    c.curve_to(boy * 0.4, -boy * 0.04, boy * 0.7, -boy * 0.02, boy * 0.92, 0)
    c.set_source_rgba(1, 1, 1, 0.55)
    c.set_line_width(boy * 0.045)
    c.set_line_cap(cairo.LINE_CAP_ROUND)
    c.stroke()
    c.restore()


def tasarim_a(c):
    zemin(c)
    x, y, w, h = 262, 318, 500, 520
    golge(c, x, y, w, h, 120)
    # gövde (krem cam)
    yuvarlak(c, x, y, w, h, 120)
    g = cairo.LinearGradient(x, 0, x + w, 0)
    g.add_color_stop_rgba(0, *renk('#fffaf0'))
    g.add_color_stop_rgba(1, *renk('#f1e4cc'))
    c.set_source(g)
    c.fill()
    # cam parıltısı
    yuvarlak(c, x + 46, y + 70, 40, 300, 20)
    c.set_source_rgba(1, 1, 1, 0.75)
    c.fill()
    # boyun ve kapak
    yuvarlak(c, x + 70, y - 40, w - 140, 56, 18)
    c.set_source_rgba(*renk('#e6d5b5'))
    c.fill()
    yuvarlak(c, x + 40, y - 128, w - 80, 104, 34)
    g = cairo.LinearGradient(0, y - 128, 0, y - 24)
    g.add_color_stop_rgba(0, *renk('#ff9f43'))
    g.add_color_stop_rgba(1, *renk('#e8692a'))
    c.set_source(g)
    c.fill()
    for i in range(7):
        yuvarlak(c, x + 78 + i * 52, y - 112, 16, 72, 8)
        c.set_source_rgba(1, 1, 1, 0.22)
        c.fill()
    # filiz: ortadan çıkan iki yaprak
    c.move_to(512, 660)
    c.curve_to(512, 600, 506, 560, 512, 500)
    c.set_source_rgba(*renk('#2f8a5c'))
    c.set_line_width(22)
    c.set_line_cap(cairo.LINE_CAP_ROUND)
    c.stroke()
    yaprak(c, 508, 560, 210, -2.55, '#6fd69a', '#2f8a5c')
    yaprak(c, 516, 520, 230, -0.62, '#5cc98a', '#277a50')
    # durum noktaları
    for i, rk in enumerate(['#e5483b', '#f2b51d', '#34b26b']):
        cx = 512 - 90 + i * 90
        c.arc(cx, 752, 30, 0, 2 * math.pi)
        c.set_source_rgba(*renk(rk))
        c.fill()
        c.arc(cx - 9, 743, 9, 0, 2 * math.pi)
        c.set_source_rgba(1, 1, 1, 0.45)
        c.fill()


def tasarim_b(c):
    zemin(c, '#2f8f68', '#164a35')
    x, y, w, h = 300, 190, 424, 650
    golge(c, x, y, w, h, 70)
    yuvarlak(c, x, y, w, h, 70)
    g = cairo.LinearGradient(x, 0, x + w, 0)
    g.add_color_stop_rgba(0, *renk('#ffffff'))
    g.add_color_stop_rgba(1, *renk('#e9eef0'))
    c.set_source(g)
    c.fill()
    c.rectangle(x, y + 236, w, 12)
    c.set_source_rgba(*renk('#c9d3d6'))
    c.fill()
    for yy, hh in ((y + 70, 110), (y + 300, 180)):
        yuvarlak(c, x + 52, yy, 24, hh, 12)
        c.set_source_rgba(*renk('#9fb0b5'))
        c.fill()
    # rozet
    bx, by, br = 690, 700, 150
    c.arc(bx + 6, by + 14, br, 0, 2 * math.pi)
    c.set_source_rgba(0, 0, 0, 0.18)
    c.fill()
    c.arc(bx, by, br, 0, 2 * math.pi)
    g = cairo.LinearGradient(0, by - br, 0, by + br)
    g.add_color_stop_rgba(0, *renk('#ffb547'))
    g.add_color_stop_rgba(1, *renk('#f07b22'))
    c.set_source(g)
    c.fill()
    c.set_source_rgba(1, 1, 1, 1)
    c.set_line_width(34)
    c.set_line_cap(cairo.LINE_CAP_ROUND)
    c.set_line_join(cairo.LINE_JOIN_ROUND)
    c.move_to(bx - 62, by + 4)
    c.line_to(bx - 14, by + 52)
    c.line_to(bx + 70, by - 44)
    c.stroke()
    yaprak(c, x + 250, y + 120, 150, -0.6)


def tasarim_c(c):
    zemin(c, '#f8efe0', '#ecdcc0')
    c.set_source_rgba(*renk('#1f5a40'))
    c.set_line_cap(cairo.LINE_CAP_ROUND)
    c.set_line_join(cairo.LINE_JOIN_ROUND)
    c.set_line_width(150)
    c.move_to(350, 250)
    c.line_to(350, 790)
    c.stroke()
    c.move_to(380, 560)
    c.line_to(700, 790)
    c.stroke()
    yaprak(c, 400, 520, 420, -0.85, '#4fbf83', '#1f6b48')
    for i, rk in enumerate(['#e5483b', '#f2b51d', '#34b26b']):
        c.arc(560 + i * 70, 860, 24, 0, 2 * math.pi)
        c.set_source_rgba(*renk(rk))
        c.fill()


TASARIMLAR = {'a': tasarim_a, 'b': tasarim_b, 'c': tasarim_c}


def ciz(ad, boyut, yol, maske=False):
    s = cairo.ImageSurface(cairo.FORMAT_ARGB32 if maske else cairo.FORMAT_RGB24, boyut, boyut)
    c = cairo.Context(s)
    c.scale(boyut / 1024, boyut / 1024)
    if maske:
        yuvarlak(c, 0, 0, 1024, 1024, 230)
        c.clip()
    TASARIMLAR[ad](c)
    yol.parent.mkdir(parents=True, exist_ok=True)
    s.write_to_png(str(yol))


if __name__ == '__main__':
    secim = sys.argv[1] if len(sys.argv) > 1 else 'a'
    for ad in TASARIMLAR:
        ciz(ad, 512, kok / 'tasarim' / f'logo_{ad}.png', maske=True)
    pub = kok / 'public'
    ciz(secim, 192, pub / 'icon-192.png')
    ciz(secim, 512, pub / 'icon-512.png')
    ciz(secim, 180, pub / 'apple-touch-icon.png')
    ciz(secim, 64, pub / 'favicon.png', maske=True)
    xc = kok / 'ios/App/App/Assets.xcassets/AppIcon.appiconset'
    if xc.exists():
        ciz(secim, 1024, xc / 'AppIcon-512@2x.png')  # iOS: alfasız, köşeyi sistem yuvarlar
    print('logo', secim, 'uygulandı')
