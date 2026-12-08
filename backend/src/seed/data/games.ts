import type { GenreName } from './genres.js';
import type { PlatformName } from './platforms.js';

export interface SeedQuestion {
  text: string;
  options: [string, string, string, string];
  correctOption: 0 | 1 | 2 | 3;
}

export interface SeedGame {
  name: string;
  year: number;
  description: string;
  imageUrl: string;
  genres: GenreName[];
  platforms: PlatformName[];
  questions: SeedQuestion[];
}

const steamHeader = (appId: number) =>
  `https://cdn.cloudflare.steamstatic.com/steam/apps/${appId}/header.jpg`;

/** Juegos de ejemplo para que el catálogo no arranque vacío. */
export const SEED_GAMES: SeedGame[] = [
  {
    name: 'The Legend of Zelda: Ocarina of Time',
    year: 1998,
    description:
      'Link viaja entre la infancia y la adultez para impedir que Ganondorf se apodere de la Trifuerza. El salto de Zelda a las tres dimensiones.',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/en/5/57/The_Legend_of_Zelda_Ocarina_of_Time.jpg',
    genres: ['Acción', 'Aventura'],
    platforms: ['Nintendo 64', 'GameCube', 'Nintendo 3DS'],
    questions: [
      {
        text: '¿Cómo se llama el hada que acompaña a Link?',
        options: ['Tatl', 'Navi', 'Midna', 'Ezlo'],
        correctOption: 1,
      },
      {
        text: '¿Quién es el villano principal?',
        options: ['Vaati', 'Zant', 'Ganondorf', 'Majora'],
        correctOption: 2,
      },
      {
        text: '¿Cómo se llama la yegua de Link?',
        options: ['Epona', 'Malon', 'Saria', 'Impa'],
        correctOption: 0,
      },
      {
        text: '¿Qué identidad usa Zelda para guiar a Link de adulto?',
        options: ['Impa', 'Nabooru', 'Rauru', 'Sheik'],
        correctOption: 3,
      },
      {
        text: '¿Qué canción abre la Puerta del Tiempo?',
        options: ['Nana de Zelda', 'Canción del Tiempo', 'Canción de Epona', 'Canción del Sol'],
        correctOption: 1,
      },
    ],
  },
  {
    name: 'Doom',
    year: 1993,
    description:
      'Un marine solo contra las hordas del infierno que invadieron las bases de Marte. Escopeta, motosierra y el shooter que definió un género.',
    imageUrl: steamHeader(2280),
    genres: ['Shooter', 'Acción'],
    platforms: ['PC', 'SNES', 'PlayStation', 'Nintendo Switch'],
    questions: [
      {
        text: '¿En qué luna de Marte empieza el juego?',
        options: ['Deimos', 'Titán', 'Fobos', 'Europa'],
        correctOption: 2,
      },
      {
        text: '¿Qué estudio desarrolló Doom?',
        options: ['id Software', 'Epic Games', '3D Realms', 'Valve'],
        correctOption: 0,
      },
      {
        text: '¿Cómo se llama el primer episodio?',
        options: ['The Shores of Hell', 'Inferno', 'Thy Flesh Consumed', 'Knee-Deep in the Dead'],
        correctOption: 3,
      },
      {
        text: '¿A quiénes enfrentás al final del primer episodio?',
        options: [
          'Al Cyberdemon',
          'A los Barones del Infierno',
          'A la Spider Mastermind',
          'Al Icon of Sin',
        ],
        correctOption: 1,
      },
      {
        text: '¿Qué arma, además de la BFG 9000, usa celdas de energía?',
        options: ['El rifle de plasma', 'La escopeta', 'El lanzacohetes', 'La motosierra'],
        correctOption: 0,
      },
    ],
  },
  {
    name: 'Hollow Knight',
    year: 2017,
    description:
      'Un pequeño caballero explora las ruinas de un reino de insectos. Metroidvania desafiante, de combate preciso y mapa enorme.',
    imageUrl: steamHeader(367520),
    genres: ['Acción', 'Aventura', 'Plataformas'],
    platforms: ['PC', 'Nintendo Switch', 'PlayStation 4', 'Xbox One'],
    questions: [
      {
        text: '¿Cómo se llama el reino en ruinas que se explora?',
        options: ['Pharloom', 'Hallownest', 'Lordran', 'Hyrule'],
        correctOption: 1,
      },
      {
        text: '¿Qué estudio desarrolló Hollow Knight?',
        options: ['Supergiant Games', 'Moon Studios', 'Team Cherry', 'Motion Twin'],
        correctOption: 2,
      },
      {
        text: '¿Quién es el cartógrafo que va dejando mapas por el reino?',
        options: ['Cornifer', 'Sly', 'Quirrel', 'Zote'],
        correctOption: 0,
      },
      {
        text: '¿Cómo se llama la guerrera de la aguja que enfrentás más de una vez?',
        options: ['Myla', 'Grimm', 'Midwife', 'Hornet'],
        correctOption: 3,
      },
      {
        text: '¿Cuál es la moneda del juego?',
        options: ['Rupias', 'Almas', 'Geo', 'Runas'],
        correctOption: 2,
      },
    ],
  },
  {
    name: 'The Witcher 3: Wild Hunt',
    year: 2015,
    description:
      'Geralt de Rivia recorre un continente en guerra buscando a Ciri antes que la Cacería Salvaje. Mundo abierto con misiones secundarias memorables.',
    imageUrl: steamHeader(292030),
    genres: ['RPG', 'Mundo abierto', 'Acción'],
    platforms: [
      'PC',
      'PlayStation 4',
      'Xbox One',
      'Nintendo Switch',
      'PlayStation 5',
      'Xbox Series X|S',
    ],
    questions: [
      {
        text: '¿A quién busca Geralt durante la historia principal?',
        options: ['Yennefer', 'Ciri', 'Triss', 'Keira'],
        correctOption: 1,
      },
      {
        text: '¿Cómo se llama el caballo de Geralt?',
        options: ['Sardinilla', 'Epona', 'Rocinante', 'Sombragrís'],
        correctOption: 0,
      },
      {
        text: '¿Cómo se llama el juego de cartas que se juega en las tabernas?',
        options: ['Pazaak', 'Triple Triad', 'Hearthstone', 'Gwent'],
        correctOption: 3,
      },
      {
        text: '¿Qué grupo de espectros persigue a Ciri?',
        options: [
          'Los Scoia’tael',
          'La Orden de la Rosa Llameante',
          'La Cacería Salvaje',
          'Los nilfgaardianos',
        ],
        correctOption: 2,
      },
      {
        text: '¿Qué estudio desarrolló el juego?',
        options: ['BioWare', 'CD Projekt Red', 'Bethesda', 'FromSoftware'],
        correctOption: 1,
      },
    ],
  },
  {
    name: 'Celeste',
    year: 2018,
    description:
      'Madeline escala la montaña Celeste mientras enfrenta su ansiedad. Plataformas exigentes y precisas, con una historia que pega fuerte.',
    imageUrl: steamHeader(504230),
    genres: ['Plataformas'],
    platforms: ['PC', 'Nintendo Switch', 'PlayStation 4', 'Xbox One'],
    questions: [
      {
        text: '¿Cómo se llama la protagonista?',
        options: ['Badeline', 'Granny', 'Madeline', 'Celeste'],
        correctOption: 2,
      },
      {
        text: '¿Qué coleccionables opcionales hay en los niveles?',
        options: ['Fresas', 'Estrellas', 'Monedas', 'Plumas'],
        correctOption: 0,
      },
      {
        text: '¿Cómo se llama el fantasma dueño del hotel?',
        options: ['Theo', 'Oshiro', 'Granny', 'Badeline'],
        correctOption: 1,
      },
      {
        text: '¿Qué movimiento se recarga al tocar el suelo?',
        options: ['El doble salto', 'El planeo', 'El gancho', 'El impulso (dash)'],
        correctOption: 3,
      },
      {
        text: '¿Quién es el fotógrafo que Madeline conoce en la montaña?',
        options: ['Oshiro', 'Mateo', 'Theo', 'Granny'],
        correctOption: 2,
      },
    ],
  },
  {
    name: 'Tetris',
    year: 1984,
    description:
      'Piezas que caen, líneas que desaparecen y una música que no te vas a sacar de la cabeza. El puzle más famoso de la historia.',
    imageUrl: 'https://upload.wikimedia.org/wikipedia/commons/3/31/Tetris_logo_2019.svg',
    genres: ['Puzle'],
    platforms: ['Otra', 'PC', 'NES', 'Game Boy'],
    questions: [
      {
        text: '¿Quién creó Tetris?',
        options: ['Shigeru Miyamoto', 'Alexey Pajitnov', 'Henk Rogers', 'Hideo Kojima'],
        correctOption: 1,
      },
      {
        text: '¿En qué país se creó?',
        options: ['Japón', 'Estados Unidos', 'Finlandia', 'Unión Soviética'],
        correctOption: 3,
      },
      {
        text: '¿Cuántos cuadrados forman cada pieza?',
        options: ['Cuatro', 'Tres', 'Cinco', 'Seis'],
        correctOption: 0,
      },
      {
        text: '¿Con qué consola de Nintendo se vendió en paquete desde 1989?',
        options: ['NES', 'Super Nintendo', 'Game Boy', 'Virtual Boy'],
        correctOption: 2,
      },
      {
        text: '¿Cómo se llama completar cuatro líneas de una sola vez?',
        options: ['Un combo', 'Un Tetris', 'Un pleno', 'Un strike'],
        correctOption: 1,
      },
    ],
  },
  {
    name: 'Chrono Trigger',
    year: 1995,
    description:
      'Crono y sus amigos viajan por el tiempo para evitar el fin del mundo en 1999. Un clásico del rol japonés con múltiples finales.',
    imageUrl: steamHeader(613830),
    genres: ['RPG'],
    platforms: ['SNES', 'PlayStation', 'Nintendo DS', 'Móvil (iOS y Android)', 'PC'],
    questions: [
      {
        text: '¿Cómo se llama el protagonista?',
        options: ['Serge', 'Ryu', 'Cloud', 'Crono'],
        correctOption: 3,
      },
      {
        text: '¿Qué criatura destruye el mundo en 1999?',
        options: ['Lavos', 'Magus', 'Kefka', 'Sephiroth'],
        correctOption: 0,
      },
      {
        text: '¿Cómo se llama la amiga inventora de Crono?',
        options: ['Marle', 'Ayla', 'Lucca', 'Schala'],
        correctOption: 2,
      },
      {
        text: '¿Qué compañía lo desarrolló?',
        options: ['Enix', 'Square', 'Capcom', 'Konami'],
        correctOption: 1,
      },
      {
        text: '¿Cómo se llama el lugar donde los viajeros se reúnen fuera del tiempo?',
        options: ['El Reino de Zeal', 'El Castillo de Guardia', 'El Fin del Tiempo', 'Medina'],
        correctOption: 2,
      },
      {
        text: '¿Cuál es el verdadero nombre de Frog?',
        options: ['Cyrus', 'Glenn', 'Dalton', 'Janus'],
        correctOption: 1,
      },
    ],
  },
];
