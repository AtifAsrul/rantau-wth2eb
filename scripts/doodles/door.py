# Turns one Higgsfield clip into a scroll-scrubbed film: python3 scripts/doodles/door.py clip.mp4 <name>
#   -> public/films/<name>.mp4       16:9 centre crop, at most 960 wide
#      public/films/<name>-tall.mp4  4:5 centre crop for phones, at most 768 wide
#      public/films/<name>.jpg, <name>-end.jpg (first and last frame), <name>-tall.jpg
# Paper cleaned and ink re-coloured with process.py's filter. Every frame is a keyframe (-g 1 -bf 0), so setting
# video.currentTime from scroll lands at once instead of decoding from the last keyframe. No audio.
import re, subprocess, sys
from pathlib import Path
from process import REINK, ROOT

FILMS = ROOT / 'public/films'
VIEWS = {  # commas inside expressions are escaped for the filtergraph
    '': "crop='min(iw\\,ih*16/9)':'min(ih\\,iw*9/16)',scale='trunc(min(960\\,iw)/2)*2':-2:flags=lanczos",
    '-tall': "crop='min(iw\\,ih*4/5)':'min(ih\\,iw*5/4)',scale='trunc(min(768\\,iw)/2)*2':-2:flags=lanczos",
}
X264 = ['-an', '-c:v', 'libx264', '-preset', 'slow', '-crf', '26', '-g', '1', '-bf', '0', '-pix_fmt', 'yuv420p', '-movflags', '+faststart']
FF = ['ffmpeg', '-nostdin', '-y', '-v', 'error']


def main(clip, name):
    clip = Path(clip)
    if not clip.exists():
        sys.exit(f'door.py: no such clip: {clip}')
    if not re.fullmatch(r'[a-z0-9][a-z0-9-]*', name):
        sys.exit('door.py: name must be lower-case letters, digits and dashes')
    FILMS.mkdir(parents=True, exist_ok=True)
    for suffix, view in VIEWS.items():
        film = FILMS / f'{name}{suffix}.mp4'
        subprocess.run(FF + ['-i', str(clip), '-vf', f'{view},{REINK}'] + X264 + [str(film)], check=True)
        subprocess.run(FF + ['-i', str(film), '-frames:v', '1', '-q:v', '4', str(FILMS / f'{name}{suffix}.jpg')], check=True)
        types = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'frame=pict_type,width,height',
                                '-of', 'csv=p=0', str(film)], check=True, capture_output=True, text=True).stdout.split()
        # lines are w,h,type; the last one may end in a stray comma
        assert types and all(t.split(',')[2] == 'I' for t in types), f'{film.name}: not all-intra'
        print(f'{film.name:16} {"x".join(types[0].split(",")[:2])}  {len(types)} frames, all intra  '
              f'{film.stat().st_size // 1024} KB')
    # last frame: seek near the end and keep overwriting the one jpg
    subprocess.run(FF + ['-sseof', '-1', '-i', str(FILMS / f'{name}.mp4'), '-update', '1', '-q:v', '4',
                         str(FILMS / f'{name}-end.jpg')], check=True)


if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit('usage: python3 scripts/doodles/door.py <clip.mp4> <name>')
    main(*sys.argv[1:])
