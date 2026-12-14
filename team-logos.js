/**
 * Team crest resolver — football-data.org crests + flags for nations.
 * Used by odds sync and sportsbook render (no extra API quota).
 */
(function (global) {
  const crest = (id) => `https://crests.football-data.org/${id}.png`;
  const flag = (cc) => `https://flagcdn.com/w80/${cc}.png`;

  /** @type {Record<string, string>} normalized name → logo URL */
  const LOGOS = {
    // England / EPL / Championship
    arsenal: crest(57),
    "aston villa": crest(58),
    chelsea: crest(61),
    everton: crest(62),
    fulham: crest(63),
    liverpool: crest(64),
    "manchester city": crest(65),
    "man city": crest(65),
    "manchester united": crest(66),
    "man united": crest(66),
    "man utd": crest(66),
    "newcastle united": crest(67),
    newcastle: crest(67),
    "tottenham hotspur": crest(73),
    tottenham: crest(73),
    spurs: crest(73),
    "wolverhampton wanderers": crest(76),
    wolves: crest(76),
    "crystal palace": crest(354),
    "brighton and hove albion": crest(397),
    brighton: crest(397),
    brentford: crest(402),
    "west ham united": crest(563),
    "west ham": crest(563),
    "nottingham forest": crest(351),
    "nottm forest": crest(351),
    bournemouth: crest(1044),
    "afc bournemouth": crest(1044),
    "leeds united": crest(341),
    leeds: crest(341),
    "leicester city": crest(338),
    leicester: crest(338),
    southampton: crest(340),
    "ipswich town": crest(349),
    ipswich: crest(349),
    sunderland: crest(71),
    "hull city": crest(322),
    hull: crest(322),
    "coventry city": crest(1076),
    coventry: crest(1076),
    burnley: crest(328),
    "sheffield united": crest(356),
    "sheffield wednesday": crest(345),
    watford: crest(346),
    "norwich city": crest(68),
    millwall: crest(384),
    "west bromwich albion": crest(74),
    "west brom": crest(74),

    // Spain / La Liga
    "real madrid": crest(86),
    barcelona: crest(81),
    "fc barcelona": crest(81),
    "atlético madrid": crest(78),
    "atletico madrid": crest(78),
    atletico: crest(78),
    "athletic bilbao": crest(77),
    "athletic club": crest(77),
    "athletic club bilbao": crest(77),
    sevilla: crest(559),
    "sevilla fc": crest(559),
    "real sociedad": crest(92),
    "real betis": crest(90),
    "villarreal cf": crest(94),
    villarreal: crest(94),
    "valencia cf": crest(95),
    valencia: crest(95),
    "celta vigo": crest(558),
    "rc celta de vigo": crest(558),
    getafe: crest(82),
    "getafe cf": crest(82),
    osasuna: crest(79),
    "ca osasuna": crest(79),
    "rayo vallecano": crest(87),
    espanyol: crest(80),
    "rcd espanyol": crest(80),
    alaves: crest(263),
    "deportivo alavés": crest(263),
    "deportivo alaves": crest(263),
    alavés: crest(263),
    "elche cf": crest(5590),
    elche: crest(5590),
    levante: crest(92), // may collide with Sociedad in some seasons; Levante often 92 in older data — prefer 92 for Levante UD when named levante
    "levante ud": crest(92),
    girona: crest(298),
    "girona fc": crest(298),
    mallorca: crest(89),
    "rcd mallorca": crest(89),
    "málaga": crest(84),
    malaga: crest(84),
    "deportivo la coruña": crest(560),
    "deportivo la coruna": crest(560),
    "real racing club de santander": crest(264),
    "racing santander": crest(264),

    // Italy / Serie A
    "inter milan": crest(108),
    inter: crest(108),
    internazionale: crest(108),
    "ac milan": crest(98),
    milan: crest(98),
    juventus: crest(109),
    napoli: crest(113),
    "ssc napoli": crest(113),
    "as roma": crest(100),
    roma: crest(100),
    lazio: crest(110),
    "ss lazio": crest(110),
    "atalanta bc": crest(102),
    atalanta: crest(102),
    fiorentina: crest(99),
    "acf fiorentina": crest(99),
    bologna: crest(103),
    "bologna fc": crest(103),
    torino: crest(110),
    "torino fc": crest(110),
    udinese: crest(115),
    "udinese calcio": crest(115),
    genoa: crest(107),
    "genoa cfc": crest(107),
    cagliari: crest(104),
    "cagliari calcio": crest(104),
    sassuolo: crest(471),
    "us sassuolo": crest(471),
    monza: crest(5911),
    "ac monza": crest(5911),
    como: crest(1107),
    "como 1907": crest(1107),
    parma: crest(112),
    "parma calcio": crest(112),
    venezia: crest(454),
    "venezia fc": crest(454),
    lecce: crest(5890),
    "us lecce": crest(5890),
    frosinone: crest(470),
    "frosinone calcio": crest(470),
    empoli: crest(445),
    verona: crest(450),
    "hellas verona": crest(450),

    // Germany / Bundesliga
    "bayern munich": crest(5),
    "fc bayern münchen": crest(5),
    "fc bayern munchen": crest(5),
    bayern: crest(5),
    "borussia dortmund": crest(4),
    dortmund: crest(4),
    "bayer leverkusen": crest(3),
    leverkusen: crest(3),
    "rb leipzig": crest(721),
    "rasenballsport leipzig": crest(721),
    "eintracht frankfurt": crest(19),
    frankfurt: crest(19),
    "vfb stuttgart": crest(10),
    stuttgart: crest(10),
    "borussia monchengladbach": crest(18),
    "borussia möchengladbach": crest(18),
    "borussia mönchengladbach": crest(18),
    gladbach: crest(18),
    wolfsburg: crest(11),
    "vfl wolfsburg": crest(11),
    "tsg hoffenheim": crest(2),
    hoffenheim: crest(2),
    "sc freiburg": crest(17),
    freiburg: crest(17),
    "werder bremen": crest(12),
    bremen: crest(12),
    "1. fc köln": crest(1),
    "1. fc koln": crest(1),
    "fc koln": crest(1),
    köln: crest(1),
    koln: crest(1),
    augsburg: crest(16),
    "fc augsburg": crest(16),
    "fsv mainz 05": crest(15),
    mainz: crest(15),
    "union berlin": crest(28),
    "1. fc union berlin": crest(28),
    "fc schalke 04": crest(6),
    schalke: crest(6),
    "hamburger sv": crest(12), // may share with Bremen in some seasons — HSV often 12 historically; prefer dedicated if available
    hamburg: crest(12),
    "sc paderborn": crest(29),
    paderborn: crest(29),
    elversberg: crest(22),
    "sv elversberg": crest(22),

    // UCL / Europe
    "paris saint germain": crest(524),
    "paris saint-germain": crest(524),
    psg: crest(524),
    porto: crest(503),
    "fc porto": crest(503),
    "sporting lisbon": crest(498),
    "sporting cp": crest(498),
    "sporting lisboa": crest(498),
    "psv eindhoven": crest(674),
    psv: crest(674),
    feyenoord: crest(675),
    "club brugge": crest(851),
    "club brugge kv": crest(851),
    galatasaray: crest(654),
    fenerbahce: crest(610),
    "fenerbahçe": crest(610),
    "shakhtar donetsk": crest(732),
    shakhtar: crest(732),
    "slavia praha": crest(510),
    "sk slavia prague": crest(510),
    "slavia prague": crest(510),
    "bodø/glimt": crest(755),
    "bodo/glimt": crest(755),
    "bodo glimt": crest(755),
    "bodø glimt": crest(755),
    "bodo/glimt": crest(755),
    "bodø/glimt": crest(755),
    "aek athens": crest(1147),
    aek: crest(1147),
    lille: crest(521),
    "lille osc": crest(521),
    "rc lens": crest(546),
    lens: crest(546),
    lask: crest(2076),
    "lask linz": crest(2076),
    "viking fk": crest(755),
    viking: crest(755),
    "šk slovan bratislava": crest(212),
    "sk slovan bratislava": crest(212),
    "slovan bratislava": crest(212),
    "sabah fk": crest(1),

    // Nations (AFCON / intl)
    kenya: flag("ke"),
    ghana: flag("gh"),
    nigeria: flag("ng"),
    egypt: flag("eg"),
    morocco: flag("ma"),
    senegal: flag("sn"),
    cameroon: flag("cm"),
    "ivory coast": flag("ci"),
    "côte d'ivoire": flag("ci"),
    uganda: flag("ug"),
    tanzania: flag("tz"),

    // Kenya PL (SportsDB badges used in demo)
    "gor mahia": "https://r2.thesportsdb.com/images/media/team/badge/8hqogn1583765598.png",
    "afc leopards": "https://r2.thesportsdb.com/images/media/team/badge/4taj3p1583767536.png",
    sofapaka: "https://r2.thesportsdb.com/images/media/team/badge/4taj3p1583767536.png",
    "ulinzi stars": flag("ke"),
    "tusker fc": flag("ke"),
    "kcb fc": flag("ke"),
    "bandari fc": flag("ke"),
    "kenya police": flag("ke"),
    "kakamega homeboyz": flag("ke"),
    "shabana fc": flag("ke"),
  };

  // Overrides for IDs that differ from first-pass guesses
  LOGOS["real sociedad"] = crest(92);
  LOGOS["levante"] = crest(450);
  LOGOS["levante ud"] = crest(450);
  LOGOS["hamburger sv"] = crest(7);
  LOGOS["hamburg"] = crest(7);
  LOGOS["werder bremen"] = crest(12);
  LOGOS["lazio"] = crest(110);
  LOGOS["ss lazio"] = crest(110);
  LOGOS["torino"] = crest(516);
  LOGOS["torino fc"] = crest(516);

  function normalize(name) {
    return String(name || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/ø/g, "o")
      .replace(/&/g, " and ")
      .replace(/[^a-z0-9/.\s-]/g, " ")
      .replace(/\b(fc|cf|afc|cfc|sc|ssc|ac|as|ss|ud|cd|rcd|rc|fk|sk|bv|sv|osc|cp|kv)\b/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function resolveTeamLogo(name) {
    const raw = String(name || "").trim();
    if (!raw) return "";
    const key = normalize(raw);
    if (LOGOS[key]) return LOGOS[key];

    // Partial / alias contains match (longest key wins)
    let best = "";
    let bestLen = 0;
    for (const [k, url] of Object.entries(LOGOS)) {
      if (key.includes(k) || k.includes(key)) {
        if (k.length > bestLen) {
          best = url;
          bestLen = k.length;
        }
      }
    }
    if (best) return best;

    // Last token e.g. "Brighton and Hove Albion" already normalized
    const parts = key.split(" ").filter(Boolean);
    if (parts.length >= 2) {
      const last2 = parts.slice(-2).join(" ");
      if (LOGOS[last2]) return LOGOS[last2];
      if (LOGOS[parts[0]]) return LOGOS[parts[0]];
      if (LOGOS[parts[parts.length - 1]]) return LOGOS[parts[parts.length - 1]];
    }
    return "";
  }

  function applyLogosToSportsbook(matches) {
    return (matches || []).map((m) => {
      const homeLogo = m.home?.logo || resolveTeamLogo(m.home?.name);
      const awayLogo = m.away?.logo || resolveTeamLogo(m.away?.name);
      return {
        ...m,
        home: { ...m.home, logo: homeLogo },
        away: { ...m.away, logo: awayLogo },
      };
    });
  }

  global.MyBetLogos = {
    crest,
    flag,
    normalize,
    resolveTeamLogo,
    applyLogosToSportsbook,
  };
})(typeof window !== "undefined" ? window : globalThis);
