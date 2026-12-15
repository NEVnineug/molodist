from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
import sys
def text_path(fontfile, text, size, x0, baseline, tracking=0):
    f=TTFont(fontfile); gs=f.getGlyphSet(); cmap=f.getBestCmap(); upm=f['head'].unitsPerEm; s=size/upm
    pen=SVGPathPen(gs); x=x0
    for ch in text:
        g=cmap.get(ord(ch))
        if g is None: x+=size*0.3; continue
        tp=TransformPen(pen,(s,0,0,-s,x,baseline)); gs[g].draw(tp)
        x+=gs[g].width*s+tracking
    return pen.getCommands(), x
mark='<path d="M76 27L92 60L42 141H4Z M132 33L146 60L80 167L63 141Z M154 81L188 141H154L136 107Z"/>'
# mark spans y 27..167 (140 tall). Wordmark to the right.
w1,xe1=text_path('rc700.ttf','MOLODIST',90,232,124,-0.5)
w2,xe2=text_path('rc500.ttf','ІНВЕСТИЦІЙНА ГРУПА',13,236,160,(xe1-236- 0)/1 and 0)
# compute tracking so line2 spans same width as line1
f=TTFont('rc500.ttf');gs=f.getGlyphSet();cm=f.getBestCmap();upm=f['head'].unitsPerEm
t='ІНВЕСТИЦІЙНА ГРУПА'; natural=sum(gs[cm[ord(c)]].width for c in t)*13/upm
track=((xe1-1)-236-natural)/(len(t)-1)
w2,xe2=text_path('rc500.ttf',t,13,236,160,track)
W=int(xe1+4)
svg=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 20 {W} 152" fill="currentColor"><g>{mark}</g><path d="{w1}"/><path d="{w2}"/></svg>'
open(sys.argv[1],'w').write(svg)
open(sys.argv[2],'w').write('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 20 192 152" fill="currentColor">'+mark+'</svg>')
print(W, track)
