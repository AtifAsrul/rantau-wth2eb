// One animemake stage (one WebGL canvas) for every 3D object on the page: the gasing and the tingkat share it.
let stage: Promise<any> | null = null;

export const getStage = () => (stage ??= Promise.all([
  import('../vendor/animemake/kit/views.js'),
  import('../vendor/animemake/specs/palette.js'),
]).then(([{ createStage }, { PALETTE }]) => createStage({ zIndex: 4, palette: PALETTE })));
