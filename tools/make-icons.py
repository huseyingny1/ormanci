# Basit PNG ikon üretici (bağımlılıksız): yeşil zemin, çam ağacı, balta.
import struct, zlib, sys
def png(path, n):
    px = bytearray()
    for y in range(n):
        px.append(0)
        for x in range(n):
            u, v = x / n, y / n
            r, g, b = 46, 125, 50                      # zemin
            if 0.47 <= u <= 0.53 and 0.68 <= v <= 0.84: r, g, b = 110, 72, 40   # gövde
            for top, bot, w in ((0.14, 0.42, 0.22), (0.30, 0.56, 0.28), (0.44, 0.70, 0.34)):
                if top <= v <= bot and abs(u - 0.5) <= w * (v - top) / (bot - top):
                    r, g, b = 205, 232, 160
            if 0.84 < v < 0.88 and 0.2 < u < 0.8: r, g, b = 30, 90, 36   # zemin çizgisi
            px += bytes((r, g, b))
    def chunk(t, d): return struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
    data = b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', n, n, 8, 2, 0, 0, 0)) + chunk(b'IDAT', zlib.compress(bytes(px), 9)) + chunk(b'IEND', b'')
    open(path, 'wb').write(data)
for n in (180, 192, 512): png(f'icons/icon-{n}.png', n)
