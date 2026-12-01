#!/usr/bin/env node
/**
 * Codifica el video del hero en una escalera adaptativa (AV1 + H.264).
 *
 *   npm run video:hero -- ruta/al/master.mp4 musica.wav
 *
 * Requiere ffmpeg en el PATH (Windows: `winget install Gyan.FFmpeg`).
 * Genera en public/assets/videos/hero/:
 *   hero-3840x1568.av1.mp4 · hero-3840x1568.h264.mp4 (4K UHD de ancho, sólo pantallas grandes)
 *   hero-1080.av1.mp4 · hero-1080.h264.mp4
 *   hero-720.av1.mp4  · hero-720.h264.mp4    (móvil)
 *   hero-poster.webp  · hero-lqip.webp
 * El servidor detecta automáticamente qué archivos existen y el navegador elige la versión
 * según ancho de pantalla × densidad, conexión (Save-Data / 3G) y soporte AV1.
 * Todas las versiones llevan sólo la música AAC 128 kbps: el botón “Audio” la activa al hacer clic.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const input = process.argv[2];
const music = process.argv[3];
if (!input || !existsSync(input) || !music || !existsSync(music)) {
  console.error('Indica el master y la pista musical: npm run video:hero -- C:\\ruta\\master.mp4 C:\\ruta\\musica.wav');
  process.exit(1);
}
const out = process.env.HERO_OUTPUT_DIR ? path.resolve(process.env.HERO_OUTPUT_DIR) : path.join(root, 'public/assets/videos/hero');
mkdirSync(out, { recursive: true });

// El loop termina antes de la placa de marca que lleva el master original.
const DURATION = 48.96;
// Conserva el formato panorámico que ya usa el hero (120:49) con recorte centrado,
// nunca deformando el metraje. La fuente disponible es Full HD; el 4K resultante se amplía.
const CROP = process.env.HERO_CROP || 'crop=iw:trunc(iw*49/120/2)*2:0:(ih-oh)/2';
const GRADE = '';
// The soundtrack's strongest pulse grid is about 166.7 BPM; every edit lands on an 8-pulse bar.
const SPEED_CURVE = [
  { sourceStart: 0, sourceEnd: 9.5, outputDuration: 8.64 },
  { sourceStart: 9.5, sourceEnd: 14.3, outputDuration: 5.76 },
  { sourceStart: 14.3, sourceEnd: 21.3, outputDuration: 5.76 },
  { sourceStart: 21.3, sourceEnd: 26.5, outputDuration: 5.76 },
  { sourceStart: 26.5, sourceEnd: 35, outputDuration: 5.76 },
  { sourceStart: 35, sourceEnd: 48, outputDuration: 8.64 },
  { sourceStart: 48, sourceEnd: 54, outputDuration: 5.76 },
  { sourceStart: 54, sourceEnd: 55.716667, outputDuration: 2.88 }
];
// Start on the detected 0.36 s pulse grid at an exact 25 fps frame boundary.
const MUSIC_OFFSET = 45.28;
const LOOP_CROSSFADE = 0.72;
const FRAMES_PER_BAR = 72;
const OUTPUT_FPS = 25;
const outputDuration = SPEED_CURVE.reduce((total, segment) => total + segment.outputDuration, 0);
if (Math.abs(outputDuration - DURATION) > 0.001) {
  throw new Error(`La curva de velocidad suma ${outputDuration}s; debe sumar ${DURATION}s.`);
}
if (SPEED_CURVE.some(({ outputDuration: segmentDuration }) =>
  Math.abs(segmentDuration * OUTPUT_FPS - Math.round(segmentDuration * OUTPUT_FPS)) > 0.001
  || Math.round(segmentDuration * OUTPUT_FPS) % FRAMES_PER_BAR !== 0
)) {
  throw new Error('Cada tramo de velocidad debe terminar en un compás completo de 72 fotogramas.');
}
const ladder = [
  { h: 1568, av1Crf: 32, x264Crf: 20, maxrate: '16M' },
  { h: 1080, av1Crf: 38, x264Crf: 25, maxrate: '3.5M' },
  { h: 720, av1Crf: 40, x264Crf: 26, maxrate: '1.8M' },
  { h: 392, av1Crf: 40, x264Crf: 26, maxrate: '1.2M' }
];

const run = (args) => {
  console.log('ffmpeg', args.join(' '));
  const r = spawnSync('ffmpeg', ['-hide_banner', '-y', ...args], { stdio: 'inherit' });
  if (r.status !== 0) process.exit(r.status ?? 1);
};
const videoFilterGraph = (height) => {
  const split = SPEED_CURVE.map((_, index) => `[src${index}]`).join('');
  const trims = SPEED_CURVE.map(({ sourceStart, sourceEnd, outputDuration }, index) => {
    const sourceDuration = sourceEnd - sourceStart;
    return `[src${index}]trim=start=${sourceStart}:end=${sourceEnd},setpts=(PTS-STARTPTS)*${outputDuration / sourceDuration}[seg${index}]`;
  }).join(';');
  const concat = `${SPEED_CURVE.map((_, index) => `[seg${index}]`).join('')}concat=n=${SPEED_CURVE.length}:v=1:a=0`;
  const bodyDuration = DURATION - LOOP_CROSSFADE;
  return `[0:v]split=${SPEED_CURVE.length}${split};${trims};${concat},${[CROP, GRADE, `scale=-2:${height}:flags=lanczos`, `fps=${OUTPUT_FPS}`].filter(Boolean).join(',')},split=3[bodyIn][tailIn][headIn];[bodyIn]trim=start=0:duration=${bodyDuration},setpts=PTS-STARTPTS[body];[tailIn]trim=start=${bodyDuration}:duration=${LOOP_CROSSFADE},setpts=PTS-STARTPTS[tail];[headIn]trim=start=0:duration=${LOOP_CROSSFADE},setpts=PTS-STARTPTS[head];[tail][head]xfade=transition=fade:duration=${LOOP_CROSSFADE}:offset=0[loopEnd];[body][loopEnd]concat=n=2:v=1:a=0[vout]`;
};
const audioInputs = ['-i', input, '-ss', String(MUSIC_OFFSET), '-i', music];
const audioFilterGraph = `[1:a]aresample=48000,asplit=2[musicMain][musicLoop];[musicMain]atrim=start=0:duration=${DURATION},asetpts=PTS-STARTPTS[musicTail];[musicLoop]atrim=start=0:duration=${LOOP_CROSSFADE},asetpts=PTS-STARTPTS[musicHead];[musicTail][musicHead]acrossfade=d=${LOOP_CROSSFADE}:c1=exp:c2=exp,loudnorm=I=-14:TP=-1.5:LRA=7,afade=t=in:st=0:d=0.08[aout]`;
const common = (h) => [
  ...audioInputs,
  ...(DURATION ? ['-t', String(DURATION)] : []),
  '-filter_complex', `${videoFilterGraph(h)};${audioFilterGraph}`,
  '-map', '[vout]', '-map', '[aout]',
  '-pix_fmt', 'yuv420p', '-g', '50', '-movflags', '+faststart', '-c:a', 'aac', '-b:a', '128k', '-ar', '48000', '-ac', '2'
];

for (const r of ladder) {
  const width = Math.round((r.h * 120 / 49) / 2) * 2;
  const name = r.h === 1568 ? `${width}x${r.h}` : String(r.h);
  run([...common(r.h), '-c:v', 'libsvtav1', '-preset', '6', '-crf', String(r.av1Crf), '-svtav1-params', 'tune=0', path.join(out, `hero-${name}.av1.mp4`)]);
  run([...common(r.h), '-c:v', 'libx264', '-preset', 'slow', '-profile:v', 'high', '-crf', String(r.x264Crf), '-maxrate', r.maxrate, '-bufsize', r.maxrate.replace('M', '') * 2 + 'M', path.join(out, `hero-${name}.h264.mp4`)]);
}
run(['-ss', '3', '-i', input, '-frames:v', '1', '-vf', [CROP, GRADE, 'scale=1920:-2'].filter(Boolean).join(','), '-q:v', '78', path.join(out, 'hero-poster.webp')]);
run(['-ss', '3', '-i', input, '-frames:v', '1', '-vf', `${CROP},scale=32:-2`, path.join(out, 'hero-lqip.webp')]);
console.log('\nListo. Reinicia `npm run dev`: el hero usará automáticamente las nuevas versiones.');
