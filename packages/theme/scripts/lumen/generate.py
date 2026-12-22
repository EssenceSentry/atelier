# Generates Atelier's lumen direction from the study's tokens.css, so the two never drift.
import re, sys
import pathlib
here = pathlib.Path(__file__).parent
src = open(sys.argv[1] if len(sys.argv) > 1 else here / 'tokens.source').read()
out = sys.argv[2] if len(sys.argv) > 2 else here / '../../src/directions/lumen.css'
def body(sel):
    m = re.search(re.escape(sel) + r' \{(.*?)\n\}\n', src, re.S); assert m, sel
    d = {}
    for decl in m.group(1).split(';'):
        decl = re.sub(r'/\*.*?\*/', '', decl, flags=re.S).strip()
        if decl.startswith('--'):
            k, v = decl.split(':', 1); d[k.strip()] = ' '.join(v.split())
    return d
base = body('[data-ds^="lumen"]')
colours = {c: body(f'[data-color="{c}"]') for c in ['mist', 'ember', 'opal', 'prism']}
MAP = [('--page', '--bg'), ('--background', '--bg'), ('--page-texture', '--page-fx'), ('--foreground', '--fg'), ('--card', '--surface'),
       ('--raised', '--surface-2'), ('--sunken', '--bg-sunken'), ('--muted-foreground', '--fg-2'), ('--faint', '--fg-3'),
       ('--border', '--line'), ('--border-strong', '--line-strong'), ('--primary', '--accent'), ('--primary-ink', '--accent-ink'),
       ('--primary-foreground', '--accent-fg'), ('--series-2', '--c2'), ('--series-3', '--c3'), ('--series-4', '--c4'),
       ('--panel-ring', '--edge'), ('--elevation-action', '--btn-shadow'), ('--elevation-overlay', '--shadow-3'), ('--lumen-glass', '--glass'),
       ('--lumen-shadow', '--shadow-1')]
SOLID = {'--card', '--raised', '--sunken'}
def sides(value):
    m = re.fullmatch(r'light-dark\((.*)\)', value.strip()); assert m, value
    depth = 0
    for k, ch in enumerate(m.group(1)):
        depth += ch == '('; depth -= ch == ')'
        if ch == ',' and depth == 0: return m.group(1)[:k].strip(), m.group(1)[k + 1:].strip()
def rgba(colour):
    if colour.startswith('#'):
        h = colour[1:]; return [int(h[k:k + 2], 16) for k in (0, 2, 4)] + [1.0]
    m = re.fullmatch(r'rgb\(\s*(\d+)\s+(\d+)\s+(\d+)\s*(?:/\s*([0-9.]+))?\)', colour); assert m, colour
    return [int(m.group(1)), int(m.group(2)), int(m.group(3)), float(m.group(4) or 1)]
def solid(value, page):
    # A translucent surface painted over the page, as a plain hex colour: sticky bars and
    # table heads must hide what scrolls beneath them, and charting libraries that read
    # these tokens only understand hex and rgb().
    out = []
    for top, under in zip(sides(value), sides(page)):
        r, g, b, a = rgba(top); pr, pg, pb, _ = rgba(under)
        out.append('#%02x%02x%02x' % tuple(round(c * a + p * (1 - a)) for c, p in ((r, pr), (g, pg), (b, pb))))
    return f'light-dark({out[0]}, {out[1]})'
def mapped(d, indent='  ', page=None):
    page = d.get('--bg', page)
    out = []
    for a, l in MAP:
        if l not in d: continue
        out.append(f'{indent}{a}: {solid(d[l], page) if a in SOLID else d[l]};')
        if a == '--card': out.append(f'{indent}--lumen-pane: {d[l]};')
    return '\n'.join(out)
def blend(top, under, share):
    out = []
    for x, y in zip(sides(top), sides(under)):
        r, g, b, _ = rgba(x); pr, pg, pb, _ = rgba(y)
        out.append('#%02x%02x%02x' % tuple(round(c * share + p * (1 - share)) for c, p in ((r, pr), (g, pg), (b, pb))))
    return f'light-dark({out[0]}, {out[1]})'
def inks(d):
    # Text and chart colours derived from the foreground, as hex for the same reason.
    fg, bg = d.get('--fg', base['--fg']), d.get('--bg', base['--bg'])
    return f'  --ink-2: {blend(fg, bg, 0.8)};\n  --div-mid: {blend(fg, bg, 0.12)};\n'
def solids_for(d):
    # A colour that changes the page but not a surface still needs that surface re-blended.
    return ''.join(f'  {a}: {solid(base[l], d["--bg"])};\n' for a, l in MAP if a in SOLID and l not in d and '--bg' in d)
css = f'''/*
 * Lumen: translucent panes over a field of light. Atelier's one direction.
 *
 * GENERATED: run `python3 packages/theme/scripts/lumen/generate.py`, then
 * `npx biome check --write packages/theme/src/directions/lumen.css`. The values
 * come from packages/theme/scripts/lumen/tokens.source; edit there, not here.
 * It has independent choices, each an attribute on <html>:
 *   data-color  lumen (default) | mist | ember | opal | prism
 *   data-font   grotesque (default) | grotesque-bold | geist | hanken
 *   data-shape  pill (default) | rounded | crisp
 *   data-motion fluid (default) | silk | spring | bounce | snap | cinematic
 *   data-bg     field (default) | plain | a drawing name (the kit's Backdrop
 *               block paints it; the colour field stays underneath)
 * Fonts come from ../fonts/lumen.css (bundled files) or Google Fonts in artifacts. The few rules at the end give panels
 * their glass and tie the entrance animation to the motion choice.
 */
:root,
[data-direction="lumen"] {{
  --ff-sans: "DM Sans Variable", "DM Sans", ui-sans-serif, system-ui, sans-serif;
  --ff-heading: "Bricolage Grotesque Variable", "Bricolage Grotesque", "DM Sans Variable", "DM Sans", ui-sans-serif, sans-serif;
  --ff-mono: "DM Mono", ui-monospace, monospace;
  --ff-figure: "Bricolage Grotesque Variable", "Bricolage Grotesque", "DM Sans Variable", "DM Sans", ui-sans-serif, sans-serif;
  --heading-weight: 600;
  --heading-tracking: -0.022em;
  --figure-weight: 500;
  --figure-tracking: -0.04em;
  --eyebrow-font: var(--ff-sans);
  --eyebrow-size: 12px;
  --eyebrow-weight: 500;
  --eyebrow-tracking: 0;
  --eyebrow-transform: none;
  --eyebrow-color: var(--muted-foreground);
  --label-font: var(--ff-mono);
  --status-font: var(--ff-sans);
  --status-size: 0.75rem;
  --icon-stroke: 1.75;

  --radius: 0.875rem;

{mapped(base)}
  --panel-shadow: var(--lumen-shadow), {base['--highlight']};
  --elevation-control: 0 1px 2px light-dark(rgb(70 40 80 / 0.07), rgb(0 0 0 / 0.35)), {base['--highlight']};
  --well-shadow: inset 0 1px 2px light-dark(rgb(70 40 80 / 0.06), rgb(0 0 0 / 0.3));

  /* Everything below follows the colour choice through var(), so a colour
     block only has to restate the values above. */
  /* Only panels are glass. --card itself is opaque, so a sticky header or a
     table head painted with it hides what scrolls underneath. */
  --panel-bg: var(--lumen-pane);
  --card-foreground: var(--foreground);
  --popover: light-dark(#ffffff, #2b2530);
  --popover-foreground: var(--foreground);
{inks(base)}  --muted: color-mix(in oklab, var(--foreground) 6%, transparent);
  --input: color-mix(in oklab, var(--foreground) 30%, transparent);
  --ring: var(--primary);
  --primary-soft: color-mix(in oklab, var(--primary) 13%, var(--page));
  --secondary: var(--raised);
  --secondary-foreground: var(--foreground);
  --accent: color-mix(in oklab, var(--foreground) 7%, transparent);
  --accent-foreground: var(--foreground);
  --destructive: light-dark(#d4344f, #ff8098);

  --accent-2: color-mix(in oklab, var(--primary) 62%, white);
  --accent-gradient: linear-gradient(90deg, var(--primary), var(--accent-2));
  --action-fill: linear-gradient(180deg, rgb(255 255 255 / 0.22), rgb(255 255 255 / 0));
  /* The app bar and the lead panel keep the page's mode: both are glass here. */
  --masthead-mode: inherit;
  --lead-mode: inherit;
  --masthead-glow: none;
  --masthead-fill: color-mix(in oklab, var(--page) 90%, transparent);
  --masthead-ink: var(--foreground);
  --masthead-edge: var(--border);
  --masthead-shadow: none;
  --masthead-name-size: 1.125rem;
  --section-size: 1.125rem;
  --section-fill: color-mix(in oklab, var(--foreground) 4%, transparent);
  --lead-fill:
    radial-gradient(75% 130% at 100% 0%, color-mix(in oklab, var(--primary) 24%, transparent), transparent 62%),
    var(--raised);
  --table-head-fill: color-mix(in oklab, var(--foreground) 4%, var(--card));

  --viz-grid: var(--border);
  --viz-axis: var(--border-strong);
  --viz-text: var(--muted-foreground);
  --viz-ramp-low: var(--viz-text);
  --series-1: var(--primary);
  --series-5: light-dark(#c98f0a, #f0c35a);
  --series-6: light-dark(#d4344f, #ff8098);
  --div-neg: var(--primary);
  --div-pos: var(--series-2);

  /* Motion, default "fluid". */
  --lumen-ease: cubic-bezier(0.16, 1, 0.3, 1);
  --lumen-spring: {base['--spring'].replace('var(--spring-lively)', 'linear(0, 0.009, 0.035 2.1%, 0.141 4.4%, 0.723 12.9%, 0.938 16.7%, 1.017, 1.077, 1.121, 1.149 24.3%, 1.159, 1.163, 1.161, 1.154 29.9%, 1.129 32.8%, 1.051 39.6%, 1.017 43.1%, 0.991, 0.977 51%, 0.974 53.8%, 0.975 57.1%, 0.997 69.8%, 1.003 76.9%, 1)')};
  --lumen-dur: 700ms;
  --lumen-stagger: 60ms;
  --lumen-enter-y: 18px;
  --lumen-enter-scale: 0.94;
  --lumen-enter-blur: 8px;
}}

/* ---------- colour ---------- */
'''
for c, d in colours.items():
    css += f':root[data-color="{c}"] {{\n{mapped(d, page=base["--bg"])}\n{solids_for(d)}{inks(d)}'
    if c == 'prism': css += '  --action-fill: linear-gradient(100deg, rgb(255 255 255 / 0), light-dark(#f26a2e, #ff8a4a));\n'
    css += '}\n'
SOFT = 'linear(0, 0.006, 0.025 2.8%, 0.101 6.1%, 0.539 18.9%, 0.721 25.3%, 0.849 31.5%, 0.937 38.1%, 0.968 41.8%, 0.991 45.7%, 1.006 50.1%, 1.015 55%, 1.017 63.9%, 1.001)'
css += f'''
/* ---------- type ---------- */
:root[data-font="grotesque-bold"] {{
  --heading-weight: 700;
  --heading-tracking: -0.03em;
  --figure-weight: 650;
}}
:root[data-font="geist"] {{
  --ff-sans: "Geist Variable", "Geist", ui-sans-serif, system-ui, sans-serif;
  --ff-heading: "Geist Variable", "Geist", ui-sans-serif, system-ui, sans-serif;
  --ff-mono: "Geist Mono Variable", "Geist Mono", ui-monospace, monospace;
  --ff-figure: "Geist Variable", "Geist", ui-sans-serif, sans-serif;
  --heading-tracking: -0.024em;
  --figure-weight: 600;
  --figure-tracking: -0.035em;
}}
:root[data-font="hanken"] {{
  --ff-sans: "Hanken Grotesk Variable", "Hanken Grotesk", ui-sans-serif, system-ui, sans-serif;
  --ff-heading: "Hanken Grotesk Variable", "Hanken Grotesk", ui-sans-serif, sans-serif;
  --ff-mono: "JetBrains Mono Variable", "JetBrains Mono", ui-monospace, monospace;
  --ff-figure: "Hanken Grotesk Variable", "Hanken Grotesk", ui-sans-serif, sans-serif;
  --heading-weight: 450;
  --heading-tracking: -0.02em;
  --figure-weight: 400;
  --eyebrow-size: 11px;
  --eyebrow-weight: 600;
  --eyebrow-tracking: 0.07em;
  --eyebrow-transform: uppercase;
}}

/* ---------- shape ---------- */
:root[data-shape="rounded"] {{
  --radius: 0.6875rem;
}}
:root[data-shape="crisp"] {{
  --radius: 0.5rem;
}}

/* ---------- backdrop ---------- */
:root[data-bg="plain"] {{
  --page-texture: none;
}}

/* ---------- motion ---------- */
:root[data-motion="silk"] {{
  --lumen-spring: cubic-bezier(0.16, 1, 0.3, 1); --lumen-dur: 720ms; --lumen-stagger: 70ms; --lumen-enter-y: 10px; --lumen-enter-scale: 1; --lumen-enter-blur: 6px;
}}
:root[data-motion="spring"] {{
  --lumen-spring: {SOFT}; --lumen-dur: 520ms; --lumen-stagger: 45ms; --lumen-enter-y: 12px; --lumen-enter-scale: 0.97; --lumen-enter-blur: 0px;
}}
:root[data-motion="bounce"] {{
  --lumen-dur: 780ms; --lumen-stagger: 60ms; --lumen-enter-y: 26px; --lumen-enter-scale: 0.88; --lumen-enter-blur: 0px;
}}
:root[data-motion="snap"] {{
  --lumen-spring: cubic-bezier(0.2, 0.9, 0.3, 1); --lumen-dur: 220ms; --lumen-stagger: 18ms; --lumen-enter-y: 4px; --lumen-enter-scale: 0.99; --lumen-enter-blur: 0px;
}}
:root[data-motion="cinematic"] {{
  --lumen-spring: cubic-bezier(0.16, 1, 0.3, 1); --lumen-dur: 1100ms; --lumen-stagger: 110ms; --lumen-enter-y: 36px; --lumen-enter-scale: 0.96; --lumen-enter-blur: 14px;
}}

/* ---------- the few things tokens cannot say ---------- */
/* Small text stays plain: only the page title keeps the display face. Section
   and panel titles take the sans at a weight that holds up at their size. */
@layer base {{
  :root :is(h2, h3, h4) {{
    font-family: var(--ff-sans);
    font-weight: max(550, var(--heading-weight));
    letter-spacing: -0.012em;
  }}
}}
body {{
  background-attachment: fixed;
}}
:is(.panel, .atelier-masthead) {{
  -webkit-backdrop-filter: var(--lumen-glass);
  backdrop-filter: var(--lumen-glass);
}}
@media (prefers-reduced-motion: no-preference) {{
  .atelier-enter > * {{
    animation: lumen-enter var(--lumen-dur) var(--lumen-spring) backwards;
    animation-delay: calc(var(--enter-index, 0) * var(--lumen-stagger));
  }}
  .meter-fill {{
    animation-timing-function: var(--lumen-spring);
    animation-duration: var(--lumen-dur);
  }}
}}
@keyframes lumen-enter {{
  from {{
    opacity: 0;
    transform: translateY(var(--lumen-enter-y)) scale(var(--lumen-enter-scale));
    filter: blur(var(--lumen-enter-blur));
  }}
}}
'''
open(out, 'w').write(css)
print('wrote', out, len(css))
