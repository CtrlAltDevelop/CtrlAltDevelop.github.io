/* The personal things in the scene. This is the only file to edit when a favourite changes.

   song:   { title: 'Name', artist: 'Name', youtube: 'https://www.youtube.com/watch?v=...' }
           youtube is optional. With it, the song gets a button that plays it on the top screen.
   jazz:   { title: 'Name', artist: 'Name', audio: 'assets/audio/x.mp3', source: 'https://...' }
           The gramophone's record, a file on this site. source is the page it came from.
   poster: { title: 'Name', note: 'One line', image: 'assets/img/posters/x.webp' }
           image is optional (2:3). Without it a poster is drawn from the title.
   game:   { title: 'Name', color: '#hex', image: 'assets/img/games/x.webp' }   image is optional (3:4). */
export default {
  jazz: {
    title: 'Bi Man Maro',
    artist: 'Fa-Noose Virtual Band',
    audio: 'assets/audio/bi-man-maro.mp3',
    source: 'https://archive.org/details/09-fa-noose-bi-man-maro'   // CC0
  },

  // Order on the wall, left to right. The id picks the drawing and the sound.
  // songs are from bands the owner likes and play in YouTube's own player, from the band's official channel.
  // riffs are played by the site itself; their notes are in sound.js, and all of them are free of copyright.
  guitars: [
    { id: 'strat', name: 'Stratocaster', look: 'Black with a white pickguard', songs: [
      { title: 'Thunderstruck', artist: 'AC/DC', youtube: 'https://www.youtube.com/watch?v=v2AC41dglnM' },
      { title: 'Enter Sandman', artist: 'Metallica', youtube: 'https://www.youtube.com/watch?v=CD-E-LDc384' },
      { title: 'Du Hast', artist: 'Rammstein', youtube: 'https://www.youtube.com/watch?v=W3q8Od5qJio' },
      { title: 'Chop Suey!', artist: 'System of a Down', youtube: 'https://www.youtube.com/watch?v=CSvFpBOe8eY' },
      { title: 'Numb', artist: 'Linkin Park', youtube: 'https://www.youtube.com/watch?v=kXYiU_JCYtU' }
    ], riffs: [{ id: 'heavy', title: 'Heavy riff in E', by: 'Original, written for this site' }, { id: 'king', title: 'In the Hall of the Mountain King', by: 'Edvard Grieg, 1875' }, { id: 'fifth', title: 'Symphony No. 5', by: 'Ludwig van Beethoven, 1808' }] },
    { id: 'semi', name: 'Semi-hollow electric', look: 'Light brown', songs: [], riffs: [{ id: 'groove', title: 'Rock groove in A', by: 'Original, written for this site' }, { id: 'entertainer', title: 'The Entertainer', by: 'Scott Joplin, 1902' }, { id: 'saints', title: 'When the Saints Go Marching In', by: 'Traditional' }] },
    { id: 'acoustic', name: 'Acoustic', look: 'White with black binding', songs: [], riffs: [{ id: 'storm', title: 'Dark arpeggio in A minor', by: 'Original, written for this site' }, { id: 'greensleeves', title: 'Greensleeves', by: 'Traditional, 16th century' }, { id: 'grace', title: 'Amazing Grace', by: 'New Britain, 1829' }] },
    { id: 'classical', name: 'Classical', look: 'Black with white binding', songs: [
      { title: 'Nothing Else Matters', artist: 'Metallica', youtube: 'https://www.youtube.com/watch?v=tAGnKpE4NCI' }
    ], riffs: [{ id: 'ember', title: 'Spanish riff in E', by: 'Original, written for this site' }, { id: 'elise', title: 'Für Elise', by: 'Ludwig van Beethoven, 1810' }, { id: 'romance', title: 'Romance', by: 'Anonymous, 19th century' }] }
  ],

  console: 'PlayStation 5 Pro',
  games: [
    { title: 'Mortal Kombat', color: '#E4465E' },
    { title: 'GTA VI', color: '#A05BE0' },
    { title: 'Watch Dogs: Legion', color: '#3F7FE0' }
  ],

  posters: [
    { title: 'Friends', note: 'Sitcom, 1994 to 2004.' },
    { title: 'Mr. Robot', note: 'Drama series, 2015 to 2019. A programmer who works at night.' },
    { title: 'Recep İvedik', note: 'Turkish comedy films, since 2008.' }
  ],

  // The first book stands on the shelf with its cover facing the room.
  books: [
    { title: 'The Alchemist', author: 'Paulo Coelho', note: 'The book I love most.', color: '#D98A5A' },
    { title: 'Fluent Python', author: 'Luciano Ramalho', note: 'How Python works underneath.', color: '#5A5C94' },
    { title: 'Flutter Complete Reference', author: 'Alberto Miola', note: 'Dart and Flutter, end to end.', color: '#5C7CA6' }
  ]
};

export const youtubeId = (url) => (/(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/.exec(url || '') || [])[1] || '';
