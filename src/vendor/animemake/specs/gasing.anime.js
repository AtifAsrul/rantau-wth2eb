// Gasing (Malaysian spinning top), about 10 cm across. 1 unit = 1 mm; Y is the spin axis, the steel tip at the origin.
// Every part is built in object coordinates and pivots on the tip, where a real top spins and wobbles.
// Interaction: flick to spin -> set every part's rot to [0, +720.., 0] on a slow spring, kick rot x/z for the wobble.
import { around, at, cyl, lathe, merge } from '../kit/shapes.js'
import { PALETTE } from './palette.js'

const TIP = [0, 0, 0]

export default {
  name: 'gasing',
  palette: PALETTE,
  spanX: 122, spanY: 122,  // 102 across the band, 65 tall, room for the wobble
  center: [0, 33, 0],
  view: { tilt: 22, roll: 0, yaw: 0 },  // the dome and its marks show on top and the cone under it: a top, not a plate
  parts: [
    // turned hardwood body: shallow cone underneath, a rounded shoulder, a low dome and a short stem on top
    { id: 'body', pivot: TIP,
      geo: () => lathe([[0, 12], [5, 12], [18, 20], [34, 28], [46, 33], [49, 36], [49, 42], [44, 46], [30, 50], [12, 53], [7, 54], [7, 61], [5, 64], [0, 65]], 72),
      // painted marks: three dots and a band on the dome, so the spin reads
      extra: () => merge([
        around(at(cyl(4.5, 0.8, 18), 0, 0, 0, 0, 12), 3, 28, 50.9),
        lathe([[38, 47.9], [42, 46.8], [42, 47.6], [38, 48.7], [38, 47.9]], 72),
        at(cyl(7.3, 0.6, 18), 0, 61, 0),
      ]) },
    // iron band round the shoulder (the striking edge of a gasing pangkah)
    { id: 'band', pivot: TIP, geo: () => lathe([[46.5, 35], [51, 36], [51, 42], [46.5, 43], [46.5, 35]], 72) },
    // steel spike it spins on
    { id: 'spike', pivot: TIP, geo: () => lathe([[0, 0], [1.2, 0.8], [3, 6], [3.4, 13], [0, 13]], 18) },
  ],
}
