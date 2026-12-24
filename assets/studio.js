const songs = [
  {
    "title": "Daytona",
    "artist": "Karan Aujla, Ikky",
    "url": "https://open.spotify.com/track/1dlCoq7vdDnuAzo3DYPTY4"
  },
  {
    "title": "7.7 Magnitude",
    "artist": "Karan Aujla, Ikky",
    "url": "https://open.spotify.com/track/1xofPJhZcfJCc66P1UAh28"
  },
  {
    "title": "Satgur Nanak Pargateya",
    "artist": "Harneet Singh Sethi",
    "url": "https://open.spotify.com/track/542gQodIW5CSJ7qBJffhrn"
  },
  {
    "title": "Flex and Follow Up",
    "artist": "Parmish Verma, Laddi Chahal, Black Virus",
    "url": "https://open.spotify.com/track/4ZbEKND0tW165VaN88ZpZp"
  },
  {
    "title": "Farzi",
    "artist": "Cheema Y, Gur Sidhu",
    "url": "https://open.spotify.com/track/19G7Rxv7SMztrk4Mhpbz03"
  },
  {
    "title": "Banda Bamb",
    "artist": "Jordan Sandhu, Gur Sidhu, Kaptaan",
    "url": "https://open.spotify.com/track/4VzONhg2UBxyzcmOi1NFHJ"
  },
  {
    "title": "Tutor",
    "artist": "Cheema Y, Gur Sidhu",
    "url": "https://open.spotify.com/track/2KQBM1PYjg2ZpeA5xbTjrJ"
  },
  {
    "title": "At Peace",
    "artist": "Karan Aujla, Ikky",
    "url": "https://open.spotify.com/track/1Ae2O8GhTe5KiDrrurzm41"
  },
  {
    "title": "STFU",
    "artist": "AP Dhillon, Shinda Kahlon",
    "url": "https://open.spotify.com/track/1JioaCninhpfY1filFEIZi"
  },
  {
    "title": "Bajrang Baan-Lofi",
    "artist": "Rasraj Ji Maharaj, Baljeet Singh Chahal",
    "url": "https://open.spotify.com/track/3xgA3KSsd8mt3UjQxNtQy3"
  },
  {
    "title": "Kath Lagda",
    "artist": "Navaan Sandhu, Dhanda Nyoliwala, Sanya Dandona, RXTRO",
    "url": "https://open.spotify.com/track/3zoM4v1qTX94ZqfPYRReJh"
  },
  {
    "title": "I'ma Do My Thiiing",
    "artist": "Karan Aujla, Ikky",
    "url": "https://open.spotify.com/track/2zIwRUw5iCpgElrEMdPHJm"
  }
];

for (const section of document.querySelectorAll('[data-track-shuffle]')) {
  const cards = [...section.querySelectorAll('.track-card')];
  const shuffle = section.querySelector('button');
  const status = section.querySelector('[role="status"]');
  let current = songs.slice(0, cards.length);

  shuffle.hidden = false;
  shuffle.addEventListener('click', () => {
    const remaining = songs.filter(song => !current.includes(song));
    current = cards.map(card => {
      const index = Math.floor(Math.random() * remaining.length);
      const [song] = remaining.splice(index, 1);
      card.href = song.url;
      card.querySelector('strong').textContent = song.title;
      card.querySelector('.track-artist').textContent = song.artist;
      return song;
    });
    status.textContent = 'New tracks: ' + current.map(song => song.title).join(', ');
  });
}
