# გამოიცანი მელოდია
A Georgian-language "guess the melody" party game. A song's first 5 seconds play, the players guess, the host shows the answer and marks it. 50 songs in 4 categories: foreign hits (14), Georgian hits (13), New Year songs (12) and series soundtracks (11). Songs come one by one in random order without repeats, from all categories or only the chosen ones. The "წინა" and "შემდეგი" buttons move between songs; marking a song again replaces its earlier mark.
Plain HTML, CSS and ES modules. No build step, no dependencies, no database.
## Run and test
```bash
npm start
```
Open http://localhost:5174 (uses PHP's built-in server; any web server works, but opening `index.html` directly as a file does not).
```bash
npm test
```
## How the music plays
Songs stream from YouTube through its official embedded player, so there are no audio files in the project and the players need internet. The record covers the video until the answer is shown, because the video shows the song's name. The 5 seconds are measured on the video's own clock, so slow loading does not shorten the clip.
YouTube can show an advert before a song, and an owner can remove a video or block it in a country. When a song does not start, use the next button. Only songs marked as guessed or not guessed count in the score.
## Changing the songs
Edit `src/config/songs.js`. Each song needs a `category`, `title`, `artist` and `youtubeId` (the 11 characters after `watch?v=`). Add `startAt` (seconds) when the video opens with silence or talking. The test expects exactly 50 songs, so update `tests/game.test.js` if you change the number.
The clip length is `CLIP_SECONDS` in `src/main.js`.
## Hosting
Deploys with the rest of the repository, next to `memorygame/`. `.htaccess` makes browsers check for new versions of the files on every visit.
