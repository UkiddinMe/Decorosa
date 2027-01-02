"""The site's videos, compressed for the web; used by the build-*.py scripts. Needs an ffmpeg
with libx264 — the `FFMPEG` env var, else `imageio_ffmpeg`'s bundled binary, else `ffmpeg`
on PATH."""
import os
import subprocess


def ffmpeg() -> str:
    if os.environ.get('FFMPEG'):
        return os.environ['FFMPEG']
    try:
        import imageio_ffmpeg

        return imageio_ffmpeg.get_ffmpeg_exe()
    except ImportError:
        return 'ffmpeg'


def encode(inputs: list, out: str, width: int, fps: int | None = None, crf: int = 26, crop: str = '') -> None:
    """H.264 baseline-friendly mp4: muted, without metadata, yuv420p, moov atom up front so
    it starts streaming at once. `crop` is ffmpeg's `w:h:x:y`, on the source."""
    filters = f'crop={crop},' * bool(crop) + f'scale={width}:-2:flags=lanczos'
    args = [ffmpeg(), '-y', '-loglevel', 'error', *inputs, '-an', '-map_metadata', '-1',
            '-vf', filters, '-c:v', 'libx264', '-preset', 'slow',
            '-crf', str(crf), '-pix_fmt', 'yuv420p', '-movflags', '+faststart']
    if fps:
        args += ['-r', str(fps)]
    subprocess.run([*args, out], check=True)
    print(f'{os.path.basename(out)} {os.path.getsize(out) // 1024} KB')
