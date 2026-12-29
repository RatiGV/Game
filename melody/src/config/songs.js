/**
 * Song manifest: the single source of truth for the game.
 *
 * youtubeId  the 11 characters after "watch?v=" in the YouTube address
 * startAt    (optional) second where the melody begins, for recordings that
 *            open with silence, talking or an intro
 */
export const CATEGORIES = Object.freeze([
  { id: "foreign", label: "უცხოური ჰიტები", icon: "🌍" },
  { id: "georgian", label: "ქართული ჰიტები", icon: "🍇" },
  { id: "newyear", label: "საახალწლო", icon: "🎄" },
  { id: "series", label: "სერიალები", icon: "📺" },
]);
export const SONGS = Object.freeze([
  // უცხოური ჰიტები
  { category: "foreign", title: "We Will Rock You", artist: "Queen", youtubeId: "-tJYN-eG1zk", startAt: 6 },
  { category: "foreign", title: "Billie Jean", artist: "Michael Jackson", youtubeId: "Kr4EQDVETuA" },
  { category: "foreign", title: "The Final Countdown", artist: "Europe", youtubeId: "4hj8M8XZpis" },
  { category: "foreign", title: "Hotel California", artist: "Eagles", youtubeId: "dLl4PZtxia8" },
  { category: "foreign", title: "Eye of the Tiger", artist: "Survivor", youtubeId: "XxxfQ7-aMrE" },
  { category: "foreign", title: "Smells Like Teen Spirit", artist: "Nirvana", youtubeId: "hTWKbfoikeg", startAt: 1 },
  { category: "foreign", title: "Dancing Queen", artist: "ABBA", youtubeId: "-sVB91NTa4A" },
  { category: "foreign", title: "Despacito", artist: "Luis Fonsi ft. Daddy Yankee", youtubeId: "t3IyUATcAbE" },
  { category: "foreign", title: "Shape of You", artist: "Ed Sheeran", youtubeId: "_dK2tDK9grQ" },
  { category: "foreign", title: "Rolling in the Deep", artist: "Adele", youtubeId: "bDtjO-R0QSo", startAt: 1 },
  { category: "foreign", title: "Blinding Lights", artist: "The Weeknd", youtubeId: "fHI8X4OXluQ" },
  { category: "foreign", title: "Viva la Vida", artist: "Coldplay", youtubeId: "dvgZkm1xWPE" },
  { category: "foreign", title: "Take On Me", artist: "a-ha", youtubeId: "NaQ083rNUwc" },
  { category: "foreign", title: "Africa", artist: "Toto", youtubeId: "aCFLgavufaY" },
  // ქართული ჰიტები
  { category: "georgian", title: "ნამი ველს", artist: "ნიაზ დიასამიძე & 33ა", youtubeId: "vbclpxIQR5I", startAt: 5.5 },
  { category: "georgian", title: "ჩემზე არის ეს სიმღერა", artist: "სტეფანე ft. Sundro 08'", youtubeId: "EegoWNB1xWU" },
  { category: "georgian", title: "მე გადმოვცურავ ზღვას", artist: "ირაკლი ჩარკვიანი", youtubeId: "QamVz9aGBFs", startAt: 1.5 },
  { category: "georgian", title: "აპარეკა", artist: "ტრიო მანდილი", youtubeId: "IbsQJBxICN0" },
  { category: "georgian", title: "ვიხსენებ ყველაფერს თავიდან", artist: "ლელა წურწუმია", youtubeId: "0y_Oy4n4tfc" },
  { category: "georgian", title: "Firefighter", artist: "ნუცა ბუზალაძე", youtubeId: "9cHf5pbZTnA" },
  { category: "georgian", title: "Lock Me In", artist: "Circus Mircus", youtubeId: "O6UqeUwCldM", startAt: 2 },
  { category: "georgian", title: "Visionary Dream", artist: "სოფო ხალვაში", youtubeId: "NwYjQVGGC8s" },
  { category: "georgian", title: "ოცნების ქალაქი", artist: "მგზავრები", youtubeId: "5HFBwEU7HpM" },
  { category: "georgian", title: "ჩემო თბილის ქალაქო", artist: "ნანი ბრეგვაძე, გოგი ცაბაძე", youtubeId: "r4HaxuxNaRI" },
  { category: "georgian", title: "თუ ასე ტურფა იყავი", artist: "ჰამლეტ გონაშვილი", youtubeId: "Q7ZiUWfWibY", startAt: 7 },
  { category: "georgian", title: "ვაშლის გამყიდველო", artist: "ზუმბა", youtubeId: "par5WOdrQl4", startAt: 1 },
  { category: "georgian", title: "მიყვარხარ", artist: "ქუჩის ბიჭები", youtubeId: "HP6iudwqFBM", startAt: 2 },
  // საახალწლო
  { category: "newyear", title: "Last Christmas", artist: "Wham!", youtubeId: "T0T9GyM28tg" },
  { category: "newyear", title: "All I Want for Christmas Is You", artist: "Mariah Carey", youtubeId: "ueLKoC0wFJo", startAt: 1 },
  { category: "newyear", title: "Happy New Year", artist: "ABBA", youtubeId: "6eLnnZnXcX8" },
  { category: "newyear", title: "Jingle Bell Rock", artist: "Bobby Helms", youtubeId: "yJ_m0lQ_k1c" },
  { category: "newyear", title: "Rockin' Around the Christmas Tree", artist: "Brenda Lee", youtubeId: "1qYz7rfgLWE", startAt: 1 },
  { category: "newyear", title: "Feliz Navidad", artist: "José Feliciano", youtubeId: "N8NcQzMQN_U", startAt: 1 },
  { category: "newyear", title: "Let It Snow! Let It Snow! Let It Snow!", artist: "Frank Sinatra", youtubeId: "cHzeTKPlbJg", startAt: 2 },
  { category: "newyear", title: "Driving Home for Christmas", artist: "Chris Rea", youtubeId: "c2quXHinymQ" },
  { category: "newyear", title: "ახალი წელი", artist: "შორენა იმნაძე", youtubeId: "nA8lwDOim1k", startAt: 1.5 },
  { category: "newyear", title: "ვიმღეროთ ახალ წელზე", artist: "ჯგუფი 1/4", youtubeId: "SWaXQalRcfc" },
  { category: "newyear", title: "ახალი წელი", artist: "ჯგუფი მირაჟი", youtubeId: "tBl-exNbbH8", startAt: 1 },
  { category: "newyear", title: "ახალი წელია დღეს", artist: "სეიშენი", youtubeId: "uZ-rjAEOJrc", startAt: 6 },
  // სერიალები
  { category: "series", title: "Game of Thrones", artist: "Ramin Djawadi", youtubeId: "KF6dDdjIJWA" },
  { category: "series", title: "Friends", artist: "The Rembrandts - I'll Be There for You", youtubeId: "412qIuUfhak" },
  { category: "series", title: "Stranger Things", artist: "Kyle Dixon & Michael Stein", youtubeId: "2obv0DHuhu4", startAt: 2.5 },
  { category: "series", title: "La Casa de Papel", artist: "Cecilia Krull - My Life Is Going On", youtubeId: "eI5v9-7HO_I" },
  { category: "series", title: "Peaky Blinders", artist: "Nick Cave & The Bad Seeds - Red Right Hand", youtubeId: "YUNFgN-Lh6c" },
  { category: "series", title: "The Simpsons", artist: "Danny Elfman", youtubeId: "Fttst9dG6Ko" },
  { category: "series", title: "The X-Files", artist: "Mark Snow", youtubeId: "Qz2wnSVeITg" },
  { category: "series", title: "ჩემი ცოლის დაქალები", artist: "სერიალის საუნდტრეკი", youtubeId: "wvG51wyInXc" },
  { category: "series", title: "ტიფლისი", artist: "მესხური", youtubeId: "4KKGf6uQQ7Y" },
  { category: "series", title: "შუა ქალაქში", artist: "სერიალის საუნდტრეკი", youtubeId: "es00WhKJGmY" },
  { category: "series", title: "გოგონა გარეუბნიდან", artist: "სერიალის საუნდტრეკი", youtubeId: "r_T55UAGAPY" },
]);
