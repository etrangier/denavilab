"""Ida y vuelta con Aseprite (pedido del dueño, 2026-12-06): copia de todos los dibujos y animaciones del juego en
formato .aseprite para mejorarlos a mano, y vuelta de esas mejoras al proyecto.

- `python3 aseprite.py --exportar`: escribe arte/aseprite/{escenas,sprites,retratos,emotes,portada}/<nombre>.aseprite
  a tamaño real (160×160 las escenas, 32×32 los sprites, 48×48 los retratos, los emotes lo que midan), con sus cuadros y
  duraciones, la paleta del juego y una etiqueta «ciclo». Se regenera entero cada vez: es la copia de lo que hay.
- Las mejoras van en arte/mejorados/ con el mismo nombre de archivo (`escena_30.aseprite`, `escena_30--rubia.aseprite`,
  `base.aseprite` para el protagonista, `rubia.aseprite` para su retrato, `ok.aseprite` para un emote, `portada.aseprite`).
  También sirven .gif y .png exportados desde Aseprite (los .png de sprites llevan el cuadro: `base-001.png`).
- `python3 aseprite.py --importar`: convierte lo que hay en arte/mejorados/ a los archivos que usa el juego (los GIF a
  escala 4 de las viñetas, los PNG de sprites, retratos y emotes). Comprueba tamaño y número de cuadros.
- Los generadores (`iso.guardar`, `retratos.py`, `emotes_resultado.py`, `personajes.py`) preguntan por `mejorado(nombre)`
  antes de escribir: si hay una versión del dueño, la usan en vez de la dibujada por código. Así una mejora no se pierde
  al regenerar una tanda.

El formato está escrito a partir de la especificación pública de Aseprite (docs/ase-file-specs.md): cabecera de 128
bytes, cuadros con chunks de paleta (0x2019), perfil de color (0x2007), capa (0x2004), celdas comprimidas (0x2005) y
etiquetas (0x2018). Color RGBA. El lector entiende celdas crudas, comprimidas y enlazadas, capas con opacidad y capas
ocultas (las salta); no entiende modos de fusión distintos de «normal» ni tilemaps.
"""
import json
import struct
import sys
import zlib
from pathlib import Path
from PIL import Image

AQUI = Path(__file__).parent
ARTE = AQUI.parent
RAIZ = ARTE.parent
ASEPRITE = ARTE / 'aseprite'
MEJORADOS = ARTE / 'mejorados'
ESCALA = 4
DURACIONES = [400, 400, 250, 400]

# ---------- escribir ----------

def _string(s):
    b = s.encode('utf-8')
    return struct.pack('<H', len(b)) + b


def _chunk(tipo, datos):
    return struct.pack('<IH', len(datos) + 6, tipo) + datos


def escribir(ruta, frames, duraciones=None, paleta=None, capa='dibujo', etiqueta='ciclo'):
    """Guarda cuadros RGBA (todos del mismo tamaño) como un .aseprite de una capa."""
    frames = [f.convert('RGBA') for f in frames]
    w, h = frames[0].size
    duraciones = list(duraciones or DURACIONES)[:len(frames)] + [100] * max(0, len(frames) - len(duraciones or DURACIONES))
    paleta = list(dict.fromkeys(tuple(c[:3]) for c in (paleta or [])))[:256]
    cuerpo = b''
    for i, fr in enumerate(frames):
        chunks = []
        if i == 0:
            if paleta:
                pal = struct.pack('<III8x', len(paleta), 0, len(paleta) - 1)
                for (r, g, b) in paleta:
                    pal += struct.pack('<HBBBB', 0, r, g, b, 255)
                chunks.append(_chunk(0x2019, pal))
            chunks.append(_chunk(0x2007, struct.pack('<HHI8x', 1, 0, 0)))                     # perfil sRGB
            # capa: visible y editable, tipo imagen, nivel 0, fusión normal, opacidad 255
            chunks.append(_chunk(0x2004, struct.pack('<HHHHHHB3x', 3, 0, 0, 0, 0, 0, 255) + _string(capa)))
            if etiqueta and len(frames) > 1:
                tag = struct.pack('<H8x', 1) + struct.pack('<HHBH6xBBBx', 0, len(frames) - 1, 0, 0, 0, 0, 0) + _string(etiqueta)
                chunks.append(_chunk(0x2018, tag))
        datos = zlib.compress(fr.tobytes(), 9)
        # celda comprimida: capa 0, en (0,0), opacidad 255, tipo 2, z-index 0 y 5 bytes reservados
        cel = struct.pack('<HhhBHh5x', 0, 0, 0, 255, 2, 0) + struct.pack('<HH', w, h) + datos
        chunks.append(_chunk(0x2005, cel))
        contenido = b''.join(chunks)
        n = len(chunks)
        cuerpo += struct.pack('<IHHH2xI', 16 + len(contenido), 0xF1FA, n if n < 0xFFFF else 0xFFFF, duraciones[i], n) + contenido
    cabecera = struct.pack('<IHHHHHIHIIB3xHBBhhHH84x', 128 + len(cuerpo), 0xA5E0, len(frames), w, h, 32, 1, 100, 0, 0, 0,
                           len(paleta), 1, 1, 0, 0, 16, 16)
    ruta = Path(ruta); ruta.parent.mkdir(parents=True, exist_ok=True)
    ruta.write_bytes(cabecera + cuerpo)
    return ruta


# ---------- leer ----------

def leer(ruta):
    """Devuelve (cuadros RGBA ya compuestos, duraciones en ms) de un .aseprite."""
    b = Path(ruta).read_bytes()
    (tam, magia, nframes, w, h, prof, flags, _vel, _z1, _z2, transp, ncolores) = struct.unpack_from('<IHHHHHIHIIB3xH', b, 0)
    if magia != 0xA5E0:
        raise ValueError(f'{ruta}: no es un archivo .aseprite')
    pos = 128
    capas = []            # [{visible, opacidad, grupo}]
    paleta = {}
    frames, duraciones, celdas_previas = [], [], []
    for fi in range(nframes):
        (fb, fm, nviejo, dur, nnuevo) = struct.unpack_from('<IHHH2xI', b, pos)
        if fm != 0xF1FA:
            raise ValueError(f'{ruta}: cuadro {fi} corrupto')
        nchunks = nnuevo or nviejo
        p = pos + 16
        celdas = {}
        for _ in range(nchunks):
            (cs, ct) = struct.unpack_from('<IH', b, p)
            d = b[p + 6:p + cs]
            if ct == 0x2004:
                (lflags, ltipo, nivel, _dw, _dh, _mezcla, opac) = struct.unpack_from('<HHHHHHB', d, 0)
                capas.append(dict(visible=bool(lflags & 1), opacidad=opac if flags & 1 else 255, grupo=ltipo == 1, nivel=nivel))
            elif ct == 0x2019:
                (npal, desde, hasta) = struct.unpack_from('<III', d, 0)
                q = 20
                for idx in range(desde, hasta + 1):
                    (cf, r, g, bb, a) = struct.unpack_from('<HBBBB', d, q); q += 6
                    if cf & 1:
                        (ln,) = struct.unpack_from('<H', d, q); q += 2 + ln
                    paleta[idx] = (r, g, bb, a)
            elif ct == 0x2005:
                (capa, x, y, opac, tipo) = struct.unpack_from('<HhhBH', d, 0)
                q = 16
                if tipo == 0:
                    (cw, ch) = struct.unpack_from('<HH', d, q); q += 4
                    img = _imagen(d[q:q + cw * ch * (prof // 8)], cw, ch, prof, paleta, transp)
                elif tipo == 2:
                    (cw, ch) = struct.unpack_from('<HH', d, q); q += 4
                    img = _imagen(zlib.decompress(d[q:]), cw, ch, prof, paleta, transp)
                elif tipo == 1:
                    (enlace,) = struct.unpack_from('<H', d, q)
                    prev = celdas_previas[enlace].get(capa) if enlace < len(celdas_previas) else None
                    if prev is None: p += cs; continue
                    x, y, opac, img = prev['x'], prev['y'], prev['opac'], prev['img']
                else:
                    p += cs; continue
                celdas[capa] = dict(x=x, y=y, opac=opac, img=img)
            p += cs
        lienzo = Image.new('RGBA', (w, h), (0, 0, 0, 0))
        for ci in sorted(celdas):
            cap = capas[ci] if ci < len(capas) else dict(visible=True, opacidad=255, grupo=False)
            if cap['grupo'] or not cap['visible'] or not _padres_visibles(capas, ci): continue
            c = celdas[ci]; img = c['img']
            o = (c['opac'] * cap['opacidad']) // 255
            if o < 255:
                a = img.getchannel('A').point(lambda v: v * o // 255); img = img.copy(); img.putalpha(a)
            capa_img = Image.new('RGBA', (w, h), (0, 0, 0, 0)); capa_img.paste(img, (c['x'], c['y']))
            lienzo = Image.alpha_composite(lienzo, capa_img)
        frames.append(lienzo); duraciones.append(dur); celdas_previas.append(celdas)
        pos += fb
    return frames, duraciones


def _padres_visibles(capas, ci):
    """Una capa dentro de un grupo oculto tampoco se ve: se busca hacia atrás el grupo de nivel menor."""
    nivel = capas[ci]['nivel']
    for j in range(ci - 1, -1, -1):
        if capas[j]['nivel'] < nivel:
            if not capas[j]['visible']: return False
            nivel = capas[j]['nivel']
            if nivel == 0: break
    return True


def _imagen(datos, w, h, prof, paleta, transp):
    if prof == 32:
        return Image.frombytes('RGBA', (w, h), bytes(datos))
    if prof == 16:
        g = Image.frombytes('LA', (w, h), bytes(datos)); return g.convert('RGBA')
    out = Image.new('RGBA', (w, h))
    px = out.load(); i = 0
    for y in range(h):
        for x in range(w):
            k = datos[i]; i += 1
            px[x, y] = (0, 0, 0, 0) if k == transp else paleta.get(k, (0, 0, 0, 255))
    return out


# ---------- lo que hay en el juego ----------

def reducir(im, escala=ESCALA):
    """De la copia a escala 4 al tamaño real: toma un píxel de cada bloque."""
    im = im.convert('RGBA')
    if escala == 1: return im
    return im.crop((0, 0, im.width - im.width % escala, im.height - im.height % escala)).resize((im.width // escala, im.height // escala), Image.NEAREST)


def cuadros_de(ruta):
    """Cuadros RGBA y duraciones de un GIF/PNG del proyecto, a tamaño real."""
    im = Image.open(ruta)
    frames, dur = [], []
    escala = ESCALA if (im.width >= 160 * ESCALA or 'retratos' in str(ruta) and im.width == 48 * ESCALA or 'emotes' in str(ruta)) else 1
    for i in range(getattr(im, 'n_frames', 1)):
        im.seek(i); frames.append(reducir(im.convert('RGBA'), escala)); dur.append(im.info.get('duration', 100))
    return frames, dur


def inventario():
    """[(tipo, nombre, [rutas de origen], tamaño, cuadros)] de todo lo que el juego usa."""
    items = []
    escenas = json.loads((ARTE / 'escenas.json').read_text(encoding='utf-8'))['escenas']
    for e in escenas:
        for ruta in [e['imagen']] + list((e.get('variantes') or {}).values()):
            nombre = Path(ruta).stem
            ruta_abs = RAIZ / ruta
            n = 4
            if ruta_abs.exists():
                with Image.open(ruta_abs) as im: n = getattr(im, 'n_frames', 1)
            items.append(('escenas', nombre, [ruta_abs], (160, 160), n))
    items.append(('portada', 'portada', [AQUI / 'vinetas' / 'portada.gif'], (160, 160), 4))
    for p1 in sorted((AQUI / 'sprite').glob('*-001.png')):
        nombre = p1.name[:-8]
        items.append(('sprites', nombre, [p1, p1.with_name(f'{nombre}-002.png')], (32, 32), 2))
    retratos = json.loads((ARTE / 'retratos.json').read_text(encoding='utf-8'))['retratos']
    for r in sorted({Path(r['imagen']).stem for r in retratos}):
        items.append(('retratos', r, [ARTE / 'retratos' / f'{r}-48.png'], (48, 48), 1))
    for p in sorted((AQUI / 'vinetas' / 'emotes').glob('*.png')):
        with Image.open(p) as im: items.append(('emotes', p.stem, [p], (im.width // ESCALA, im.height // ESCALA), 1))
    return items


def paleta_del_juego():
    from iso import P
    cols = []
    for v in P.values():
        if isinstance(v, tuple) and len(v) in (3, 4) and all(isinstance(c, int) for c in v): cols.append(v[:3])
    return cols


def exportar():
    pal = paleta_del_juego(); n = 0
    for (tipo, nombre, rutas, lado, ncuadros) in inventario():
        frames, dur = [], []
        for r in rutas:
            if not Path(r).exists(): continue
            f, d = cuadros_de(r); frames += f; dur += d
        if not frames: continue
        if tipo == 'sprites': dur = [400, 250]
        # Lo que el dueño ya mejoró no se vuelve a copiar: esa copia es el original, para poder volver a él.
        if _buscar_mejorado(nombre, tipo) and (ASEPRITE / tipo / f'{nombre}.aseprite').exists(): continue
        escribir(ASEPRITE / tipo / f'{nombre}.aseprite', frames, dur, pal); n += 1
    print(f'{n} archivos .aseprite en {ASEPRITE.relative_to(RAIZ)}')


# ---------- las mejoras del dueño ----------

def _buscar_mejorado(nombre, tipo=None):
    """El archivo del dueño para ese nombre: .aseprite, .gif o .png (los sprites como nombre-001.png y nombre-002.png).
    Se busca en arte/mejorados/<tipo>/ (donde los deja el editor local) y suelto en arte/mejorados/. Un sprite y un
    rostro pueden llamarse igual («rubia»): por eso cada generador dice su tipo."""
    if not MEJORADOS.exists(): return None
    carpetas = [MEJORADOS / t for t in ((tipo,) if tipo else ('escenas', 'portada'))] + [MEJORADOS]
    for carpeta in carpetas:
        for patron in (f'{nombre}.aseprite', f'{nombre}.ase', f'{nombre}.gif', f'{nombre}.png', f'{nombre}-001.png'):
            p = carpeta / patron
            if p.exists(): return p
    return None


def mejorado(nombre, tipo=None):
    """(cuadros RGBA a tamaño real, duraciones) de la versión mejorada por el dueño, o None si no hay."""
    p = _buscar_mejorado(nombre, tipo)
    if p is None: return None
    if p.suffix in ('.aseprite', '.ase'):
        return leer(p)
    if p.name.endswith('-001.png'):
        frames = [Image.open(p).convert('RGBA')]
        p2 = p.with_name(p.name.replace('-001', '-002'))
        if p2.exists(): frames.append(Image.open(p2).convert('RGBA'))
        return frames, [400, 250]
    im = Image.open(p); frames, dur = [], []
    for i in range(getattr(im, 'n_frames', 1)):
        im.seek(i); frames.append(im.convert('RGBA')); dur.append(im.info.get('duration', 100))
    return frames, dur


def _ajustar(frames, lado, ncuadros, nombre):
    """Las mejoras pueden venir a escala (640 por 160): se reducen; el tamaño y los cuadros deben coincidir."""
    out = []
    w, h = lado
    for f in frames:
        if f.size != (w, h) and f.width % w == 0 and f.height % h == 0 and f.width // w == f.height // h:
            f = reducir(f, f.width // w)
        if f.size != (w, h):
            raise ValueError(f'{nombre}: tamaño {f.size}, se esperaba {w}×{h} (o un múltiplo exacto)')
        out.append(f)
    if ncuadros > 1 and len(out) == 1: out = out * ncuadros           # un solo cuadro vale como animación quieta
    if len(out) != ncuadros:
        raise ValueError(f'{nombre}: {len(out)} cuadros, se esperaban {ncuadros}')
    return out


def importar():
    """Escribe en el proyecto los archivos que usa el juego a partir de arte/mejorados/."""
    hechos, errores = [], []
    for (tipo, nombre, rutas, lado, ncuadros) in inventario():
        m = mejorado(nombre, tipo)
        if m is None: continue
        try:
            frames = _ajustar(m[0], lado, ncuadros, nombre)
        except ValueError as e:
            errores.append(str(e)); continue
        escribir_en_proyecto(tipo, nombre, frames, rutas)
        hechos.append(f'{tipo}/{nombre}')
    print('importados:', ', '.join(hechos) if hechos else 'nada (arte/mejorados está vacío o sin nombres conocidos)')
    for e in errores: print('  no se importó ·', e)
    return not errores


def escribir_en_proyecto(tipo, nombre, frames, rutas):
    if tipo in ('escenas', 'portada'):
        grandes = [f.resize((f.width * ESCALA, f.height * ESCALA), Image.NEAREST).convert('RGB') for f in frames]
        destino = Path(rutas[0]); destino.parent.mkdir(parents=True, exist_ok=True)
        grandes[0].save(destino, save_all=True, append_images=grandes[1:], duration=DURACIONES[:len(frames)], loop=0)
        if tipo == 'portada': grandes[0].save(destino.with_suffix('.png'))
    elif tipo == 'sprites':
        frames[0].save(rutas[0]); frames[1].save(rutas[1])
    elif tipo == 'retratos':
        f = frames[0]; f.save(ARTE / 'retratos' / f'{nombre}-48.png')
        f.resize((f.width * ESCALA, f.height * ESCALA), Image.NEAREST).save(ARTE / 'retratos' / f'{nombre}.png')
    elif tipo == 'emotes':
        f = frames[0]; f.resize((f.width * ESCALA, f.height * ESCALA), Image.NEAREST).save(rutas[0])


# ---------- el editor local (twine/editor.ts): abrir un dibujo en Aseprite y volver al original ----------

def _item(tipo, nombre):
    for it in inventario():
        if it[0] == tipo and it[1] == nombre: return it
    raise SystemExit(f'No hay un dibujo «{nombre}» en {tipo}')


def abrir(tipo, nombre):
    """Deja en arte/mejorados/<tipo>/ el archivo que el dueño va a editar y devuelve su ruta. La primera vez guarda
    en arte/aseprite/ la copia del dibujo tal como estaba: es a lo que vuelve `restaurar`."""
    ya = _buscar_mejorado(nombre, tipo)
    if ya is not None and ya.suffix in ('.aseprite', '.ase'): return ya
    _, _, rutas, lado, ncuadros = _item(tipo, nombre)
    frames, dur = [], []
    for r in rutas:
        f, d = cuadros_de(r); frames += f; dur += d
    if tipo == 'sprites': dur = [400, 250]
    escribir(ASEPRITE / tipo / f'{nombre}.aseprite', frames, dur, paleta_del_juego())
    return escribir(MEJORADOS / tipo / f'{nombre}.aseprite', frames, dur, paleta_del_juego())


def restaurar(tipo, nombre):
    """Quita la mejora del dueño y devuelve al juego el dibujo que había antes de abrirlo."""
    _, _, rutas, lado, ncuadros = _item(tipo, nombre)
    while True:
        p = _buscar_mejorado(nombre, tipo)
        if p is None: break
        if p.name.endswith('-001.png'): p.with_name(p.name.replace('-001', '-002')).unlink(missing_ok=True)
        p.unlink()
    original = ASEPRITE / tipo / f'{nombre}.aseprite'
    if not original.exists(): raise SystemExit(f'No quedó copia del original de «{nombre}»')
    escribir_en_proyecto(tipo, nombre, _ajustar(leer(original)[0], lado, ncuadros, nombre), rutas)


def estado():
    """Lo que hay mejorado a mano: [{tipo, nombre}], solo de dibujos que el juego usa."""
    return [{'tipo': tipo, 'nombre': nombre} for (tipo, nombre, _, _, _) in inventario() if _buscar_mejorado(nombre, tipo) is not None]


def probar():
    """Ida y vuelta en memoria: lo escrito se lee igual."""
    import tempfile
    frames = [Image.new('RGBA', (16, 16), (r, 20, 200, 255)) for r in (10, 120, 250, 60)]
    frames[1].putpixel((3, 3), (0, 0, 0, 0))
    with tempfile.TemporaryDirectory() as t:
        p = escribir(Path(t) / 'p.aseprite', frames, [400, 400, 250, 400], [(1, 2, 3), (4, 5, 6)])
        f2, d2 = leer(p)
        assert d2 == [400, 400, 250, 400], d2
        assert all(a.tobytes() == b.tobytes() for a, b in zip(frames, f2)), 'los píxeles no coinciden'
    print('ida y vuelta ok')


if __name__ == '__main__':
    args = sys.argv[1:]
    if '--probar' in args: probar()
    if '--exportar' in args: exportar()
    if '--importar' in args: ok = importar(); sys.exit(0 if ok else 1)
    if '--abrir' in args: print(abrir(*args[args.index('--abrir') + 1:][:2]))
    if '--restaurar' in args: restaurar(*args[args.index('--restaurar') + 1:][:2])
    if '--estado' in args: print(json.dumps({'mejorados': estado(), 'dibujos': [{'tipo': t, 'nombre': n} for (t, n, _, _, _) in inventario()]}))
    if not args: print(__doc__)
