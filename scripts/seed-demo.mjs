/**
 * Demo data for a LOCAL database: enough notes, people and activity to judge every screen
 * with believable content. Refuses any host other than localhost.
 *
 *   DATABASE_URL=postgresql://digynotes:digynotes_secret@localhost:5432/digynotes node scripts/seed-demo.mjs
 *
 * Signs in with demo@digynotes.local / demo-parola-123 (an admin account).
 * Re-running replaces the demo users and everything they own, nothing else.
 */
import bcrypt from "bcryptjs";
import pg from "pg";

// Ask pg which host it would really use: "?host=" in the URL overrides the hostname.
const host = new pg.Client({
  connectionString: process.env.DATABASE_URL ?? "postgresql://missing.invalid/none",
}).host;
if (!["localhost", "127.0.0.1"].includes(host)) {
  console.error("seed-demo yalnızca yerel veritabanında çalışır; DATABASE_URL localhost değil.");
  process.exit(1);
}

const DAY = 86_400_000;
const now = Date.now();
const at = (days, hours = 0) => new Date(now - days * DAY - hours * 3_600_000);
const tmdb = (path) => `https://image.tmdb.org/t/p/w500/${path}.jpg`;
const local = (name) => `/landing/media/${name}.webp`;

const USERS = [
  [
    "demo_ahmet",
    "demo@digynotes.local",
    "Deniz Arslan",
    "Film, kitap ve uzun yürüyüşler. Aklımda kalanı yazıyorum.",
    true,
  ],
  [
    "demo_elif",
    "elif@digynotes.local",
    "Elif Karaca",
    "Daha çok kitap, biraz da festival filmi.",
    false,
  ],
  ["demo_mert", "mert@digynotes.local", "Mert Yalın", "Oyunların hikâyesine takılan biri.", false],
  [
    "demo_selin",
    "selin@digynotes.local",
    "Selin Taşkıran",
    "Şehirleri kahvesinden tanırım.",
    false,
  ],
];

// owner index, title, category, image, creator, years, rating, external, status, days ago, tags, excerpt
const NOTES = [
  [
    0,
    "Yıldızlararası",
    "movies",
    tmdb("gEU2QniE6E77NI6lCU6MxlNBvIx"),
    "Christopher Nolan",
    "2014",
    5,
    8.4,
    "İzlendi",
    1,
    ["bilim-kurgu", "drama"],
    "Kütüphane sahnesinden sonra film bambaşka bir yere oturdu.",
  ],
  [
    0,
    "Perfect Days",
    "movies",
    local("perfect-days"),
    "Wim Wenders",
    "2023",
    4.5,
    7.8,
    "İzlendi",
    3,
    ["festival", "drama"],
    "Her gün aynı şeyi yapan birini izlerken hiç sıkılmamak.",
  ],
  [
    0,
    "Severance",
    "series",
    local("severance"),
    "Dan Erickson",
    "2022 - Devam",
    4.5,
    8.4,
    "İzleniyor",
    4,
    ["gerilim", "kurgu"],
    "İkinci sezonun temposu yavaş ama her bölüm bir kapı daha açıyor.",
  ],
  [
    0,
    "Kürk Mantolu Madonna",
    "book",
    local("kurk-mantolu-madonna"),
    "Sabahattin Ali",
    "1943",
    5,
    null,
    "Okundu",
    8,
    ["roman", "klasik"],
    "Raif Efendi'nin sustuğu yerler anlattıklarından uzun.",
  ],
  [
    0,
    "Elden Ring",
    "game",
    local("elden-ring"),
    "FromSoftware",
    "2022",
    4,
    4.8,
    "Oynanıyor",
    11,
    ["soulslike", "açık-dünya"],
    "Haritada boş bir köşe bulamadım, her tepenin arkasında bir şey var.",
  ],
  [
    0,
    "Lizbon'da Üç Gün",
    "travel",
    local("lizbon"),
    "Lizbon, Portekiz",
    null,
    4.5,
    null,
    "Gidildi",
    15,
    ["gezi", "rota"],
    "28 numaralı tramvaya sabah erken binmek bütün günü değiştirdi.",
  ],
  [
    0,
    "Past Lives",
    "movies",
    local("past-lives"),
    "Celine Song",
    "2023",
    4.5,
    7.8,
    "İzlendi",
    19,
    ["drama", "festival"],
    "Son iki dakikada kimse konuşmuyor ve film orada bitiyor.",
  ],
  [
    0,
    "Stoner",
    "book",
    local("stoner"),
    "John Williams",
    "1965",
    4,
    null,
    "Okundu",
    24,
    ["roman"],
    "Sıradan bir hayatın bu kadar dikkatle yazılması.",
  ],
  [
    0,
    "Shōgun",
    "series",
    local("shogun"),
    "Rachel Kondo, Justin Marks",
    "2024",
    4,
    8.5,
    "İzlendi",
    29,
    ["mini-dizi", "tarih"],
    "Çeviri sahneleri dizinin asıl savaş alanı.",
  ],
  [
    0,
    "Outer Wilds",
    "game",
    local("outer-wilds"),
    "Mobius Digital",
    "2019",
    5,
    4.3,
    "Tamamlandı",
    34,
    ["indie", "keşif"],
    "Yirmi iki dakikada bir yeniden başlayan bir merak.",
  ],
  [
    0,
    "Aftersun",
    "movies",
    local("aftersun"),
    "Charlotte Wells",
    "2022",
    4.5,
    7.6,
    "İzlendi",
    41,
    ["drama"],
    "Tatil videosu gibi başlıyor, yıllar sonra anlaşılıyor.",
  ],
  [
    0,
    "Kyoto Notları",
    "travel",
    local("kyoto"),
    "Kyoto, Japonya",
    null,
    5,
    null,
    "Gidildi",
    52,
    ["gezi", "müze"],
    "Sabah altıda Fushimi Inari'de neredeyse kimse yoktu.",
  ],
  [
    0,
    "Karanlık Şövalye",
    "movies",
    tmdb("qJ2tW6WMUDux911r6m7haRef0WH"),
    "Christopher Nolan",
    "2008",
    4.5,
    8.5,
    "İzlendi",
    60,
    ["aksiyon"],
    "Sorgu sahnesi hâlâ filmin kalbi.",
  ],
  [
    0,
    "Parazit",
    "movies",
    tmdb("7IiTTgloJzvGI1TAYymCfbfl3vT"),
    "Bong Joon-ho",
    "2019",
    5,
    8.5,
    "İzlendi",
    74,
    ["festival", "gerilim"],
    "Evin planını aklında tutunca film ikinci izleyişte başka çalışıyor.",
  ],
  [
    0,
    "The Bear",
    "series",
    local("the-bear"),
    "Christopher Storer",
    "2022 - Devam",
    4,
    8.2,
    "İzleniyor",
    88,
    ["drama"],
    "Mutfaktaki gürültünün içinde birbirini duymaya çalışan insanlar.",
  ],
  [
    0,
    "Klara ile Güneş",
    "book",
    local("klara-and-the-sun"),
    "Kazuo Ishiguro",
    "2021",
    3.5,
    null,
    "Okundu",
    103,
    ["bilim-kurgu", "roman"],
    "Anlatıcının anlamadığını okurun anlaması.",
  ],
  [
    0,
    "Hades",
    "game",
    local("hades"),
    "Supergiant Games",
    "2020",
    4.5,
    4.7,
    "Tamamlandı",
    120,
    ["indie", "aksiyon"],
    "Kaybetmenin ilerlemek sayıldığı nadir oyunlardan.",
  ],
  [
    0,
    "Mardin",
    "travel",
    local("mardin"),
    "Mardin, Türkiye",
    null,
    4,
    null,
    "Gidildi",
    150,
    ["gezi", "kahve-durağı"],
    "Taş sokaklar akşam ışığında renk değiştiriyor.",
  ],
  [
    0,
    "Pazar Günü Çalma Listesi",
    "other",
    "",
    null,
    null,
    0,
    null,
    null,
    6,
    ["ilham-verici"],
    "Yağmurlu günler için on iki parça.",
  ],
  [
    1,
    "Bir Düşüşün Anatomisi",
    "movies",
    local("anatomy-of-a-fall"),
    "Justine Triet",
    "2023",
    4.5,
    7.6,
    "İzlendi",
    2,
    ["festival", "gerilim"],
    "Mahkemede kimse gerçeği aramıyor, herkes bir hikâye seçiyor.",
  ],
  [
    1,
    "Dune: Çöl Gezegeni Bölüm İki",
    "movies",
    local("dune-part-two"),
    "Denis Villeneuve",
    "2024",
    4,
    8.1,
    "İzlendi",
    5,
    ["bilim-kurgu", "aksiyon"],
    "Ses tasarımı koltuğa oturtuyor.",
  ],
  [
    1,
    "Baba",
    "movies",
    tmdb("3bhkrj58Vtu7enYsRolD1fZdja1"),
    "Francis Ford Coppola",
    "1972",
    5,
    8.7,
    "İzlendi",
    12,
    ["klasik", "drama"],
    "Kapının kapandığı son plan.",
  ],
  [
    2,
    "Disco Elysium",
    "game",
    local("disco-elysium"),
    "ZA/UM",
    "2019",
    5,
    4.6,
    "Tamamlandı",
    2,
    ["indie", "hikâye-odaklı"],
    "Kravatla konuşan bir oyun ve bu çok ciddi bir şey.",
  ],
  [
    2,
    "Dark",
    "series",
    local("dark"),
    "Baran bo Odar, Jantje Friese",
    "2017 - 2020",
    4.5,
    8.4,
    "İzlendi",
    9,
    ["bilim-kurgu", "gerilim"],
    "Defterle izledim, soy ağacını çizdim.",
  ],
  [
    2,
    "Matrix",
    "movies",
    tmdb("f89U3ADr1oiB1s9GkdPOEpXUk5H"),
    "Lana ve Lilly Wachowski",
    "1999",
    4.5,
    8.2,
    "İzlendi",
    22,
    ["bilim-kurgu", "aksiyon"],
    "Yirmi yıl sonra hâlâ aynı koltukta doğruluyorum.",
  ],
  [
    3,
    "Kapadokya'da Kış",
    "travel",
    local("kapadokya"),
    "Nevşehir, Türkiye",
    null,
    4.5,
    null,
    "Gidildi",
    7,
    ["gezi", "doğa"],
    "Kar yağınca vadinin sesi kesiliyor.",
  ],
  // Last year: gives the year in review something to compare with.
  [
    0,
    "Dune: Çöl Gezegeni",
    "movies",
    "",
    "Denis Villeneuve",
    "2021",
    4,
    null,
    "İzlendi",
    372,
    ["bilim-kurgu"],
    "Sesi hâlâ kulağımda; koltuk titriyordu.",
  ],
  [
    0,
    "Before Sunrise",
    "movies",
    "",
    "Richard Linklater",
    "1995",
    5,
    null,
    "İzlendi",
    430,
    ["drama"],
    "Bir şehirde sabaha kadar yürümek üzerine.",
  ],
  [
    0,
    "Kör Baykuş",
    "book",
    "",
    "Sâdık Hidâyet",
    "1936",
    3.5,
    null,
    "Okundu",
    468,
    ["klasik", "roman"],
    "Karanlık ama elimden bırakamadım.",
  ],
  [
    0,
    "Firewatch",
    "game",
    "",
    "Campo Santo",
    "2016",
    4,
    null,
    "Tamamlandı",
    505,
    ["indie"],
    "Telsizden gelen bir ses ve bitmeyen bir orman.",
  ],
  [
    0,
    "Dark",
    "series",
    "",
    "Baran bo Odar",
    "2017 - 2020",
    4.5,
    null,
    "İzlendi",
    560,
    ["gerilim", "kurgu"],
    "Soy ağacını kâğıda çizmek zorunda kaldım.",
  ],
  [
    0,
    "Datça'da Üç Gün",
    "travel",
    "",
    "Muğla, Türkiye",
    null,
    4,
    null,
    "Gidildi",
    520,
    ["gezi", "rota"],
    "Badem çiçekleri ve boş koylar.",
  ],
  [
    0,
    "Tutunamayanlar",
    "book",
    "",
    "Oğuz Atay",
    "1972",
    5,
    null,
    "Okundu",
    640,
    ["roman", "klasik"],
    "İkinci okuyuşta daha çok güldüm.",
  ],
];

const body = (excerpt) =>
  `<p>${excerpt} Bitirdikten sonra bir süre hiçbir şey açmadım; önce aklımda kalanları yazmak istedim.</p>` +
  `<h2>Aklımda Kalan Sahne</h2><p>Ortadaki uzun, sessiz bölüm. Kimse bir şey açıklamıyor, yalnızca bakıyorsun ve kendi cümleni kuruyorsun. İkinci kez dönüp baktığımda ilk seferde kaçırdığım küçük bir ayrıntı gördüm.</p>` +
  `<blockquote>Bazı şeyler bittiğinde değil, birine anlatmaya çalıştığında yerine oturuyor.</blockquote>` +
  `<h2>Neyi Sevdim</h2><ul><li>Acele etmemesi</li><li>Müziğin geri planda kalması</li><li>Sonunu okura bırakması</li></ul>` +
  `<h2>Tekrar Döner Miyim</h2><p>Evet, ama hemen değil. Bir yıl sonra bu notu açıp aynı şeyi düşünüp düşünmediğime bakacağım.</p>`;

const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
await db.connect();
const insert = (table, row) => {
  const keys = Object.keys(row);
  return db.query(
    `INSERT INTO ${table} (${keys.map((k) => `"${k}"`).join(",")}) VALUES (${keys.map((_, i) => `$${i + 1}`).join(",")}) ON CONFLICT DO NOTHING`,
    Object.values(row)
  );
};

await db.query("BEGIN");
await db.query("DELETE FROM users WHERE id LIKE 'demo-user-%'");
const password = await bcrypt.hash("demo-parola-123", 10);
for (const [i, [username, email, name, bio, isAdmin]] of USERS.entries()) {
  await insert("users", {
    id: `demo-user-${i}`,
    username,
    email,
    name,
    bio,
    isAdmin,
    password,
    createdAt: at(400 - i * 30),
  });
}
for (const [i, n] of NOTES.entries()) {
  const [
    owner,
    title,
    category,
    image,
    creator,
    years,
    rating,
    externalRating,
    status,
    days,
    tags,
    excerpt,
  ] = n;
  const createdAt = at(days, i % 9);
  await insert("posts", {
    id: `demo-post-${i}`,
    title,
    category,
    image,
    creator,
    years,
    rating,
    externalRating,
    status,
    excerpt,
    content: body(excerpt),
    userId: `demo-user-${owner}`,
    createdAt,
    updatedAt: createdAt,
    isPinned: i === 1,
    hasSpoiler: title === "Severance",
    date: createdAt.toLocaleDateString("tr-TR", {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "Europe/Istanbul",
    }),
    lat: title.startsWith("Lizbon") ? 38.7223 : null,
    lng: title.startsWith("Lizbon") ? -9.1393 : null,
  });
  for (const tag of tags) {
    const id = (
      await db.query(
        "INSERT INTO tags (id, name) VALUES ($1, $2) ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name RETURNING id",
        [`demo-tag-${tag}`, tag]
      )
    ).rows[0].id;
    await insert("post_tags", { postId: `demo-post-${i}`, tagId: id });
  }
  for (let u = 0; u < USERS.length; u++) {
    if (u !== owner && (i + u) % 2 === 0)
      await insert("post_likes", {
        postId: `demo-post-${i}`,
        userId: `demo-user-${u}`,
        createdAt: at(Math.max(days - 1, 0), u),
      });
  }
}
for (const [a, b] of [
  [0, 1],
  [0, 2],
  [0, 3],
  [1, 0],
  [2, 0],
  [3, 0],
  [1, 2],
]) {
  await insert("follows", {
    followerId: `demo-user-${a}`,
    followingId: `demo-user-${b}`,
    createdAt: at(a + b),
  });
}
for (const post of [19, 22, 25])
  await insert("bookmarks", {
    userId: "demo-user-0",
    postId: `demo-post-${post}`,
    createdAt: at(1),
  });

const comment = (id, postId, user, content, days, parentId = null) =>
  insert("comments", {
    id: `demo-comment-${id}`,
    postId: `demo-post-${postId}`,
    userId: `demo-user-${user}`,
    content,
    parentId,
    createdAt: at(days),
    updatedAt: at(days),
  });
await comment(
  0,
  0,
  1,
  "Kütüphane sahnesini ilk izlediğimde anlamamıştım, ikinci sefer çok başka geldi.",
  0.8
);
await comment(
  1,
  0,
  0,
  "Bende de aynısı oldu, müzik de o sahnede değişiyor.",
  0.5,
  "demo-comment-0"
);
await comment(2, 0, 2, "Bunu okuyunca bu akşam tekrar açmaya karar verdim.", 0.2);
await insert("notifications", {
  id: "demo-notif-0",
  userId: "demo-user-0",
  type: "comment",
  referenceId: "demo-comment-0",
  createdAt: at(0.8),
});
await insert("notifications", {
  id: "demo-notif-1",
  userId: "demo-user-0",
  type: "follow",
  referenceId: "demo-user-3",
  createdAt: at(1),
});
await insert("notifications", {
  id: "demo-notif-2",
  userId: "demo-user-0",
  type: "like",
  referenceId: "demo-post-1:demo-user-1",
  read: true,
  createdAt: at(2),
});

for (const [i, [title, description, posts]] of [
  ["Gece Geç Saat Filmleri", "Işıklar kapalıyken daha iyi çalışanlar.", [1, 6, 10, 13]],
  ["Kısa Ama Kalıcı", "Bir hafta sonuna sığan kitaplar.", [3, 7, 15]],
].entries()) {
  await insert("collections", {
    id: `demo-collection-${i}`,
    userId: "demo-user-0",
    title,
    description,
    createdAt: at(30),
    updatedAt: at(i),
  });
  for (const [position, post] of posts.entries())
    await insert("collection_posts", {
      collectionId: `demo-collection-${i}`,
      postId: `demo-post-${post}`,
      position,
      addedAt: at(position),
    });
}
for (const [i, [category, title, creator, years, image, externalRating]] of [
  ["movies", "Oppenheimer", "Christopher Nolan", "2023", "/landing/posters/oppenheimer.jpg", 8.1],
  ["movies", "Zavallılar", "Yorgos Lanthimos", "2023", "/landing/posters/poor-things.jpg", 7.7],
  [
    "series",
    "Breaking Bad",
    "Vince Gilligan",
    "2008 - 2013",
    "/landing/posters/breaking-bad.jpg",
    8.9,
  ],
  ["movies", "Tenet", "Christopher Nolan", "2020", "/landing/posters/tenet.jpg", 7.2],
].entries()) {
  await insert("wishlist_items", {
    id: `demo-wish-${i}`,
    userId: "demo-user-0",
    category,
    title,
    creator,
    years,
    image,
    externalRating,
    externalId: `demo-${i}`,
    addedAt: at(i + 1),
    updatedAt: at(i + 1),
  });
}
await db.query("COMMIT");
await db.end();
console.log(
  `Hazır: ${USERS.length} kişi, ${NOTES.length} not. Giriş: demo@digynotes.local / demo-parola-123`
);
