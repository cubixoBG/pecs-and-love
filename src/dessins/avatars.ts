/** Persos des potes, dessinés sur une grille de 200 : gros buste, lumière de face, accessoire propre à chacun. */
type Options = {
  peau: string;
  trait: string;
  fond: string;
  /** Couleur des pectoraux si elle diffère du reste. */
  pecs?: string;
  derriere?: string;
  torse?: string;
  tete: string;
  devant?: string;
};

/** Mélange deux couleurs #RRGGBB. */
function melange(a: string, b: string, part: number) {
  const voie = (c: string, i: number) => parseInt(c.slice(i, i + 2), 16);
  return '#' + [1, 3, 5].map((i) => Math.round(voie(a, i) * (1 - part) + voie(b, i) * part).toString(16).padStart(2, '0')).join('');
}

const miroir = (d: string) => `${d}<g transform="translate(200 0) scale(-1 1)">${d}</g>`;
/** Forme peinte : fond, ombres et lumières découpées à l'intérieur, puis contour. */
let numero = 0;
function forme(d: string, fond: string, dedans = '') {
  const id = `f${numero++}`;
  return `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${fond}"/><g clip-path="url(#${id})">${dedans}</g><path d="${d}" fill="none" §/>`;
}
const plein = (d: string, couleur: string) => `<path d="${d}" fill="${couleur}"/>`;
const ligne = (d: string) => `<path d="${d}" fill="none" ~/>`;

const rayons = Array.from({ length: 12 }, (_, i) => {
  const point = (a: number) => `${(100 + 170 * Math.cos(a)).toFixed(1)} ${(80 + 170 * Math.sin(a)).toFixed(1)}`;
  const a = (i * Math.PI) / 6;
  return `M100 80L${point(a)}L${point(a + Math.PI / 12)}Z`;
}).join('');

function perso({ peau, trait, fond, pecs = peau, derriere = '', torse = '', tete, devant = '' }: Options) {
  const id = `fond${numero++}`;
  const pecOmbre = melange(pecs, trait, 0.32);
  const pecClair = melange(pecs, '#ffffff', 0.28);
  const bras = miroir(
    forme(
      'M142 124C160 106 192 116 201 146C208 170 206 192 204 212H158C154 186 140 152 142 124Z',
      'PEAU',
      plein('M176 108C196 130 196 160 184 212H214V108Z', 'OMBRE') +
        plein('M154 172C168 162 186 162 204 172V182C186 172 170 174 157 184Z', 'OMBRE') +
        plein('M152 124C162 116 176 118 182 128C172 126 162 130 156 140C152 136 150 130 152 124Z', 'CLAIR') +
        plein('M164 184C170 180 178 180 182 184C176 188 170 194 168 206C163 200 161 190 164 184Z', 'CLAIR')
    ) + ligne('M158 150C166 142 178 142 186 150M157 176C168 167 186 166 200 174M176 150C180 156 181 162 180 167')
  );
  const buste = forme(
    'M72 88H128C132 104 146 112 160 120C170 150 162 186 154 212H46C38 186 30 150 40 120C54 112 68 104 72 88Z',
    'PEAU',
    `<ellipse cx="100" cy="104" rx="46" ry="20" fill="OMBRE"/>${miroir(
      plein('M134 110C142 114 150 118 158 122C152 128 142 126 134 118Z', 'CLAIR') +
        plein('M100 142C112 130 144 128 157 142C164 162 156 182 136 186C120 189 106 184 100 178Z', pecs) +
        plein('M100 178C120 184 146 178 157 144C164 162 156 184 136 188C120 190 106 186 100 180Z', pecOmbre) +
        plein('M108 145C118 137 134 136 143 141C134 144 118 148 110 154C106 152 105 148 108 145Z', pecClair) +
        plein('M104 194H122C126 200 126 206 124 212H104Z', 'CLAIR')
    )}`
  );
  const muscles =
    miroir(ligne('M104 133C116 126 132 126 146 131M112 110C111 118 107 126 103 131M100 142C112 130 144 128 157 142C164 162 156 184 136 188C120 190 106 186 100 180M104 194H122C126 200 126 206 124 212M140 196C140 202 138 208 136 212')) +
    ligne('M100 136V212');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><defs><radialGradient id="${id}" cx="100" cy="76" r="125" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${melange(fond, '#ffffff', 0.22)}"/><stop offset="1" stop-color="${melange(fond, '#000000', 0.35)}"/></radialGradient><clipPath id="${id}c"><rect width="200" height="200" rx="46"/></clipPath></defs><g clip-path="url(#${id}c)"><rect width="200" height="200" fill="url(#${id})"/><path d="${rayons}" fill="#ffffff" fill-opacity="0.07"/>${derriere}${bras}${buste}${muscles}${torse}${tete}${devant}</g></svg>`
    .replaceAll('§', `stroke="${trait}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"`)
    .replaceAll('~', `stroke="${trait}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"`)
    .replaceAll('PEAU', peau)
    .replaceAll('OMBRE', melange(peau, trait, 0.32))
    .replaceAll('CLAIR', melange(peau, '#ffffff', 0.28))
    .replaceAll('TRAIT', trait);
}

/** Yeux en colère. `y` : hauteur du regard. */
const regard = (y: number, blanc = '#FFFFFF', iris = 'TRAIT', sourcil = 'TRAIT') =>
  `<g transform="translate(0 ${y - 70})">${miroir(
    plein('M103 72C110 80 122 82 131 74L132 62L104 66Z', 'OMBRE') +
      `<path d="M106 70L128 62C129 71 124 77 117 77C111 77 107 74 106 70Z" fill="${blanc}" ~/><circle cx="116" cy="71" r="3.6" fill="${iris}"/><circle cx="117.2" cy="69.8" r="1.1" fill="#FFFFFF"/>` +
      plein('M102 70C112 66 121 56 134 53C136 57 135 61 132 64C122 64 114 70 105 75C102 74 101 72 102 70Z', sourcil)
  )}</g>`;

const CRANE = 'M100 22C124 22 137 37 137 58C138 66 139 73 137 82L129 101C121 110 111 113 100 113C89 113 79 110 71 101L63 82C61 73 62 66 63 58C63 37 76 22 100 22Z';
const FIN = 'M100 24C122 24 134 38 134 58C135 74 130 90 120 101C113 108 107 112 100 112C93 112 87 108 80 101C70 90 65 74 66 58C66 38 78 24 100 24Z';
const modele = miroir(plein('M124 20C132 46 132 84 114 116H150V20Z', 'OMBRE') + plein('M104 104C108 101 113 102 115 105C112 108 107 109 104 108Z', 'CLAIR') + plein('M118 82C124 80 129 81 131 84C127 88 121 88 117 86Z', 'CLAIR'));
const oreille = miroir('<path d="M135 62C144 56 149 63 146 72C144 81 139 85 134 82Z" fill="PEAU" §/>' + ligne('M139 67C142 67 142 72 139 76'));
const visage = (d = CRANE) => oreille + forme(d, 'PEAU', modele);
const nez = plein('M92 84C94 90 106 90 108 84L105 74H95Z', 'CLAIR') + ligne('M91 82C89 88 94 90 97 88M109 82C111 88 106 90 103 88');

export const avatars = {
  colosse: {
    nom: 'Le Colosse',
    svg: perso({
      peau: '#63C142',
      trait: '#10300F',
      fond: '#7A3FA8',
      tete:
        visage() +
        `<path d="M61 62C50 34 64 14 84 16C94 6 112 8 118 14C138 14 150 36 139 62L132 46L124 52L118 38L108 48L98 36L90 49L80 39L74 53L67 47Z" fill="#1B3318" §/>` +
        ligne('M84 18C78 22 74 28 73 34M116 16C122 20 127 26 128 34M100 13C98 18 98 24 99 28') +
        regard(68) +
        nez +
        '<path d="M80 94C92 88 108 88 120 94C119 105 111 108 100 108C89 108 81 105 80 94Z" fill="#FFFFFF" §/>' +
        ligne('M81 99C92 97 108 97 119 99M90 91V106M100 90V108M110 91V106'),
      devant: miroir(
        forme('M212 160C188 150 158 148 138 152L134 188C160 196 190 204 212 206Z', 'PEAU', plein('M130 180C160 184 190 190 214 192V214H130Z', 'OMBRE') + plein('M144 156C160 153 182 156 198 162C184 164 162 164 144 164Z', 'CLAIR')) +
          forme('M101 152C104 144 134 142 141 150C146 162 146 180 140 190C132 196 106 196 101 188Z', 'PEAU', plein('M101 182C116 188 132 186 146 176V200H101Z', 'OMBRE') + plein('M106 150H122V155H106Z', 'CLAIR')) +
          ligne('M102 160H121M102 170H122M102 180H121M121 152C125 160 125 180 121 192M126 164C134 162 140 166 141 172')
      ),
    }),
  },
  gorille: {
    nom: 'Le Gorille',
    svg: perso({
      peau: '#59636F',
      trait: '#11161B',
      fond: '#2E8B6B',
      pecs: '#8D8580',
      tete:
        forme('M100 6C126 8 144 32 146 62C152 84 140 108 122 114C110 119 90 119 78 114C60 108 48 84 54 62C56 32 74 8 100 6Z', 'PEAU', miroir(plein('M124 8C142 40 146 84 122 120H160V8Z', 'OMBRE')) + plein('M84 20C92 12 108 12 116 20C108 20 104 28 100 36C96 28 92 20 84 20Z', 'CLAIR')) +
        miroir('<path d="M145 62C154 58 157 68 154 76C151 82 147 83 145 80Z" fill="#A8978C" §/>') +
        forme('M100 50C112 40 134 42 138 58C140 68 134 74 132 80C142 96 128 114 100 114C72 114 58 96 68 80C66 74 60 68 62 58C66 42 88 40 100 50Z', '#A8978C', miroir(plein('M132 80C134 96 120 106 100 106V118H150V80Z', '#7C6D64')) + plein('M80 84C90 78 110 78 120 84C110 84 90 84 80 84Z', '#C9BAAF')) +
        plein('M62 56C70 42 90 44 100 52C110 44 130 42 138 56L134 64C122 58 110 62 100 66C90 62 78 58 66 64Z', '#3B434C') +
        regard(70, '#FFD27A') +
        plein('M88 84C90 78 98 80 98 86C96 89 90 88 88 84ZM112 84C110 78 102 80 102 86C104 89 110 88 112 84Z', 'TRAIT') +
        '<path d="M76 96C90 91 110 91 124 96C120 107 110 109 100 109C90 109 80 107 76 96Z" fill="#5B1E22" §/><path d="M82 95L86 104L90 94ZM118 95L114 104L110 94Z" fill="#FFFFFF" ~/>' +
        '<path d="M92 94H108V98H92Z" fill="#FFFFFF" ~/>',
    }),
  },
  taureau: {
    nom: 'Le Taureau',
    svg: perso({
      peau: '#A64B2A',
      trait: '#2A0F07',
      fond: '#D98A2B',
      tete:
        miroir(
          forme('M126 42C150 46 168 34 166 4C190 26 184 66 130 64Z', '#F6E9CF', plein('M126 58C156 60 178 44 176 14H196V74H126Z', '#D3B98F')) +
            forme('M132 62C146 56 162 60 168 70C158 80 142 80 132 74Z', 'PEAU', plein('M140 67C150 64 158 67 162 70C154 74 146 74 140 72Z', '#E3A58C'))
        ) +
        forme('M100 22C122 22 136 34 136 54C136 68 130 78 128 90L122 104C116 116 84 116 78 104L72 90C70 78 64 68 64 54C64 34 78 22 100 22Z', 'PEAU', modele) +
        '<path d="M74 34C76 14 92 12 100 14C112 10 126 18 126 36L118 32L113 46L106 38L99 52L92 39L85 46L82 32Z" fill="#3A170C" §/>' +
        regard(66) +
        forme('M100 82C118 80 132 88 132 100C132 113 116 118 100 118C84 118 68 113 68 100C68 88 82 80 100 82Z', '#E7B294', plein('M66 104C84 114 116 114 134 104V124H66Z', '#C2805F') + plein('M84 87C94 83 106 83 116 87C106 88 94 88 84 87Z', '#F8D6C2')) +
        plein('M78 96C82 90 91 92 91 98C87 103 80 101 78 96ZM122 96C118 90 109 92 109 98C113 103 120 101 122 96Z', 'TRAIT') +
        ligne('M84 111C94 108 106 108 116 111') +
        '<path d="M88 99C84 122 116 122 112 99" fill="none" stroke="TRAIT" stroke-width="9" stroke-linecap="round"/><path d="M88 99C84 122 116 122 112 99" fill="none" stroke="#FFC83D" stroke-width="5" stroke-linecap="round"/>' +
        miroir('<path d="M134 102C142 96 150 100 150 106C158 104 164 110 160 116C154 122 144 120 140 114C134 114 130 108 134 102Z" fill="#FFFFFF" fill-opacity="0.85"/>'),
    }),
  },
  ours: {
    nom: 'L’Ours',
    svg: perso({
      peau: '#8C5836',
      trait: '#24110A',
      fond: '#4F8A3C',
      pecs: '#A97147',
      tete:
        miroir('<circle cx="138" cy="30" r="17" fill="PEAU" §/><circle cx="138" cy="31" r="8.5" fill="#D9A27C"/>') +
        forme('M100 16C128 16 146 34 146 60L152 72L144 78L148 90L138 94C132 110 118 118 100 118C82 118 68 110 62 94L52 90L56 78L48 72L54 60C54 34 72 16 100 16Z', 'PEAU', miroir(plein('M130 14C140 50 138 90 116 122H160V14Z', 'OMBRE')) + plein('M80 30C90 22 110 22 120 30C112 32 108 40 100 46C92 40 88 32 80 30Z', 'CLAIR')) +
        regard(60) +
        forme('M100 66C116 66 128 78 128 92C128 110 116 118 100 118C84 118 72 110 72 92C72 78 84 66 100 66Z', '#E8C69D', miroir(plein('M120 70C126 90 120 108 104 120H134V70Z', '#C99B6E'))) +
        '<path d="M80 90C92 94 108 94 120 90C121 108 112 114 100 114C88 114 79 108 80 90Z" fill="#7A1F2B" §/>' +
        plein('M90 108C95 102 105 102 110 108C107 112 93 112 90 108Z', '#E8737F') +
        '<path d="M83 91L87 103L92 93ZM117 91L113 103L108 93Z" fill="#FFFFFF" ~/>' +
        '<path d="M88 72C94 69 106 69 112 72C112 79 106 84 100 85C94 84 88 79 88 72Z" fill="TRAIT"/><path d="M93 73C96 72 101 72 103 73" stroke="#FFFFFF" stroke-opacity="0.6" stroke-width="2" stroke-linecap="round"/>' +
        ligne('M100 85V92'),
      torse: miroir(ligne('M120 152L126 150M130 156L137 153M118 162L124 160')),
    }),
  },
  lion: {
    nom: 'Le Lion',
    svg: perso({
      peau: '#F0AE42',
      trait: '#3A1B06',
      fond: '#2F6FB0',
      tete:
        '<path d="M100 -6L114 6L132 -2L138 14L158 14L156 34L174 44L164 60L178 76L162 88L166 108L148 110L142 128L124 122L112 140L100 128L88 140L76 122L58 128L52 110L34 108L38 88L22 76L36 60L26 44L44 34L42 14L62 14L68 -2L86 6Z" fill="#8E3512" §/>' +
        '<path d="M100 8L112 18L128 12L132 28L148 32L144 48L156 60L146 72L152 88L138 94L136 110L120 108L110 122L100 114L90 122L80 108L64 110L62 94L48 88L54 72L44 60L56 48L52 32L68 28L72 12L88 18Z" fill="#CF5A1B"/>' +
        miroir('<path d="M130 34C140 26 150 34 146 44C142 52 136 52 131 48Z" fill="PEAU" §/>') +
        forme('M100 26C122 26 134 40 134 60C134 72 130 80 128 92C122 108 112 114 100 114C88 114 78 108 72 92C70 80 66 72 66 60C66 40 78 26 100 26Z', 'PEAU', modele + plein('M90 32H110L104 74H96Z', 'CLAIR')) +
        ligne('M92 34L96 42M108 34L104 42M100 32V42') +
        regard(64, '#FFF3C4') +
        miroir(forme('M100 88C108 82 124 86 124 96C124 106 108 108 100 100Z', '#FBE3B4')) +
        '<path d="M86 100C92 104 108 104 114 100C113 111 108 113 100 113C92 113 87 111 86 100Z" fill="#7A1F2B" §/><path d="M89 102L92 109L95 103ZM111 102L108 109L105 103Z" fill="#FFFFFF" ~/>' +
        '<path d="M88 78C94 75 106 75 112 78L104 88C102 90 98 90 96 88Z" fill="#7B2E22" §/>' +
        ligne('M100 89V98') +
        plein('M112 92h2v2h-2zM117 95h2v2h-2zM86 92h2v2h-2zM81 95h2v2h-2z', 'TRAIT') +
        '<path d="M74 82L84 90M79 80L76 90" stroke="#B5432E" stroke-width="2.6" stroke-linecap="round"/>',
    }),
  },
  requin: {
    nom: 'Le Requin',
    svg: perso({
      peau: '#4F8FB5',
      trait: '#0B2230',
      fond: '#1FA79A',
      pecs: '#DDEBF0',
      derriere: '<path d="M104 -4C124 -2 150 20 156 62H92C102 40 108 18 104 -4Z" fill="OMBRE" §/>',
      tete:
        forme('M100 10C118 14 140 40 146 70C150 96 130 118 100 118C70 118 50 96 54 70C60 40 82 14 100 10Z', 'PEAU', miroir(plein('M118 12C142 44 146 90 124 122H160V12Z', 'OMBRE')) + plein('M100 14C108 18 114 28 116 36C108 32 92 32 84 36C86 28 92 18 100 14Z', 'CLAIR') + plein('M50 84C70 66 130 66 150 84V124H50Z', '#DDEBF0')) +
        miroir(ligne('M108 44C110 42 113 43 114 46')) +
        regard(58, '#FFFFFF', '#0B2230') +
        '<path d="M60 86C74 74 126 74 140 86C138 106 120 114 100 114C80 114 62 106 60 86Z" fill="#7A1526" §/>' +
        plein('M84 106C92 98 108 98 116 106C110 112 90 112 84 106Z', '#D9566A') +
        '<path d="M62 84L69 95L76 80L83 94L91 78L100 93L109 78L117 94L124 80L131 95L138 84C126 74 74 74 62 84Z" fill="#FFFFFF" ~/><path d="M70 103L76 96L82 109L88 100L94 113H106L112 100L118 109L124 96L130 103C122 112 110 114 100 114C90 114 78 112 70 103Z" fill="#FFFFFF" ~/>',
      torse: miroir(ligne('M136 114C133 119 133 124 136 128M143 117C140 121 140 126 143 130')),
    }),
  },
  golem: {
    nom: 'Le Golem',
    svg: perso({
      peau: '#8D8779',
      trait: '#1D1A15',
      fond: '#B4481F',
      derriere: miroir('<path d="M150 122L148 92L160 78L170 98L168 120Z" fill="#FFB067" §/><path d="M168 122L176 96L188 90L192 112L186 128Z" fill="#FF8A2B" §/><path d="M160 78L159 120M188 90L180 122" stroke="#FFE2B8" stroke-width="2.4"/>'),
      torse:
        '<path d="M116 140L124 156L116 166L124 186M124 156L140 160L150 152M72 134L66 150L78 160L72 180M66 150L52 154M168 130L176 146L170 160L180 176M30 134L24 150L32 164M92 194L98 202" fill="none" stroke="TRAIT" stroke-width="8" stroke-linejoin="round" stroke-linecap="round"/><path d="M116 140L124 156L116 166L124 186M124 156L140 160L150 152M72 134L66 150L78 160L72 180M66 150L52 154M168 130L176 146L170 160L180 176M30 134L24 150L32 164M92 194L98 202" fill="none" stroke="#FF9A3D" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>',
      tete:
        forme('M76 18L118 12L140 34L144 76L128 110L88 118L60 96L56 50Z', 'PEAU', plein('M118 12L140 34L112 44ZM112 44L140 34L144 76L132 82Z', 'OMBRE') + plein('M76 18L118 12L112 44L84 46Z', 'CLAIR') + plein('M60 96L88 118L128 110L132 90L100 104Z', 'OMBRE') + plein('M56 50L76 18L84 46L66 60Z', '#A8A294')) +
        ligne('M76 18L84 46L112 44L118 12M112 44L140 34M84 46L58 54M144 76L132 84L128 110M60 96L70 88') +
        plein('M60 40L76 18L96 15C92 24 84 22 80 30C74 28 70 42 60 40Z', '#6FA03A') +
        miroir('<path d="M104 72L134 58L132 76L112 80Z" fill="TRAIT"/><path d="M109 72L129 64L128 73L113 76Z" fill="#FFB84D"/><path d="M116 71L125 67L124 71Z" fill="#FFF3D0"/>') +
        '<path d="M58 60L98 72L142 54L140 48L102 60L60 50Z" fill="OMBRE" §/>' +
        '<path d="M76 92L88 88L96 92L106 87L122 90L118 104L84 107Z" fill="TRAIT" §/><path d="M81 95L89 92L96 96L106 91L117 94L114 100L87 103Z" fill="#FF9A3D"/>',
    }),
  },
  demon: {
    nom: 'Le Démon',
    svg: perso({
      peau: '#D93A32',
      trait: '#2A0607',
      fond: '#3A2B6B',
      derriere:
        '<path d="M20 130C4 100 26 92 20 62C40 76 40 60 44 36C62 56 66 30 84 4C98 26 120 20 126 0C140 26 146 50 160 38C162 62 168 74 182 62C178 92 196 104 180 130Z" fill="#FF7A1F"/><path d="M40 130C26 108 46 100 42 80C58 88 58 70 64 56C76 66 84 44 96 24C106 44 124 44 130 30C138 52 142 70 152 66C152 84 172 104 160 130Z" fill="#FFC53D"/>',
      tete:
        miroir(
          forme('M114 32C126 28 142 22 146 4C160 22 156 50 130 54Z', '#3A2A33', plein('M130 46C148 40 154 22 152 6H168V60H130Z', '#1D1319')) + ligne('M126 30L133 42M137 24L145 33') +
            '<path d="M134 62L166 48C162 66 152 80 135 84Z" fill="PEAU" §/>' + plein('M140 66L157 57C153 66 148 73 140 77Z', 'OMBRE')
        ) +
        forme(FIN, 'PEAU', modele + plein('M84 36C94 30 106 30 116 36C108 38 104 46 100 52C96 46 92 38 84 36Z', 'CLAIR')) +
        regard(68, '#FFE14A', '#C21B12') +
        nez +
        '<path d="M76 90C88 96 112 96 124 90C121 104 112 108 100 108C88 108 79 104 76 90Z" fill="#FFFFFF" §/>' +
        ligne('M80 99C92 103 108 103 120 99M88 94V105M100 95V108M112 94V105') +
        '<path d="M88 110C94 107 106 107 112 110C110 122 104 130 100 136C96 130 90 122 88 110Z" fill="#2A0607" §/>',
    }),
  },
  viking: {
    nom: 'Le Viking',
    svg: perso({
      peau: '#EDB58B',
      trait: '#2E140A',
      fond: '#2C6E9E',
      derriere:
        '<path d="M160 20L172 16L190 210H176Z" fill="#8A552F" §/><path d="M166 26C150 24 140 14 136 4C130 26 134 52 148 68C152 58 160 52 170 52Z" fill="#B9C7CE" §/><path d="M136 4C130 26 134 52 148 68C146 48 142 26 136 4Z" fill="#EEF4F6"/><path d="M170 24C182 22 190 16 196 8V60C190 54 182 50 172 50Z" fill="#93A5AE" §/>',
      torse: '<path d="M22 128L34 112L46 116L56 104L68 112L78 104L100 124L122 104L132 112L144 104L154 116L166 112L178 128L166 134L164 146L150 140L142 152L130 142L118 154L108 144L100 156L92 144L82 154L70 142L58 152L50 140L36 146L34 134Z" fill="#6E4A33" §/>' + ligne('M48 124L54 132M64 120L68 130M136 122L132 131M152 124L147 132'),
      tete:
        miroir(forme('M128 42C148 46 160 34 156 6C178 26 172 62 130 60Z', '#F6E9CF', plein('M128 54C152 56 168 40 166 16H184V70H128Z', '#D3B98F'))) +
        visage() +
        regard(72, '#FFFFFF', '#2C6E9E', '#A8481A') +
        nez +
        forme('M62 74C70 86 80 90 90 90C96 87 104 87 110 90C120 90 130 86 138 74C142 98 132 116 118 122L110 148L100 158L90 148L82 122C68 116 58 98 62 74Z', '#D9661F', miroir(plein('M132 78C134 104 118 118 108 156H150V78Z', '#A8481A')) + plein('M74 92C82 98 92 98 98 94C94 104 82 106 76 102Z', '#F28E43') + plein('M126 92C118 98 108 98 102 94C106 104 118 106 124 102Z', '#F28E43')) +
        '<path d="M90 99C96 96 104 96 110 99C107 105 93 105 90 99Z" fill="#FFFFFF" ~/>' +
        ligne('M92 116L97 134M108 116L103 134M78 106L84 116M122 106L116 116') +
        '<path d="M88 140H112V147H88Z" fill="#FFC83D" ~/>' +
        forme('M60 56C58 28 76 10 100 10C124 10 142 28 140 56C120 48 80 48 60 56Z', '#93A5AE', plein('M122 8C134 26 136 44 132 60H146V8Z', '#64777F') + plein('M70 44C72 28 80 20 90 17C82 28 80 36 79 44Z', '#D7E1E5')) +
        '<path d="M57 48C82 40 118 40 143 48V60C118 52 82 52 57 60Z" fill="#FFC83D" §/><path d="M93 8H107V46L104 78H96L93 46Z" fill="#FFC83D" §/>' +
        plein('M67 52a2 2 0 1 0 .1 0ZM80 49a2 2 0 1 0 .1 0ZM120 49a2 2 0 1 0 .1 0ZM133 52a2 2 0 1 0 .1 0Z', 'TRAIT'),
    }),
  },
  catcheur: {
    nom: 'Le Catcheur',
    svg: perso({
      peau: '#C98552',
      trait: '#28120A',
      fond: '#C22E5B',
      tete:
        forme(CRANE, '#22C7B0', miroir(plein('M124 20C132 46 132 84 114 116H150V20Z', '#128274') + '<path d="M137 40L118 50L130 56L106 62C110 82 126 88 140 78Z" fill="#FFC83D" ~/>') + '<path d="M100 14L112 34L104 40L110 56L100 64L90 56L96 40L88 34Z" fill="#FFC83D" ~/>' + plein('M76 40C80 32 84 29 89 28C85 34 82 40 81 45Z', '#8FF0E2')) +
        regard(70) +
        forme('M76 92C84 84 116 84 124 92C126 106 116 110 100 110C84 110 74 106 76 92Z', 'PEAU', plein('M74 102C90 108 110 108 126 102V114H74Z', 'OMBRE')) +
        '<path d="M83 95C92 91 108 91 117 95C114 104 108 105 100 105C92 105 86 104 83 95Z" fill="#FFFFFF" ~/>' +
        ligne('M84 98H116M92 93V104M100 92V105M108 93V104') +
        plein('M96 80C97 84 103 84 104 80L102 76H98Z', '#128274') +
        ligne('M66 84L72 88M134 84L128 88'),
      devant:
        '<path d="M28 108L62 104L128 214H78Z" fill="#6B2030" §/><path d="M34 118L62 115M118 204L92 206" stroke="#FFC83D" stroke-width="3" stroke-linecap="round"/>' +
        '<ellipse cx="78" cy="156" rx="33" ry="29" fill="#FFC83D" §/><ellipse cx="78" cy="156" rx="25" ry="21" fill="#E59A1C"/><path d="M78 138L83 150L96 151L86 159L90 172L78 164L66 172L70 159L60 151L73 150Z" fill="#FFF1B8" ~/><path d="M52 146C55 138 61 133 67 131" stroke="#FFF6D6" stroke-width="3.4" stroke-linecap="round" fill="none"/>',
    }),
  },
  amazone: {
    nom: 'L’Amazone',
    svg: perso({
      peau: '#B56F42',
      trait: '#25100A',
      fond: '#D0662C',
      derriere: forme('M100 6C140 4 154 34 150 66C148 88 166 100 160 126C156 144 140 146 132 138H68C60 146 44 144 40 126C34 100 52 88 50 66C46 34 60 4 100 6Z', '#3B1626', miroir(plein('M132 14C142 44 134 80 146 104C150 116 148 128 142 134C136 110 124 80 128 44Z', '#64283F'))),
      torse:
        '<path d="M42 138C58 126 86 126 100 142C114 126 142 126 158 138C166 164 156 188 138 192L100 200L62 192C44 188 34 164 42 138Z" fill="#8C2F3B" §/>' +
        miroir(plein('M108 178C126 184 146 178 156 152C160 172 152 186 138 189L104 196Z', '#5F1B28')) +
        '<path d="M42 138C58 126 86 126 100 142C114 126 142 126 158 138L156 150C140 138 116 138 100 156C84 138 60 138 44 150Z" fill="#FFC83D" §/><path d="M100 152L110 168L100 186L90 168Z" fill="#2DE2C5" §/>' +
        miroir(forme('M148 122C168 106 198 118 204 146C190 138 168 140 154 152C148 144 146 132 148 122Z', '#FFC83D', plein('M180 108C194 124 198 136 200 150H214V108Z', '#D18A17') + plein('M156 124C164 118 174 118 180 122C170 124 162 130 158 136Z', '#FFEDB0')) + ligne('M153 142C168 130 188 130 202 138')),
      tete:
        forme(FIN, 'PEAU', modele) +
        plein('M64 62C62 32 80 18 100 20C120 18 138 32 136 62C130 50 116 40 100 40C84 40 70 50 64 62Z', '#3B1626') +
        ligne('M64 62C66 48 82 40 100 40C118 40 134 48 136 62') +
        regard(72, '#FFFFFF', '#2B7A4B') +
        miroir('<path d="M128 65L137 60M127 70L136 68" ~/><path d="M112 85L130 81L128 87L113 90Z" fill="#E8E2D0"/>') +
        ligne('M95 86C97 89 103 89 105 86') +
        '<path d="M88 97C93 93 97 94 100 95C103 94 107 93 112 97C107 104 93 104 88 97Z" fill="#C23A45" ~/>' +
        ligne('M89 97C96 99 104 99 111 97') +
        '<path d="M62 54L82 47L90 34L100 22L110 34L118 47L138 54L136 62C124 55 112 53 100 58C88 53 76 55 64 62Z" fill="#FFC83D" §/><path d="M100 34L106 43L100 52L94 43Z" fill="#E5484D" ~/>',
    }),
  },
  boxeuse: {
    nom: 'La Boxeuse',
    svg: perso({
      peau: '#F0BF96',
      trait: '#2E140A',
      fond: '#3558B8',
      derriere: forme('M118 18C146 -4 178 14 174 46C172 70 186 78 192 96C172 104 150 90 148 62C146 46 136 38 122 38Z', '#F0A32E', plein('M156 12C182 30 160 70 192 96L200 40L176 8Z', '#C27515')) + ligne('M140 18C158 24 156 48 162 68'),
      torse:
        '<path d="M66 120L82 116C84 132 90 142 100 142C110 142 116 132 118 116L134 120C136 132 146 138 158 142C164 164 156 186 146 194H54C44 186 36 164 42 142C54 138 64 132 66 120Z" fill="#23262F" §/><path d="M50 188H150V198H50Z" fill="#E5484D" ~/>',
      tete:
        forme(FIN, 'PEAU', modele) +
        forme('M64 64C58 32 78 12 100 14C124 10 142 32 136 64C130 54 126 46 122 42C108 46 88 46 78 42C74 46 70 54 64 64Z', '#F0A32E', plein('M122 10C134 28 136 44 134 66H148V10Z', '#C27515') + plein('M76 32C82 22 92 19 100 20C92 24 86 30 84 38Z', '#FFD07A')) +
        '<path d="M65 46C84 39 116 39 135 46L136 58C116 50 84 50 64 58Z" fill="#E5484D" §/>' +
        regard(73, '#FFFFFF', '#2C6E9E', '#9A5A12') +
        miroir('<path d="M128 68L137 63M127 73L136 71" ~/>') +
        ligne('M95 87C97 90 103 90 105 87') +
        '<path d="M88 98C96 95 106 95 113 96C109 104 94 105 88 98Z" fill="#FFFFFF" ~/>' +
        '<g transform="rotate(-24 122 88)"><rect x="113" y="84.5" width="18" height="7" rx="3.5" fill="#F8E3C8" ~/><path d="M119 85V91M125 85V91" ~/></g>',
      devant: miroir(
        forme('M150 184L196 176L206 214H146Z', '#F4F1EA', plein('M178 176L214 170V214H184Z', '#C9C2B5')) +
          forme('M126 146C122 122 144 110 166 114C190 116 200 136 196 160C194 180 182 190 162 190C142 192 130 178 126 146Z', '#E5484D', plein('M182 112C190 140 180 170 142 192H206V112Z', '#A92530') + plein('M138 128C146 120 158 119 166 121C156 124 146 130 142 140C138 138 136 132 138 128Z', '#FF9A98')) +
          forme('M128 142C120 140 114 150 118 162C122 174 136 178 146 172C152 164 144 158 138 156C134 152 134 144 128 142Z', '#E5484D', plein('M116 164C126 172 138 170 150 164V182H116Z', '#A92530')) +
          ligne('M150 180C164 184 178 180 188 174')
      ),
    }),
  },
} as const;

export type NomAvatar = keyof typeof avatars;
